import { speciesOf } from '../plants';
import type { NeedReport, Plant } from './lifecycle';
import type { GameState } from './state';

/** What a plant needs now, whatever its species. */
export function plantNeeds(plant: Plant, now: number): NeedReport[] {
  return speciesOf(plant).needs(plant, now);
}

/** Every planted tile of every bed. */
export function* allPlants(state: GameState): Generator<Plant> {
  for (const s of Object.values(state.map.structures)) {
    if (!s.crops) continue;
    for (const p of s.crops) if (p) yield p;
  }
}

/** One game minute of life for every plant. */
export function lifecycleSystem(state: GameState): void {
  for (const plant of allPlants(state)) speciesOf(plant).advance(plant, state.tick);
}
