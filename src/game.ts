import { Application } from 'pixi.js';
import { bedKeepOutTiles, canPlaceBed, dragRect, type Rect } from './sim/beds';
import type { Command } from './sim/commands';
import { SimLoop } from './sim/loop';
import { ITEMS } from './sim/items';
import { getStructureAt, MAP_HEIGHT, MAP_WIDTH, type TilePos } from './sim/map';
import { clearPending, PENDING_AUTOSAVE_KEY, readPending, type KeyValueStorage } from './persistence/pending';
import { GAME_SAVE_ID, type SaveMeta, type SaveRecord, type SaveStore } from './persistence/store';
import { deserialize, SAVE_VERSION, SaveError, saveErrorMessage, serialize } from './sim/snapshot';
import { createGame, enqueue, type GameState } from './sim/state';
import type { SimEvent } from './sim/step';
import { screenToTile, screenToWorld, TILE_SIZE, worldToScreen } from './render/camera';
import { CameraController, isTyping, type DragTool } from './render/cameraController';
import { BACKGROUND } from './render/colors';
import { loadAssets, type Assets } from './render/assets';
import { FarmerView } from './render/farmerView';
import { JobBarsView } from './render/jobBarsView';
import { MapView } from './render/mapView';
import { PAN_MARGIN_TILES } from './render/tileArt';
import { OrderMarkersView } from './render/orderMarkersView';
import { PendingCropsView } from './render/pendingCropsView';
import { PlantAlertsView } from './render/plantAlertsView';
import { PlantsView } from './render/plantsView';
import { shownActiveSlot, toggleActiveSlot } from './ui/brush';
import { keyRoute, keyToCommand, keyToUiAction } from './ui/keys';
import { advanceNoticeTimer, escapeAction, NOTICE_MS, type Notice } from './ui/notice';
import type { CareKind } from './sim/care';
import { lineTiles, newCareStroke, newStroke, refusalNotice, strokeStep, type Stroke } from './ui/stroke';

export type { TilePos };
export type Tool = 'select' | 'bed' | CareKind;

/** After the last command, wait this long (real ms) before autosaving, so a burst of commands is one save. */
export const AUTOSAVE_DEBOUNCE_MS = 1500;
/** A steady stream of commands still autosaves at least this often. */
export const AUTOSAVE_MAX_WAIT_MS = 10000;

/**
 * Wires the game together: input → commands → sim.step → render/ui.
 * UI code reads `state` and calls `send`; it never mutates state directly.
 */
export class Game {
  state: GameState;
  loop: SimLoop;
  hovered: TilePos | null = null;
  selected: TilePos | null = null;
  tool: Tool = 'select';
  jobsOpen = false;
  /** The knowledge book is open. A window only: it neither pauses nor saves anything. */
  bookOpen = false;
  /** The game menu (new, continue, save, load) is open. */
  menuOpen = false;
  /** Last result of a save or load, shown in the menu (UI state, not sim). */
  menuMessage: string | null = null;
  /** Dev builds only: the debug panel is open. */
  debugOpen = false;
  /** Quick bar slot chosen as the brush (UI state, not sim). Seeds in it paint plant orders. */
  activeSlot: number | null = null;
  /** The dug bed whose Remove was pressed once and now waits for the confirming press (UI state, not sim). */
  removeConfirm: number | null = null;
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
  /** Tool and state revision the keep-out shading was last drawn for, so it is only recomputed on change. */
  private keepOutKey: string | null = null;
  /** Last pointer position over the canvas, so hover stays correct while the camera moves. */
  private pointer: { x: number; y: number } | null = null;
  /** Saves are written one after another, so a slow earlier write cannot land after a newer one. */
  private writes: Promise<unknown> = Promise.resolve();
  private assets: Assets | null = null;
  /** Pending debounced autosave after commands. */
  private autosaveTimer: ReturnType<typeof setTimeout> | null = null;
  private autosaveDeadline: ReturnType<typeof setTimeout> | null = null;
  /** True while the last autosave failed, so a broken store reports once, not after every command. */
  private autosaveFailing = false;
  /**
   * While true, nothing autosaves. Set at startup, while the menu offers Continue over a fresh game,
   * so the first keypress cannot overwrite the player's real autosave. Cleared by closing the menu,
   * starting a new game or loading.
   */
  holdAutosave = false;

