import { Application } from 'pixi.js';
import { canPlaceBed, dragRect, type Rect } from './sim/beds';
import type { Command } from './sim/commands';
import { SimLoop } from './sim/loop';
import { MAP_HEIGHT, MAP_WIDTH, type TilePos } from './sim/map';
import { createGame, enqueue, type GameState } from './sim/state';
import type { SimEvent } from './sim/step';
import { screenToTile, screenToWorld, TILE_SIZE } from './render/camera';
import { CameraController, isTyping, type DragTool } from './render/cameraController';
import { BACKGROUND } from './render/colors';
import { FarmerView } from './render/farmerView';
import { JobBarsView } from './render/jobBarsView';
import { MapView } from './render/mapView';
import { toggleActiveSlot } from './ui/brush';
import { keyToCommand, keyToUiAction } from './ui/keys';

export type { TilePos };
export type Tool = 'select' | 'bed';

/**
 * Wires the game together: input → commands → sim.step → render/ui.
 * UI code reads `state` and calls `send`; it never mutates state directly.
 */
export class Game {
  readonly state: GameState;
  readonly loop: SimLoop;
  hovered: TilePos | null = null;
  selected: TilePos | null = null;
  tool: Tool = 'select';
  jobsOpen = false;
  /** Dev builds only: the debug panel is open. */
  debugOpen = false;
  /** Quick bar slot chosen as the brush (UI state, not sim). Does nothing yet. */
  activeSlot: number | null = null;
  /** Bed tool drag in progress: the tile where it started and the tile under the cursor. */
  private bedDrag: { anchor: TilePos; cursor: TilePos } | null = null;
  /** Last pointer position over the canvas, so hover stays correct while the camera moves. */
  private pointer: { x: number; y: number } | null = null;

  private readonly listeners = new Set<() => void>();
  private app!: Application;
  private mapView!: MapView;
  private farmerViews: FarmerView[] = [];
  private jobBars!: JobBarsView;
  private cameraController!: CameraController;

  constructor(seed = 1) {
    this.state = createGame(seed);
    this.loop = new SimLoop(this.state, (e) => this.onSimEvent(e));
  }

  async mount(host: HTMLElement): Promise<void> {
    this.app = new Application();
    await this.app.init({
      resizeTo: window,
      background: BACKGROUND,
      antialias: true,
      autoDensity: true,
      resolution: window.devicePixelRatio || 1,
    });
    host.appendChild(this.app.canvas);

    this.mapView = new MapView(this.state.map);
    this.farmerViews = this.state.farmers.map(() => new FarmerView());
    this.jobBars = new JobBarsView();
    this.mapView.overlay.addChild(...this.farmerViews.map((v) => v.root), this.jobBars.root);
    this.app.stage.addChild(this.mapView.root);

    const world = { width: MAP_WIDTH * TILE_SIZE, height: MAP_HEIGHT * TILE_SIZE };
    this.cameraController = new CameraController(this.app.canvas, world, {
      onHover: (sx, sy) => (this.pointer = sx === null || sy === null ? null : { x: sx, y: sy }),
      onClick: (sx, sy) => this.select(this.pick(sx, sy)),
      onRightClick: () => this.setTool('select'),
    });
    this.cameraController.resize(this.app.screen.width, this.app.screen.height, true);
    this.app.renderer.on('resize', (w: number, h: number) => this.cameraController.resize(w, h));

    window.addEventListener('keydown', this.onKeyDown);
    this.app.ticker.add((ticker) => this.frame(ticker.deltaMS));
  }

  /** Queue a player command; it is applied at the start of the next sim step. */
  send(command: Command): void {
    enqueue(this.state, command);
  }

  select(tile: TilePos | null): void {
    this.selected = tile;
    this.notify();
  }

  setTool(tool: Tool): void {
    if (tool === this.tool) return;
    this.tool = tool;
    this.bedDrag = null;
    this.cameraController.setTool(tool === 'bed' ? this.bedTool : null, tool === 'bed' ? 'crosshair' : '');
    this.notify();
  }

