import { getStructureAt, getTerrain, inBounds, placeStructure, Terrain, type FarmMap, type Structure, type TilePos } from './map';
import { BED_MAX_SIZE } from './tuning';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Whether a bed fits at this rectangle: 1×1 up to BED_MAX_SIZE on each side, every tile in bounds,
 * grass and free of structures. Shared by the placeBed command and the placement preview.
 */
export function canPlaceBed(map: FarmMap, x: number, y: number, w: number, h: number): boolean {
  if (![x, y, w, h].every(Number.isInteger)) return false;
  if (w < 1 || h < 1 || w > BED_MAX_SIZE || h > BED_MAX_SIZE) return false;
  for (let ty = y; ty < y + h; ty++) {
    for (let tx = x; tx < x + w; tx++) {
      if (!inBounds(map, tx, ty)) return false;
      if (getTerrain(map, tx, ty) !== Terrain.Grass) return false;
      if (getStructureAt(map, tx, ty)) return false;
    }
  }
  return true;
}

/** Places a new untilled bed if `canPlaceBed` allows it. */
export function placeBed(map: FarmMap, x: number, y: number, w: number, h: number): Structure | null {
  if (!canPlaceBed(map, x, y, w, h)) return null;
  const bed = placeStructure(map, 'bed', x, y, w, h, false);
  if (bed) {
    bed.bed = 'untilled';
    bed.crops = Array.from({ length: w * h }, () => null);
  }
  return bed;
}

/** Every tile of a structure's footprint, row by row. */
export function footprintTiles(s: Structure): TilePos[] {
  const tiles: TilePos[] = [];
  for (let y = s.y; y < s.y + s.h; y++) for (let x = s.x; x < s.x + s.w; x++) tiles.push({ x, y });
  return tiles;
}

/** Index into a bed's `crops` for a tile, matching `footprintTiles` order. -1 if the tile is outside the bed. */
export function bedTileIndex(bed: Structure, x: number, y: number): number {
  if (x < bed.x || y < bed.y || x >= bed.x + bed.w || y >= bed.y + bed.h) return -1;
  return (y - bed.y) * bed.w + (x - bed.x);
}

/** The tile at a `crops` index. The inverse of `bedTileIndex`. */
export function bedTileAt(bed: Structure, index: number): TilePos {
  return { x: bed.x + (index % bed.w), y: bed.y + Math.floor(index / bed.w) };
}

/**
 * The rectangle for a drag from `anchor` to `cursor` (inclusive tiles), growing from the anchor
 * toward the cursor and stopping at BED_MAX_SIZE tiles in each direction.
 */
export function dragRect(anchor: TilePos, cursor: TilePos, max = BED_MAX_SIZE): Rect {
  const clampAxis = (a: number, c: number): [number, number] => {
    const d = Math.max(-(max - 1), Math.min(max - 1, c - a));
    return d >= 0 ? [a, d + 1] : [a + d, -d + 1];
  };
  const [x, w] = clampAxis(anchor.x, cursor.x);
  const [y, h] = clampAxis(anchor.y, cursor.y);
  return { x, y, w, h };
}
