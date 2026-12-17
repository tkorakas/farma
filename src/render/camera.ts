/**
 * Pure camera math (no Pixi), so it can be unit tested.
 * screen = (world - camera.pos) * zoom, in CSS pixels.
 */
export const TILE_SIZE = 32;
export const MAX_ZOOM = 4; // a tile is 128 px: a handful of tiles fill the screen

export interface Camera {
  /** World coordinate shown at the top-left of the viewport. */
  x: number;
  y: number;
  zoom: number;
}

export interface Size {
  width: number;
  height: number;
}

/** The farm's size, plus how far (world px) the view may go past each edge, over the border scenery. */
export interface World extends Size {
  margin?: number;
}

/** Smallest zoom: the whole farm fits in the viewport. */
export function minZoom(view: Size, world: Size): number {
  return Math.min(MAX_ZOOM, view.width / world.width, view.height / world.height);
}

function clampAxis(pos: number, viewWorld: number, worldSize: number, margin: number): number {
  const lo = 0 - margin; // not -margin: that is -0 when there is no margin
  const hi = worldSize + margin;
  // View larger than map plus margin on this axis: that area may sit anywhere fully inside the view
  // (not forced to the centre, so zooming toward the cursor keeps the cursor's tile in place).
  if (viewWorld >= hi - lo) return Math.min(Math.max(pos, hi - viewWorld), lo);
  // Otherwise the view may not go further than the margin past any map edge.
  return Math.min(Math.max(pos, lo), hi - viewWorld);
}

/** A camera at minimum zoom with the whole farm centred. */
export function fitCamera(view: Size, world: Size): Camera {
  const zoom = minZoom(view, world);
  return { zoom, x: (world.width - view.width / zoom) / 2, y: (world.height - view.height / zoom) / 2 };
}

/** Clamps zoom to its limits, and position so the view goes at most `world.margin` past the map. */
export function clampCamera(cam: Camera, view: Size, world: World): Camera {
  const zoom = Math.min(MAX_ZOOM, Math.max(minZoom(view, world), cam.zoom));
  const margin = world.margin ?? 0;
  return {
    zoom,
    x: clampAxis(cam.x, view.width / zoom, world.width, margin),
    y: clampAxis(cam.y, view.height / zoom, world.height, margin),
  };
}

export function screenToWorld(cam: Camera, sx: number, sy: number): { x: number; y: number } {
  return { x: cam.x + sx / cam.zoom, y: cam.y + sy / cam.zoom };
}

export function worldToScreen(cam: Camera, wx: number, wy: number): { x: number; y: number } {
  return { x: (wx - cam.x) * cam.zoom, y: (wy - cam.y) * cam.zoom };
}

/** Moves the camera by a screen-space delta (e.g. a mouse drag). */
export function panBy(cam: Camera, dxScreen: number, dyScreen: number, view: Size, world: World): Camera {
  return clampCamera({ ...cam, x: cam.x - dxScreen / cam.zoom, y: cam.y - dyScreen / cam.zoom }, view, world);
}

/** Zooms by `factor`, keeping the world point under (sx, sy) fixed on screen. */
export function zoomAt(cam: Camera, sx: number, sy: number, factor: number, view: Size, world: World): Camera {
  const anchor = screenToWorld(cam, sx, sy);
  const zoom = Math.min(MAX_ZOOM, Math.max(minZoom(view, world), cam.zoom * factor));
  return clampCamera({ zoom, x: anchor.x - sx / zoom, y: anchor.y - sy / zoom }, view, world);
}

/** The tile under a screen point, or null if it is off the map. */
export function screenToTile(
  cam: Camera,
  sx: number,
  sy: number,
  mapTiles: { width: number; height: number },
): { x: number; y: number } | null {
  const w = screenToWorld(cam, sx, sy);
  const x = Math.floor(w.x / TILE_SIZE);
  const y = Math.floor(w.y / TILE_SIZE);
  if (x < 0 || y < 0 || x >= mapTiles.width || y >= mapTiles.height) return null;
  return { x, y };
}