  private readonly listeners = new Set<() => void>();
  private app!: Application;
  private mapView!: MapView;
  private farmerViews: FarmerView[] = [];
  private jobBars!: JobBarsView;
  private pendingCrops!: PendingCropsView;
  private plantsView!: PlantsView;
  private plantAlerts!: PlantAlertsView;
  private orderMarkers!: OrderMarkersView;
  private cameraController!: CameraController;

  constructor(
    private readonly store: SaveStore,
    private readonly seed = 1,
    /** Synchronous storage for the save made while the page is unloading (see `flushAutosave`). */
    private readonly pending: KeyValueStorage | null = typeof localStorage === 'undefined' ? null : localStorage,
  ) {
    this.state = createGame(seed);
    this.loop = this.createLoop();
  }

  private createLoop(): SimLoop {
    return new SimLoop(this.state, (e) => this.onSimEvent(e));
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

    this.assets = await loadAssets();
    this.buildViews();

    // The camera may pan over the drawn border, so every farm edge can be brought clear of the UI.
    const world = { width: MAP_WIDTH * TILE_SIZE, height: MAP_HEIGHT * TILE_SIZE, margin: PAN_MARGIN_TILES * TILE_SIZE };
    this.cameraController = new CameraController(this.app.canvas, world, {
      onHover: (sx, sy) => (this.pointer = sx === null || sy === null ? null : { x: sx, y: sy }),
      onClick: (sx, sy) => this.select(this.pick(sx, sy)),
      onRightClick: () => this.setTool('select'),
    });
    this.cameraController.resize(this.app.screen.width, this.app.screen.height, true);
    this.app.renderer.on('resize', (w: number, h: number) => this.cameraController.resize(w, h));

    window.addEventListener('keydown', this.onKeyDown);
    // Leaving the page: save now. `visibilitychange` is the reliable one on mobile and tab close,
    // `pagehide` covers the rest.
    window.addEventListener('pagehide', this.onLeave);
    document.addEventListener('visibilitychange', this.onVisibility);
    this.app.ticker.add((ticker) => this.frame(ticker.deltaMS));
  }

  /** Creates the map and agent views for the current state. */
  private buildViews(): void {
    const assets = this.assets!;
    this.mapView = new MapView(this.state.map, assets.tiles);
    this.farmerViews = this.state.farmers.map(() => new FarmerView(assets.farmer));
    this.jobBars = new JobBarsView();
    this.pendingCrops = new PendingCropsView();
    this.plantsView = new PlantsView(assets.plants);
    this.plantAlerts = new PlantAlertsView();
    this.orderMarkers = new OrderMarkersView(assets.orderMarkers);
    this.mapView.overlay.addChild(this.plantsView.root, this.pendingCrops.root, this.orderMarkers.root, this.jobBars.root, ...this.farmerViews.map((v) => v.root), this.plantAlerts.root);
    this.app.stage.addChild(this.mapView.root);
  }

  /** Queue a player command; it is applied at the start of the next sim step. */
  send(command: Command): void {
    enqueue(this.state, command);
    this.scheduleAutosave();
  }

  /** Autosaves shortly after the last command, and at least every AUTOSAVE_MAX_WAIT_MS during a burst. */
  private scheduleAutosave(): void {
    if (this.holdAutosave) return;
    if (this.autosaveTimer) clearTimeout(this.autosaveTimer);
    this.autosaveTimer = setTimeout(this.flushAutosave, AUTOSAVE_DEBOUNCE_MS);
    this.autosaveDeadline ??= setTimeout(this.flushAutosave, AUTOSAVE_MAX_WAIT_MS);
  }

  /** Autosaves now and cancels any pending autosave. Used on page hide and by the timers. */
  readonly flushAutosave = (): void => {
    if (this.autosaveTimer) clearTimeout(this.autosaveTimer);
    if (this.autosaveDeadline) clearTimeout(this.autosaveDeadline);
    this.autosaveTimer = this.autosaveDeadline = null;
    if (!this.holdAutosave) void this.autosave();
  };

  /**
   * The page is going away: IndexedDB writes may be cut off, so also keep the save in synchronous
   * storage. The next startup moves it into the store (`recoverPendingAutosave`).
   */
  private readonly onLeave = (): void => {
    if (!this.holdAutosave) this.stashAutosave();
    this.flushAutosave();
  };

