import { clampCamera, fitCamera, panBy, zoomAt, type Camera, type Size, type World } from './camera';

const KEY_PAN_SPEED = 900; // screen px per second
const WHEEL_ZOOM_STEP = 1.0015; // per wheel delta unit
const DRAG_THRESHOLD = 4; // px before a press counts as a drag rather than a click

const PAN_KEYS: Record<string, [number, number]> = {
  KeyW: [0, 1],
  ArrowUp: [0, 1],
  KeyS: [0, -1],
  ArrowDown: [0, -1],
  KeyA: [1, 0],
  ArrowLeft: [1, 0],
  KeyD: [-1, 0],
  ArrowRight: [-1, 0],
};

export interface CameraControllerEvents {
  onHover(sx: number | null, sy: number | null): void;
  onClick(sx: number, sy: number): void;
  onRightClick?(sx: number, sy: number): void;
}

/** A tool that claims left-drag (e.g. drawing a bed). Middle-drag and keys still pan. */
export interface DragTool {
  start(sx: number, sy: number): void;
  move(sx: number, sy: number): void;
  end(sx: number, sy: number): void;
  cancel(): void;
}

/**
 * Turns mouse/keyboard input on the canvas into camera moves, hovers and clicks.
 * Listens on the canvas only, so pointer events over HTML UI panels never reach it.
 */
export class CameraController {
  camera: Camera = { x: 0, y: 0, zoom: 1 };
  private view: Size = { width: 1, height: 1 };
  private readonly held = new Set<string>();
  private press: { x: number; y: number; dragging: boolean; id: number; tool: boolean } | null = null;
  /** When set, left-drag goes to this tool instead of panning. */
  tool: DragTool | null = null;
  /** Cursor shown when not dragging the camera. */
  cursor = '';

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly world: World,
    private readonly events: CameraControllerEvents,
  ) {
    canvas.addEventListener('pointerdown', this.onPointerDown);
    canvas.addEventListener('pointermove', this.onPointerMove);
    canvas.addEventListener('pointerup', this.onPointerUp);
    canvas.addEventListener('pointercancel', this.onPointerCancel);
    canvas.addEventListener('pointerleave', this.onPointerLeave);
    canvas.addEventListener('wheel', this.onWheel, { passive: false });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', () => this.held.clear());
  }

  /** Fit the whole farm on first layout, then keep the camera clamped on resize. */
  resize(width: number, height: number, fit = false): void {
    this.view = { width, height };
    this.camera = fit ? fitCamera(this.view, this.world) : clampCamera(this.camera, this.view, this.world);
  }

  /** Called every frame (real time, works while paused). */
  update(realMs: number): void {
    let dx = 0;
    let dy = 0;
    for (const key of this.held) {
      const dir = PAN_KEYS[key];
      if (dir) {
        dx += dir[0];
        dy += dir[1];
      }
    }
    if (dx || dy) {
      const d = (KEY_PAN_SPEED * realMs) / 1000;
      this.camera = panBy(this.camera, dx * d, dy * d, this.view, this.world);
    }
  }

  private local(e: PointerEvent | WheelEvent): { x: number; y: number } {
    const r = this.canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  private onPointerDown = (e: PointerEvent) => {
    const p = this.local(e);
    if (e.button === 2) {
      this.events.onRightClick?.(p.x, p.y);
      return;
    }
    if (e.button !== 0 && e.button !== 1) return;
    if (this.press) return; // one press at a time
    const tool = e.button === 0 && this.tool !== null;
    this.press = { ...p, dragging: false, id: e.pointerId, tool };
    this.canvas.setPointerCapture(e.pointerId);
    if (tool) this.tool!.start(p.x, p.y);
  };

  private onPointerMove = (e: PointerEvent) => {
    const p = this.local(e);
    if (this.press?.tool && this.press.id === e.pointerId) {
      this.tool?.move(p.x, p.y);
    } else if (this.press && this.press.id === e.pointerId) {
      const dx = p.x - this.press.x;
      const dy = p.y - this.press.y;
      if (!this.press.dragging && Math.hypot(dx, dy) >= DRAG_THRESHOLD) this.press.dragging = true;
      if (this.press.dragging) {
        this.camera = panBy(this.camera, dx, dy, this.view, this.world);
        this.press.x = p.x;
        this.press.y = p.y;
        this.canvas.style.cursor = 'grabbing';
      }
    }
    this.events.onHover(p.x, p.y);
  };

  private onPointerUp = (e: PointerEvent) => {
    if (!this.press || this.press.id !== e.pointerId) return;
    const { dragging: wasDrag, tool } = this.press;
    this.press = null;
    this.canvas.style.cursor = this.cursor;
    if (tool) {
      const p = this.local(e);
      this.tool?.end(p.x, p.y);
      return;
    }
    if (!wasDrag && e.button === 0) {
      const p = this.local(e);
      this.events.onClick(p.x, p.y);
    }
  };

  private onPointerCancel = () => {
    if (this.press?.tool) this.tool?.cancel();
    this.press = null;
    this.canvas.style.cursor = this.cursor;
  };

  /** Sets the active left-drag tool (null = pan/select) and its cursor; cancels a drag in progress. */
  setTool(tool: DragTool | null, cursor = ''): void {
    if (this.press?.tool) {
      this.tool?.cancel();
      this.press = null;
    }
    this.tool = tool;
    this.cursor = cursor;
    this.canvas.style.cursor = cursor;
  }

  private onPointerLeave = () => {
    if (!this.press) this.events.onHover(null, null);
  };

  private onWheel = (e: WheelEvent) => {
    e.preventDefault();
    const p = this.local(e);
    const delta = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY; // lines → px
    this.camera = zoomAt(this.camera, p.x, p.y, Math.pow(WHEEL_ZOOM_STEP, -delta), this.view, this.world);
    this.events.onHover(p.x, p.y);
  };

  private onKeyDown = (e: KeyboardEvent) => {
    if (isTyping(e) || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code in PAN_KEYS) {
      this.held.add(e.code);
      e.preventDefault();
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.held.delete(e.code);
  };
}

export function isTyping(e: KeyboardEvent): boolean {
  const t = e.target as HTMLElement | null;
  return !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
}
