import { getTerrain, inBounds, Terrain, type BedState, type FarmMap } from '../sim/map';
import { bedMask, E, fencePiece, FENCE_PIECES, N, S, tileVariant, W, type FencePiece } from './tiling';

/**
 * Frame indexes of the farmstead and ground sheets, matching the tags in their JSON
 * (`ground`: grass, yard, path; `beds`: untilled, dug; `fence`: one tag per piece; `farmhouse`: house).
 * Pure, so the choice of frame is unit tested without Pixi.
 */
export const GROUND_FRAMES = {
  grass: { from: 0, count: 4 },
  yard: { from: 4, count: 4 },
  /** 16 frames, indexed by the path mask. */
  path: { from: 8, count: 16 },
  /** Grass of the border outside the farm. */
  wild: { from: 24, count: 4 },
} as const;

/** How many tiles of scenery the view draws around the farm on each side: enough to fill a wide screen at minimum zoom. */
export const BORDER_TILES = 24;

/** How far past each farm edge the camera may pan, in tiles: enough to lift the bottom row above the quick bar. */
export const PAN_MARGIN_TILES = 6;

/** What the ground is at any tile of the drawn world: the map inside it, scenery outside. */
export type WorldGround = 'grass' | 'yard' | 'path' | 'wild' | 'road';

/**
 * The ground at (x, y), which may lie outside the map. Outside, a two-row road runs along the
 * bottom right below the fence; everything else is wild grass.
 */
export function worldGround(map: FarmMap, x: number, y: number): WorldGround {
  if (inBounds(map, x, y)) {
    const t = getTerrain(map, x, y);
    return t === Terrain.Path ? 'path' : t === Terrain.Yard ? 'yard' : 'grass';
  }
  return y === map.height || y === map.height + 1 ? 'road' : 'wild';
}

const isTrack = (g: WorldGround) => g === 'path' || g === 'road';

/** Path and road join each other, across the map edge too, so the gate's path runs into the road. */
export function trackMask(map: FarmMap, x: number, y: number): number {
  const at = (nx: number, ny: number) => isTrack(worldGround(map, nx, ny));
  return (at(x, y - 1) ? N : 0) | (at(x + 1, y) ? E : 0) | (at(x, y + 1) ? S : 0) | (at(x - 1, y) ? W : 0);
}

/** 16 frames per state, indexed by the bed mask. */
export const BED_FRAMES: Record<BedState, number> = { untilled: 0, dug: 16 };

export const FENCE_FRAMES = Object.fromEntries(FENCE_PIECES.map((p, i) => [p, i])) as Record<FencePiece, number>;

export const FARMHOUSE_FRAME = 0;

/**
 * The ground frame for any world tile: a position-picked variant for grass, yard and wild grass,
 * an edge mask for path and road.
 */
export function groundFrame(map: FarmMap, x: number, y: number): number {
  const g = worldGround(map, x, y);
  if (isTrack(g)) return GROUND_FRAMES.path.from + trackMask(map, x, y);
  const set = GROUND_FRAMES[g];
  return set.from + tileVariant(x, y, set.count);
}

export const STAND_FRAME = 0;

/** The bed frame for a tile of a bed in `state`: rims on the sides facing outside the bed. */
export function bedFrame(map: FarmMap, x: number, y: number, state: BedState): number {
  return BED_FRAMES[state] + bedMask(map, x, y);
}

/** The fence sheet frame for a fence or gate tile. */
export function fenceFrame(map: FarmMap, x: number, y: number): number {
  return FENCE_FRAMES[fencePiece(map, x, y)];
}
