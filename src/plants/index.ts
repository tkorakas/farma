import type { PlantSpecies } from '../sim/lifecycle';
import { radish } from './radish/species';
import { lettuce } from './lettuce/species';
import { peas } from './peas/species';
import { carrot } from './carrot/species';
import { cucumber } from './cucumber/species';
import { beetroot } from './beetroot/species';
import { onion } from './onion/species';
import { cabbage } from './cabbage/species';
import { potato } from './potato/species';
import { pumpkin } from './pumpkin/species';
import { tomato } from './tomato/species';
import { wheat } from './wheat/species';

/** Every species. A new one is a folder under `plants/` and one line here. */
export const PLANTS = {
  wheat,
  tomato,
  radish,
  lettuce,
  peas,
  carrot,
  cucumber,
  beetroot,
  onion,
  cabbage,
  potato,
  pumpkin,
} as const satisfies Record<string, PlantSpecies>;

export type SpeciesId = keyof typeof PLANTS;

export const SPECIES_IDS = Object.keys(PLANTS) as SpeciesId[];

export function speciesOf(plant: { species: SpeciesId }): PlantSpecies {
  return PLANTS[plant.species];
}