  /** The store now holds `record`, so a stash that is not newer is obsolete. */
  private dropStashIfOlder(record: SaveRecord): void {
    const stashed = this.pending ? readPending(this.pending) : null;
    if (this.pending && stashed && stashed.meta.savedAt <= record.meta.savedAt) clearPending(this.pending);
  }

  private stashAutosave(): void {
    try {
      this.pending?.setItem(PENDING_AUTOSAVE_KEY, JSON.stringify(this.saveRecord()));
    } catch {
      // Quota or storage disabled: the normal write still runs.
    }
  }

  /** Call once at startup: stores an autosave left behind by a page that closed before its write finished. */
  async recoverPendingAutosave(): Promise<void> {
    const record = this.pending ? readPending(this.pending) : null;
    if (!record) return;
    try {
      const current = (await this.store.list()).find((m) => m.id === GAME_SAVE_ID);
      if (!current || current.savedAt < record.meta.savedAt) await this.store.put(record);
      if (this.pending) clearPending(this.pending);
    } catch (e) {
      this.report(`Could not recover the last autosave: ${describe(e)}`);
    }
  }

  private readonly onVisibility = (): void => {
    if (document.visibilityState === 'hidden') this.onLeave();
  };

  select(tile: TilePos | null): void {
    if (tile?.x !== this.selected?.x || tile?.y !== this.selected?.y) this.removeConfirm = null;
    this.selected = tile;
    this.notify();
  }

  setTool(tool: Tool): void {
    if (tool === this.tool) return;
    this.tool = tool;
    this.removeConfirm = null;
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
    } else if (this.tool !== 'select' || this.seedsActive()) {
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
    return slot !== null && ITEMS[pack.slots[slot]!.item].seedSpecies ? slot : null;
  }

  private seedsActive(): boolean {
    return this.tool === 'select' && this.activeSeedSlot() !== null;
  }

