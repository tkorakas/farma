import { PLANTS } from '../plants';
import { isRipe, isSpent, isWilting, ripeAt, stageAt, type Plant } from '../sim/lifecycle';
import { plantNeeds } from '../sim/lifecycleSystem';

export interface PlantInfo {
  species: string;
  stage: string;
  /** Whole percent of growth toward ripe, 0 to 100. */
  progress: number;
  /** One line for the player: "Growing", "Needs water", "Wilting: needs water now", "Ripe", "Dead". */
  status: string;
}

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** What the tile panel says about a plant. Pure, so it is tested without the UI. */
export function plantInfo(plant: Plant, now: number): PlantInfo {
  const species = PLANTS[plant.species];
  const progress = Math.min(100, Math.floor((plant.grown / ripeAt(species)) * 100));
  const base = { species: species.name, stage: capital(stageAt(species, plant.grown).id), progress };
  if (plant.dead) return { ...base, stage: 'Dead', status: 'Dead' };
  if (isSpent(plant)) return { ...base, stage: 'Spent', status: 'Spent: ready to clear' };
  const water = plantNeeds(plant, now).find((n) => n.kind === 'water');
  if (isWilting(species, plant)) return { ...base, status: 'Wilting: needs water now' };
  if (water?.overdue) return { ...base, status: 'Thirsty: needs water' };
  if (water) return { ...base, status: 'Needs water soon' };
  if (isRipe(species, plant)) return { ...base, status: 'Ripe' };
  return { ...base, status: 'Growing' };
}
