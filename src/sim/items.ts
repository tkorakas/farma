import type { SpeciesId } from '../plants';
import { STACK_LIMITS } from './tuning';

export type ItemType = keyof typeof STACK_LIMITS;

export interface ItemInfo {
  name: string;
  stackLimit: number;
  /** Usable items can go in the farmer's pack and be applied to the world. Others can only be stored. */
  usable: boolean;
  /** The species this item plants. Only seeds have one, and only seeds can paint. */
  seedSpecies?: SpeciesId;
}

export const ITEMS: Record<ItemType, ItemInfo> = {
  wheatSeeds: { name: 'Wheat seeds', stackLimit: STACK_LIMITS.wheatSeeds, usable: true, seedSpecies: 'wheat' },
  tomatoSeeds: { name: 'Tomato seeds', stackLimit: STACK_LIMITS.tomatoSeeds, usable: true, seedSpecies: 'tomato' },
  fertilizer: { name: 'Fertilizer', stackLimit: STACK_LIMITS.fertilizer, usable: true },
  wheat: { name: 'Wheat', stackLimit: STACK_LIMITS.wheat, usable: false },
  tomatoes: { name: 'Tomatoes', stackLimit: STACK_LIMITS.tomatoes, usable: false },
  eggs: { name: 'Eggs', stackLimit: STACK_LIMITS.eggs, usable: false },
};