  /**
   * The tile panel's Remove button. An untilled bed is removed at once. A dug bed first asks for
   * confirmation (`removeConfirm`) and is removed on the second press.
   */
  pressRemoveBed(bedId: number): void {
    const bed = this.state.map.structures[bedId];
    if (bed?.kind !== 'bed') return;
    if (bed.bed === 'dug' && this.removeConfirm !== bedId) {
      this.removeConfirm = bedId;
    } else {
      this.removeConfirm = null;
      this.send({ type: 'removeBed', bedId });
    }
    this.notify();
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

  toggleBook(): void {
    this.bookOpen = !this.bookOpen;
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
    this.syncKeepOut();
    const preview = this.bedPreview();
    this.mapView.setBedPreview(preview, !!preview && canPlaceBed(this.state.map, preview.x, preview.y, preview.w, preview.h));
    this.state.farmers.forEach((f, i) => this.farmerViews[i]?.update(f, this.loop.alpha, this.state, realMs));
    this.jobBars.update(this.state);
    this.pendingCrops.update(this.state);
    this.orderMarkers.update(this.state);
    this.plantsView.update(this.state);
    this.plantAlerts.update(this.state, this.cameraController.camera, this.app.screen);
    this.notify();
  }

  /**
   * The size of the bed being dragged, as `W×H`, and where to show it: the preview's top-right corner in
   * CSS px (the label sits just above it). Null unless a Bed tool drag is in progress.
   */
  bedPreviewLabel(): { text: string; x: number; y: number } | null {
    if (this.tool !== 'bed' || !this.bedDrag || !this.cameraController) return null;
    const r = dragRect(this.bedDrag.anchor, this.bedDrag.cursor);
    const pos = worldToScreen(this.cameraController.camera, (r.x + r.w) * TILE_SIZE, r.y * TILE_SIZE);
    return { text: `${r.w}×${r.h}`, ...pos };
  }

  /** Shades the bed keep-out ring while the Bed tool is active; recomputed only when the tool or state changes. */
  private syncKeepOut(): void {
    const key = this.tool === 'bed' ? `bed:${this.state.revision}` : 'off';
    if (key === this.keepOutKey) return;
    this.keepOutKey = key;
    this.mapView.setKeepOut(this.tool === 'bed' ? bedKeepOutTiles(this.state.map) : null);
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
      const care = this.tool === 'select' || this.tool === 'bed' ? null : this.tool;
      const slot = care ? 0 : this.activeSeedSlot();
      const tile = this.pick(sx, sy);
      this.stroke = null;
      this.brushPress = null;
      if (slot === null || !tile) return;
      if (getStructureAt(this.state.map, tile.x, tile.y)?.kind !== 'bed') {
        this.brushPress = tile; // not a stroke: a plain click inspects, a drag does nothing
        return;
      }
      this.stroke = { stroke: care ? newCareStroke(care) : newStroke(this.state, slot), last: tile };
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

  // --- Saving and loading ---

  /** Replaces the running game with `state`: rebuilds the loop and views, resets UI state, and pauses. */
  loadState(state: GameState): void {
    this.holdAutosave = false;
    state.clock.paused = true;
    this.state = state;
    this.loop = this.createLoop();
    this.selected = null;
    this.removeConfirm = null;
    this.hovered = null;
    this.tool = 'select';
    this.activeSlot = null;
    this.notice = null;
    this.noticeHovered = false;
    this.stroke = null;
    this.brushPress = null;
    this.bedDrag = null;
    this.keepOutKey = null;
    if (this.assets) {
      this.mapView.root.destroy({ children: true });
      this.buildViews();
    }
    this.syncTool();
    this.notify();
  }

  /** Starts a fresh game on day 1. */
  newGame(): void {
    this.loadState(createGame(this.seed));
  }

  /** Writes the game's one save. The state is serialized now; the write happens in the background. */
  autosave(): Promise<boolean> {
    // Serialize now so the save is the state at this moment, however long the write takes.
    const record = this.saveRecord();
    const result = this.writes
      .then(() => this.store.put(record))
      .then(
        () => {
          this.autosaveFailing = false;
          this.dropStashIfOlder(record);
          return true;
        },
        (e) => {
          // This runs often; tell the player once, not after every command.
          if (!this.autosaveFailing) this.report(`Saving failed: ${describe(e)}`);
          this.autosaveFailing = true;
          return false;
        },
      );
    this.writes = result;
    return result;
  }

  private saveRecord(): SaveRecord {
    return {
      meta: { id: GAME_SAVE_ID, day: this.state.clock.day, savedAt: Date.now(), version: SAVE_VERSION },
      data: serialize(this.state),
    };
  }

  /** What the game has saved, or null if nothing (or the store cannot be read: the player is told). */
  async savedGame(): Promise<SaveMeta | null> {
    try {
      return (await this.store.list()).find((m) => m.id === GAME_SAVE_ID) ?? null;
    } catch (e) {
      this.report(`Could not read the save: ${describe(e)}`);
      return null;
    }
  }

  /** Loads the saved game. If it cannot be read, tells the player and leaves the running game untouched. */
  async load(): Promise<boolean> {
    try {
      const record = await this.store.get(GAME_SAVE_ID);
      if (!record) {
        this.report('There is no saved game.');
        return false;
      }
      const state = deserialize(record.data); // validates before anything is replaced
      this.loadState(state);
      this.menuOpen = false;
      this.menuMessage = null;
      this.notify();
      return true;
    } catch (e) {
      this.report(e instanceof SaveError ? `Could not load: ${saveErrorMessage(e)}` : `Could not load: ${describe(e)}`);
      return false;
    }
  }

  setMenuOpen(open: boolean): void {
    this.menuOpen = open;
    if (!open) {
      this.menuMessage = null;
      this.holdAutosave = false; // the player chose to play on this game
    }
    this.notify();
  }

  /** Tells the player something went wrong, in the menu and on the map. The game keeps running. */
  private report(text: string): void {
    this.menuMessage = text;
    const f = this.state.farmers[0];
    if (f) this.showNotice({ text, tile: { x: Math.round(f.x), y: Math.round(f.y) } });
    else this.notify();
  }

  private onSimEvent(event: SimEvent): void {
    if (event.type === 'newDay') {
      console.info(`Day ${event.day} begins`);
      if (!this.holdAutosave) void this.autosave();
    }
    if (event.type === 'structuresChanged') this.mapView?.redrawStructures();
  }

  private onKeyDown = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
    const route = keyRoute(e.code, isTyping(e), this.bookOpen);
    if (route === 'closeBook') {
      this.toggleBook();
      return;
    }
    if (route === 'ignore') return;
    if (e.code === 'Escape') {
      if (this.menuOpen) return this.setMenuOpen(false);
      if (this.bookOpen) return this.toggleBook();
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
    if (action === 'toggleBook') {
      this.toggleBook();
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

function describe(e: unknown): string {
  return e instanceof Error && e.message ? e.message : 'storage is unavailable';
}
