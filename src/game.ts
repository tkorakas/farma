import { Application } from 'pixi.js';
import { canPlaceBed, dragRect, type Rect } from './sim/beds';
import type { Command } from './sim/commands';
import { SimLoop } from './sim/loop';
import { ITEMS } from './sim/items';
import { getStructureAt, MAP_HEIGHT, MAP_WIDTH, type TilePos } from './sim/map';
import { createGame, enqueue, type GameState } from './sim/state';
import type { SimEvent } from './sim/step';
import { screenToTile, screenToWorld, TILE_SIZE, worldToScreen } from './render/camera';
import { CameraController, isTyping, type DragTool } from './render/cameraController';
import { BACKGROUND } from './render/colors';
import { loadAssets } from './render/assets';
import { FarmerView } from './render/farmerView';
import { JobBarsView } from './render/jobBarsView';
import { MapView } from './render/mapView';
import { PendingCropsView } from './render/pendingCropsView';
import { shownActiveSlot, toggleActiveSlot } from './ui/brush';
import { keyToCommand, keyToUiAction } from './ui/keys';
import { advanceNoticeTimer, escapeAction, NOTICE_MS, type Notice } from './ui/notice';
import { lineTiles, newStroke, refusalNotice, strokeStep, type Stroke } from './ui/stroke';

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
  /** Quick bar slot chosen as the brush (UI state, not sim). Seeds in it paint plant orders. */
  activeSlot: number | null = null;
  /** The notice on the map, if any (UI state, not sim). */
  notice: Notice | null = null;
  /** Whether the cursor is over the notice (it holds the notice open). Set by the notice view. */
  noticeHovered = false;
  private noticeLeftMs = NOTICE_MS;
  /** The tool currently installed on the camera controller, so it is only swapped when it changes. */
  private installedTool: DragTool | null = null;
  /** Seed brush stroke in progress. */
  private stroke: { stroke: Stroke; last: TilePos } | null = null;
  /** A press that began off a bed while the seed brush was on: where it began. */
  private brushPress: TilePos | null = null;
  /** Bed tool drag in progress: the tile where it started and the tile under the cursor. */
  private bedDrag: { anchor: TilePos; cursor: TilePos } | null = null;
  /** Last pointer position over the canvas, so hover stays correct while the camera moves. */
  private pointer: { x: number; y: number } | null = null;

  private readonly listeners = new Set<() => void>();
  private app!: Application;
  private mapView!: MapView;
  private farmerViews: FarmerView[] = [];
  private jobBars!: JobBarsView;
  private pendingCrops!: PendingCropsView;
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

    const assets = await loadAssets();
    this.mapView = new MapView(this.state.map);
    this.farmerViews = this.state.farmers.map(() => new FarmerView(assets.farmer));
    this.jobBars = new JobBarsView();
    this.pendingCrops = new PendingCropsView();
    this.mapView.overlay.addChild(this.pendingCrops.root, this.jobBars.root, ...this.farmerViews.map((v) => v.root));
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
    this.syncTool();
    this.notify();
  }

  /** Installs the drag tool for the current mode: bed tool, seed brush (select tool, seeds active), or none. */
  private syncTool(): void {
    if (!this.cameraController) return;
    let want: DragTool | null = null;
    let cursor = '';
    if (this.tool === 'bed') {
      want = this.bedTool;
      cursor = 'crosshair';
    } else if (this.seedsActive()) {
      want = this.brushTool;
      cursor = 'cell';
    }
    if (want === this.installedTool) return;
    this.installedTool = want;
    this.cameraController.setTool(want, cursor);
  }

  /** The active pack slot, if it holds seeds. */
  private activeSeedSlot(): number | null {
    const pack = this.state.farmers[0]!.pack;
    const slot = shownActiveSlot(this.activeSlot, pack);
    return slot !== null && ITEMS[pack.slots[slot]!.item].seedCrop ? slot : null;
  }

  private seedsActive(): boolean {
    return this.tool === 'select' && this.activeSeedSlot() !== null;
  }

  showNotice(notice: Notice): void {
    this.notice = notice;
    this.noticeLeftMs = NOTICE_MS;
    this.noticeHovered = false;
    this.notify();
  }

  clearNotice(): void {
    if (!this.notice) return;
    this.notice = null;
    this.noticeHovered = false;
    this.notify();
  }

  /** Top-left of the notice in CSS px: just right of its tile. */
  noticeScreenPos(): { x: number; y: number } | null {
    if (!this.notice || !this.cameraController) return null;
    const { tile } = this.notice;
    return worldToScreen(this.cameraController.camera, (tile.x + 1) * TILE_SIZE, tile.y * TILE_SIZE);
  }

  /** Click on a quick bar slot: select it as the brush, or clear it if it is already active. */
  setActiveSlot(slot: number): void {
    this.activeSlot = toggleActiveSlot(this.activeSlot, slot, this.state.farmers[0]!.pack);
    this.syncTool();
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
    this.syncTool();
    if (this.notice) {
      this.noticeLeftMs = advanceNoticeTimer(this.noticeLeftMs, realMs, this.noticeHovered);
      if (this.noticeLeftMs <= 0) this.clearNotice();
    }
    this.cameraController.update(realMs);
    this.mapView.applyCamera(this.cameraController.camera);
    this.hovered = this.pointer ? this.pick(this.pointer.x, this.pointer.y) : null;
    this.mapView.setHighlights(this.hovered, this.selected);
    const preview = this.bedPreview();
    this.mapView.setBedPreview(preview, !!preview && canPlaceBed(this.state.map, preview.x, preview.y, preview.w, preview.h));
    this.state.farmers.forEach((f, i) => this.farmerViews[i]?.update(f, this.loop.alpha, this.state, realMs));
    this.jobBars.update(this.state);
    this.pendingCrops.update(this.state);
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

  /** The seed brush: left-drag paints plant orders onto bed tiles. */
  private readonly brushTool: DragTool = {
    start: (sx, sy) => {
      const slot = this.activeSeedSlot();
      const tile = this.pick(sx, sy);
      this.stroke = null;
      this.brushPress = null;
      if (slot === null || !tile) return;
      if (getStructureAt(this.state.map, tile.x, tile.y)?.kind !== 'bed') {
        this.brushPress = tile; // not a stroke: a plain click inspects, a drag does nothing
        return;
      }
      this.stroke = { stroke: newStroke(this.state, slot), last: tile };
      this.paint(tile);
    },
    move: (sx, sy) => this.paintTo(this.clampedTile(sx, sy)),
    end: (sx, sy) => {
      const tile = this.clampedTile(sx, sy);
      if (this.stroke) {
        this.paintTo(tile);
        const notice = refusalNotice(this.state, this.stroke.stroke);
        this.stroke = null;
        if (notice) this.showNotice(notice);
      } else if (this.brushPress) {
        if (this.brushPress.x === tile.x && this.brushPress.y === tile.y) this.select(this.pick(sx, sy));
        this.brushPress = null;
      }
    },
    cancel: () => {
      this.stroke = null;
      this.brushPress = null;
    },
  };

  /** Considers every tile from the last one to `tile`, so a fast drag skips none. */
  private paintTo(tile: TilePos): void {
    const s = this.stroke;
    if (!s) return;
    for (const t of lineTiles(s.last, tile)) this.paint(t);
    s.last = tile;
  }

  private paint(tile: TilePos): void {
    if (!this.stroke) return;
    const order = strokeStep(this.state, this.stroke.stroke, tile);
    if (order) this.send(order);
  }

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
      const action = escapeAction(this.notice !== null, this.tool);
      if (action === 'clearNotice') this.clearNotice();
      else if (action === 'leaveTool') this.setTool('select');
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
