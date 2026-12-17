import { getStructureAt, getTerrain, inBounds, Terrain, type FarmMap } from '../sim/map';

/**
 * Which tile art to draw where, worked out from the map when drawing, never stored.
 * Pure functions, so they are unit tested without Pixi.
 */

/** Neighbour bits of a 4-neighbour mask. A bit is set when that neighbour joins this tile. */
export const N = 1;
export const E = 2;
export const S = 4;
export const W = 8;

/** The 4-bit mask of the neighbours `joins` accepts (0..15). Out-of-bounds neighbours never join. */
export function neighbourMask(map: FarmMap, x: number, y: number, joins: (x: number, y: number) => boolean): number {
  const at = (nx: number, ny: number) => inBounds(map, nx, ny) && joins(nx, ny);
  return (at(x, y - 1) ? N : 0) | (at(x + 1, y) ? E : 0) | (at(x, y + 1) ? S : 0) | (at(x - 1, y) ? W : 0);
}

/** Path mask: which sides continue into more path. An edge is drawn on every side whose bit is clear. */
export function pathMask(map: FarmMap, x: number, y: number): number {
  return neighbourMask(map, x, y, (nx, ny) => getTerrain(map, nx, ny) === Terrain.Path);
}

/** Bed mask: which sides belong to the same bed. A rim is drawn on every side whose bit is clear. */
export function bedMask(map: FarmMap, x: number, y: number): number {
  const id = getStructureAt(map, x, y)?.id;
  return neighbourMask(map, x, y, (nx, ny) => id !== undefined && getStructureAt(map, nx, ny)?.id === id);
}

export const FENCE_PIECES = [
  'h',
  'v',
  'corner-nw',
  'corner-ne',
  'corner-sw',
  'corner-se',
  'post-left',
  'post-right',
  'gate',
] as const;
export type FencePiece = (typeof FENCE_PIECES)[number];

const isFenceLine = (map: FarmMap, x: number, y: number) => {
  const kind = getStructureAt(map, x, y)?.kind;
  return kind === 'fence' || kind === 'gate';
};
const isGate = (map: FarmMap, x: number, y: number) => getStructureAt(map, x, y)?.kind === 'gate';

/**
 * The fence piece for a fence or gate tile, joined to its fence and gate neighbours.
 * Corners are named by the corner of the ring they sit on (`corner-nw` is the top-left one).
 * Tiles with three or four neighbours, or none, fall back to a straight run.
 */
export function fencePiece(map: FarmMap, x: number, y: number): FencePiece {
  if (isGate(map, x, y)) return 'gate';
  const m = neighbourMask(map, x, y, (nx, ny) => isFenceLine(map, nx, ny));
  if (m === (E | S)) return 'corner-nw';
  if (m === (W | S)) return 'corner-ne';
  if (m === (E | N)) return 'corner-sw';
  if (m === (W | N)) return 'corner-se';
  if (m & E && isGate(map, x + 1, y)) return 'post-left';
  if (m & W && isGate(map, x - 1, y)) return 'post-right';
  if ((m & (E | W)) === 0 && m & (N | S)) return 'v';
  return 'h';
}

/** A stable hash of a tile position (32-bit, unsigned). Same input, same output, on every run. */
export function tileHash(x: number, y: number): number {
  let h = Math.imul(x | 0, 0x27d4eb2d) ^ Math.imul(y | 0, 0x165667b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

/** Which of `count` variants a tile shows. Depends only on its position. */
export function tileVariant(x: number, y: number, count: number): number {
  return tileHash(x, y) % count;
}
