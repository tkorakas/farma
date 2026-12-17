import type { PlantSpecies } from '../sim/lifecycle';
import { tomato } from './tomato/species';
import { wheat } from './wheat/species';

/** Every species. A new one is a folder under `plants/` and one line here. */
export const PLANTS = { wheat, tomato } as const satisfies Record<string, PlantSpecies>;

export type SpeciesId = keyof typeof PLANTS;

export const SPECIES_IDS = Object.keys(PLANTS) as SpeciesId[];

export function speciesOf(plant: { species: SpeciesId }): PlantSpecies {
  return PLANTS[plant.species];
}
