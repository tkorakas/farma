import type { Inventory } from './inventory';
import type { Plant } from './lifecycle';
export const MAP_WIDTH = 40;
export const MAP_HEIGHT = 30;

export const Terrain = {
  Grass: 0,
  Path: 1,
  /** The green ground inside the farmhouse fence: walkable, but no beds. */
  Yard: 2,
} as const;
export type Terrain = (typeof Terrain)[keyof typeof Terrain];

export const TERRAIN_NAMES: Record<Terrain, string> = {
  [Terrain.Grass]: 'Grass',
  [Terrain.Path]: 'Dirt path',
  [Terrain.Yard]: 'Yard',
};

/** Whether a stored terrain byte is a known terrain. */
export function isTerrain(value: number): value is Terrain {
  return Object.values(Terrain).includes(value as Terrain);
}

export type TilePos = { x: number; y: number };

export type StructureKind = 'farmhouse' | 'stand' | 'bed' | 'fence' | 'gate';

export const STRUCTURE_NAMES: Record<StructureKind, string> = {
  farmhouse: 'Farmhouse',
  stand: 'Roadside stand',
  bed: 'Bed',
  fence: 'Fence',
  gate: 'Gate',
};

export type BedState = 'untilled' | 'dug';

export const BED_STATE_NAMES: Record<BedState, string> = {
  untilled: 'Untilled',
  dug: 'Dug',
};

export interface Structure {
  id: number;
  kind: StructureKind;
  x: number;
  y: number;
  w: number;
  h: number;
  /** Solid structures block movement over their whole footprint. */
  solid: boolean;
  /** Soil state, present only on beds. */
  bed?: BedState;
  /** One entry per bed tile (null = empty), in footprint order. Present only on beds. */
  crops?: (Plant | null)[];
  /** Item storage, present on structures that store goods (the farmhouse). */
  inventory?: Inventory;
}

export const NO_STRUCTURE = -1;

export interface FarmMap {
  width: number;
  height: number;
  /** Terrain per tile, indexed y * width + x. */
  terrain: Uint8Array;
  /** Structure id per tile (NO_STRUCTURE if empty), indexed y * width + x. */
  structureId: Int32Array;
  structures: Record<number, Structure>;
  nextStructureId: number;
}

export function createMap(width = MAP_WIDTH, height = MAP_HEIGHT): FarmMap {
  return {
    width,
    height,
    terrain: new Uint8Array(width * height).fill(Terrain.Grass),
    structureId: new Int32Array(width * height).fill(NO_STRUCTURE),
    structures: {},
    nextStructureId: 1,
  };
}

export function inBounds(map: FarmMap, x: number, y: number): boolean {
  return Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < map.width && y < map.height;
}

export function tileIndex(map: FarmMap, x: number, y: number): number {
  return y * map.width + x;
}

export function getTerrain(map: FarmMap, x: number, y: number): Terrain {
  return map.terrain[tileIndex(map, x, y)] as Terrain;
}

export function setTerrain(map: FarmMap, x: number, y: number, terrain: Terrain): void {
  map.terrain[tileIndex(map, x, y)] = terrain;
}

export function getStructureAt(map: FarmMap, x: number, y: number): Structure | null {
  if (!inBounds(map, x, y)) return null;
  const id = map.structureId[tileIndex(map, x, y)]!;
  return id === NO_STRUCTURE ? null : (map.structures[id] ?? null);
}

/** Places a structure if its whole footprint is in bounds and free. Returns it, or null if it doesn't fit. */
export function placeStructure(
  map: FarmMap,
  kind: StructureKind,
  x: number,
  y: number,
  w: number,
  h: number,
  solid = true,
): Structure | null {
  for (let ty = y; ty < y + h; ty++) {
    for (let tx = x; tx < x + w; tx++) {
      if (!inBounds(map, tx, ty) || map.structureId[tileIndex(map, tx, ty)] !== NO_STRUCTURE) return null;
    }
  }
  const structure: Structure = { id: map.nextStructureId++, kind, x, y, w, h, solid };
  map.structures[structure.id] = structure;
  for (let ty = y; ty < y + h; ty++) {
    for (let tx = x; tx < x + w; tx++) map.structureId[tileIndex(map, tx, ty)] = structure.id;
  }
  return structure;
}

/** Removes a structure and frees its footprint. Terrain is left as it is. Unknown ids are ignored. */
export function removeStructure(map: FarmMap, id: number): void {
  const s = map.structures[id];
  if (!s) return;
  for (let ty = s.y; ty < s.y + s.h; ty++) {
    for (let tx = s.x; tx < s.x + s.w; tx++) {
      if (map.structureId[tileIndex(map, tx, ty)] === id) map.structureId[tileIndex(map, tx, ty)] = NO_STRUCTURE;
    }
  }
  delete map.structures[id];
}

export function isWalkable(map: FarmMap, x: number, y: number): boolean {
  if (!inBounds(map, x, y)) return false;
  const structure = getStructureAt(map, x, y);
  return !structure?.solid;
}
