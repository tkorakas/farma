import { bedTileIndex } from '../sim/beds';
import { ITEMS } from '../sim/items';
import { getStructureAt, type TilePos } from '../sim/map';
import { careRefusal, type CareKind, type CareRefusal } from '../sim/care';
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
  reason: PlantRefusal | CareRefusal;
  bedId: number;
  tile: TilePos;
}

/**
 * What a brush does with one bed tile: the command to send, or the reason it is refused.
 * Seeds, water, harvest and clear are all instances.
 */
export type CareBrush = (state: GameState, stroke: Stroke, bedId: number, index: number) => Command | { refusal: PlantRefusal | CareRefusal };

/** What one stroke has done so far. Orders reach the sim a step later, so it counts its own. */
export interface Stroke {
  /** Which brush paints: seeds, or one of the care kinds. */
  kind: 'seed' | CareKind;
  brush: CareBrush;
  /** Seed strokes only: the pack slot, its free seeds when the stroke began, and the orders sent. */
  packSlot: number;
  seeds: number;
  used: number;
  visited: Set<string>;
  firstRefusal: FirstRefusal | null;
}

const seedBrush: CareBrush = (state, stroke, bedId, index) => {
  const reason = plantRefusal(state, bedId, index, stroke.packSlot) ?? (stroke.used >= stroke.seeds ? 'noSeeds' : null);
  if (reason) return { refusal: reason };
  stroke.used++;
  return { type: 'orderPlant', bedId, tile: index, packSlot: stroke.packSlot };
};

const COMMANDS = { water: 'orderWater', harvest: 'orderHarvest', clear: 'orderClear' } as const;

function careBrush(kind: CareKind): CareBrush {
  return (state, _stroke, bedId, index) => {
    const reason = careRefusal(state, kind, bedId, index);
    return reason ? { refusal: reason } : { type: COMMANDS[kind], bedId, tile: index };
  };
}

export function newStroke(state: GameState, packSlot: number): Stroke {
  return { kind: 'seed', brush: seedBrush, packSlot, seeds: freeSeeds(state, packSlot), used: 0, visited: new Set(), firstRefusal: null };
}

/** A water, harvest or clear stroke. */
export function newCareStroke(kind: CareKind): Stroke {
  return { kind, brush: careBrush(kind), packSlot: -1, seeds: 0, used: 0, visited: new Set(), firstRefusal: null };
}

/**
 * Considers one tile the cursor entered. Returns the order to send, or null (nothing to send: the
 * tile is not on a bed, was seen already, or was refused, which is recorded on the stroke).
 */
export function strokeStep(state: GameState, stroke: Stroke, tile: TilePos): Command | null {
  const bed = getStructureAt(state.map, tile.x, tile.y);
  if (bed?.kind !== 'bed') return null;
  const key = `${tile.x},${tile.y}`;
  if (stroke.visited.has(key)) return null;
  stroke.visited.add(key);

  const result = stroke.brush(state, stroke, bed.id, bedTileIndex(bed, tile.x, tile.y));
  if ('refusal' in result) {
    stroke.firstRefusal ??= { reason: result.refusal, bedId: bed.id, tile };
    return null;
  }
  return result;
}

/** The notice that explains a stroke's first refusal. */
export function refusalNotice(state: GameState, stroke: Stroke): Notice | null {
  const r = stroke.firstRefusal;
  if (!r) return null;
  const { tile } = r;
  if (stroke.kind !== 'seed') return careNotice(state, stroke.kind, r);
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

/** The notice for a care stroke's first refusal. A dead or spent plant offers to clear itself. */
function careNotice(state: GameState, kind: CareKind, r: FirstRefusal): Notice | null {
  const { tile } = r;
  const clear = { label: 'Clear', command: { type: 'orderClear', bedId: r.bedId, tile: bedTileIndex(state.map.structures[r.bedId]!, tile.x, tile.y) } } as const;
  switch (r.reason) {
    case 'nothingPlanted':
      return { text: 'Nothing planted here', tile };
    case 'dead':
      return { text: 'This plant is dead', tile, action: kind === 'clear' ? undefined : clear };
    case 'spent':
      return { text: 'This plant is finished', tile, action: kind === 'clear' ? undefined : clear };
    case 'notRipe':
      return { text: 'Not ripe yet', tile };
    case 'notClearable':
      return { text: 'This plant is still alive', tile };
    case 'alreadyOrdered':
      return { text: 'Already ordered', tile };
    case 'packFull':
      return { text: 'Your pack is full', tile };
    default:
      return null;
  }
}