  /** Click on a quick bar slot: select it as the brush, or clear it if it is already active. */
  setActiveSlot(slot: number): void {
    this.activeSlot = toggleActiveSlot(this.activeSlot, slot, this.state.farmers[0]!.pack);
    this.notify();
  }

  toggleJobs(): void {
    this.jobsOpen = !this.jobsOpen;
    this.notify();
  }

  toggleDebug(): void {
    this.debugOpen = !this.debugOpen;
    this.notify();
  }

  /** Subscribe to per-frame updates (for the UI). Returns an unsubscribe function. */
  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private frame(realMs: number): void {
    this.loop.frame(realMs);
    this.cameraController.update(realMs);
    this.mapView.applyCamera(this.cameraController.camera);
    this.hovered = this.pointer ? this.pick(this.pointer.x, this.pointer.y) : null;
    this.mapView.setHighlights(this.hovered, this.selected);
    const preview = this.bedPreview();
    this.mapView.setBedPreview(preview, !!preview && canPlaceBed(this.state.map, preview.x, preview.y, preview.w, preview.h));
    this.state.farmers.forEach((f, i) => this.farmerViews[i]?.update(f, this.loop.alpha));
    this.jobBars.update(this.state);
    this.notify();
  }

  /** The bed rectangle being dragged, or the hovered tile while the Bed tool is idle. */
  private bedPreview(): Rect | null {
    if (this.tool !== 'bed') return null;
    if (this.bedDrag) return dragRect(this.bedDrag.anchor, this.bedDrag.cursor);
    return this.hovered ? { ...this.hovered, w: 1, h: 1 } : null;
  }

  private readonly bedTool: DragTool = {
    start: (sx, sy) => {
      const tile = this.clampedTile(sx, sy);
      this.bedDrag = { anchor: tile, cursor: tile };
    },
    move: (sx, sy) => {
      if (this.bedDrag) this.bedDrag.cursor = this.clampedTile(sx, sy);
    },
    end: (sx, sy) => {
      if (!this.bedDrag) return;
      this.bedDrag.cursor = this.clampedTile(sx, sy);
      const r = dragRect(this.bedDrag.anchor, this.bedDrag.cursor);
      this.bedDrag = null;
      if (canPlaceBed(this.state.map, r.x, r.y, r.w, r.h)) this.send({ type: 'placeBed', ...r });
    },
    cancel: () => {
      this.bedDrag = null;
    },
  };

  private pick(sx: number, sy: number): TilePos | null {
    return screenToTile(this.cameraController.camera, sx, sy, this.state.map);
  }

  /** The tile under a screen point, clamped onto the map (so a drag past the edge stops at it). */
  private clampedTile(sx: number, sy: number): TilePos {
    const w = screenToWorld(this.cameraController.camera, sx, sy);
    const { width, height } = this.state.map;
    return {
      x: Math.min(width - 1, Math.max(0, Math.floor(w.x / TILE_SIZE))),
      y: Math.min(height - 1, Math.max(0, Math.floor(w.y / TILE_SIZE))),
    };
  }

  private onSimEvent(event: SimEvent): void {
    if (event.type === 'newDay') console.info(`Day ${event.day} begins`);
    if (event.type === 'structuresChanged') this.mapView?.redrawStructures();
  }

  private onKeyDown = (e: KeyboardEvent) => {
    if (isTyping(e) || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
    if (e.code === 'Escape') {
      if (this.tool !== 'select') this.setTool('select');
      else this.select(null);
      return;
    }
    const action = keyToUiAction(e.code);
    if (action === 'toggleJobs') {
      this.toggleJobs();
      return;
    }
    if (action === 'toggleDebug') {
      if (import.meta.env.DEV) this.toggleDebug();
      return;
    }
    const command = keyToCommand(e.code);
    if (command) {
      e.preventDefault(); // stop Space from scrolling or clicking a focused button
      this.send(command);
    }
  };

  private notify(): void {
    for (const l of this.listeners) l();
  }
}
