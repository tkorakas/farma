import { PLANTS } from '../plants';
import { bedTileIndex } from '../sim/beds';
import { careRefusal, type CareKind } from '../sim/care';
import type { Command } from '../sim/commands';
import { isRipe, isSpent } from '../sim/lifecycle';
import { plantNeeds } from '../sim/lifecycleSystem';
import { getStructureAt, type TilePos } from '../sim/map';
import type { GameState } from '../sim/state';

export interface CareAction {
  label: 'Water' | 'Harvest' | 'Clear';
  command: Command;
}

const LABELS = { water: 'Water', harvest: 'Harvest', clear: 'Clear' } as const;
const COMMANDS = { water: 'orderWater', harvest: 'orderHarvest', clear: 'orderClear' } as const;

/**
 * The one action a plant's state calls for: Clear for a dead or spent plant, Harvest for a ripe one,
 * Water for one with a water need. Null when there is nothing to do or the order is refused
 * (already ordered, pack full). Notices and the tile panel both use it, so they cannot disagree.
 */
export function careActions(state: GameState, tile: TilePos): CareAction | null {
  const bed = getStructureAt(state.map, tile.x, tile.y);
  if (bed?.kind !== 'bed') return null;
  const index = bedTileIndex(bed, tile.x, tile.y);
  const plant = bed.crops?.[index];
  if (!plant) return null;

  let kind: CareKind | null = null;
  if (plant.dead || isSpent(plant)) kind = 'clear';
  else if (isRipe(PLANTS[plant.species], plant)) kind = 'harvest';
  else if (plantNeeds(plant, state.tick).some((n) => n.kind === 'water')) kind = 'water';
  if (!kind || careRefusal(state, kind, bed.id, index)) return null;
  return { label: LABELS[kind], command: { type: COMMANDS[kind], bedId: bed.id, tile: index } };
}
