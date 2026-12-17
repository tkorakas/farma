import { bedTileIndex } from '../sim/beds';
import { ITEMS } from '../sim/items';
import { getStructureAt, type TilePos } from '../sim/map';
import { freeSeeds, plantRefusal, type PlantRefusal } from '../sim/planting';
import type { GameState } from '../sim/state';
import type { Command } from '../sim/commands';
import type { Notice } from './notice';

/** Every tile on the line from `a` to `b`, both included (Bresenham), so a fast drag skips nothing. */
export function lineTiles(a: TilePos, b: TilePos): TilePos[] {
  const tiles: TilePos[] = [];
  let { x, y } = a;
  const dx = Math.abs(b.x - a.x);
  const dy = -Math.abs(b.y - a.y);
  const sx = a.x < b.x ? 1 : -1;
  const sy = a.y < b.y ? 1 : -1;
  let err = dx + dy;
  for (;;) {
    tiles.push({ x, y });
    if (x === b.x && y === b.y) return tiles;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y += sy;
    }
  }
}

export interface FirstRefusal {
  reason: PlantRefusal;
  bedId: number;
  tile: TilePos;
}

/** What one planting stroke has done so far. Orders reach the sim a step later, so it counts its own. */
export interface Stroke {
  packSlot: number;
  /** Free seeds in the slot when the stroke began. */
  seeds: number;
  /** Plant orders this stroke has sent. */
  used: number;
  visited: Set<string>;
  firstRefusal: FirstRefusal | null;
}

export function newStroke(state: GameState, packSlot: number): Stroke {
  return { packSlot, seeds: freeSeeds(state, packSlot), used: 0, visited: new Set(), firstRefusal: null };
}

/**
 * Considers one tile the cursor entered. Returns the order to send, or null (nothing to send: the
 * tile is not on a bed, was seen already, or was refused, which is recorded on the stroke).
 */
export function strokeStep(state: GameState, stroke: Stroke, tile: TilePos): Extract<Command, { type: 'orderPlant' }> | null {
  const bed = getStructureAt(state.map, tile.x, tile.y);
  if (bed?.kind !== 'bed') return null;
  const key = `${tile.x},${tile.y}`;
  if (stroke.visited.has(key)) return null;
  stroke.visited.add(key);

  const index = bedTileIndex(bed, tile.x, tile.y);
  let reason = plantRefusal(state, bed.id, index, stroke.packSlot);
  if (reason === null && stroke.used >= stroke.seeds) reason = 'noSeeds';
  if (reason) {
    stroke.firstRefusal ??= { reason, bedId: bed.id, tile };
    return null;
  }
  stroke.used++;
  return { type: 'orderPlant', bedId: bed.id, tile: index, packSlot: stroke.packSlot };
}

/** The notice that explains a stroke's first refusal. */
export function refusalNotice(state: GameState, stroke: Stroke): Notice | null {
  const r = stroke.firstRefusal;
  if (!r) return null;
  const { tile } = r;
  switch (r.reason) {
    case 'notDug':
      return { text: 'Dig this bed first', tile, action: { label: 'Dig', command: { type: 'orderDig', bedId: r.bedId } } };
    case 'digOrdered':
      return { text: 'Waiting for this bed to be dug', tile };
    case 'alreadyPlanted':
    case 'alreadyOrdered':
      return { text: 'Already planted', tile };
    case 'noSeeds': {
      const item = state.farmers[0]?.pack.slots[stroke.packSlot]?.item;
      return { text: `No more ${item ? ITEMS[item].name.toLowerCase() : 'seeds'}`, tile };
    }
    case 'pendingStore':
      return { text: 'These seeds are being stored', tile };
    default:
      return null;
  }
}
