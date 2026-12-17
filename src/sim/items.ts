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
  radishSeeds: { name: 'Radish seeds', stackLimit: STACK_LIMITS.radishSeeds, usable: true, seedSpecies: 'radish' },
  lettuceSeeds: { name: 'Lettuce seeds', stackLimit: STACK_LIMITS.lettuceSeeds, usable: true, seedSpecies: 'lettuce' },
  peaSeeds: { name: 'Pea seeds', stackLimit: STACK_LIMITS.peaSeeds, usable: true, seedSpecies: 'peas' },
  carrotSeeds: { name: 'Carrot seeds', stackLimit: STACK_LIMITS.carrotSeeds, usable: true, seedSpecies: 'carrot' },
  cucumberSeeds: { name: 'Cucumber seeds', stackLimit: STACK_LIMITS.cucumberSeeds, usable: true, seedSpecies: 'cucumber' },
  beetrootSeeds: { name: 'Beetroot seeds', stackLimit: STACK_LIMITS.beetrootSeeds, usable: true, seedSpecies: 'beetroot' },
  onionSeeds: { name: 'Onion seeds', stackLimit: STACK_LIMITS.onionSeeds, usable: true, seedSpecies: 'onion' },
  cabbageSeeds: { name: 'Cabbage seeds', stackLimit: STACK_LIMITS.cabbageSeeds, usable: true, seedSpecies: 'cabbage' },
  potatoSeeds: { name: 'Potato seeds', stackLimit: STACK_LIMITS.potatoSeeds, usable: true, seedSpecies: 'potato' },
  pumpkinSeeds: { name: 'Pumpkin seeds', stackLimit: STACK_LIMITS.pumpkinSeeds, usable: true, seedSpecies: 'pumpkin' },
  fertilizer: { name: 'Fertilizer', stackLimit: STACK_LIMITS.fertilizer, usable: true },
  wheat: { name: 'Wheat', stackLimit: STACK_LIMITS.wheat, usable: false },
  tomatoes: { name: 'Tomatoes', stackLimit: STACK_LIMITS.tomatoes, usable: false },
  radishes: { name: 'Radishes', stackLimit: STACK_LIMITS.radishes, usable: false },
  lettuce: { name: 'Lettuce', stackLimit: STACK_LIMITS.lettuce, usable: false },
  peas: { name: 'Peas', stackLimit: STACK_LIMITS.peas, usable: false },
  carrots: { name: 'Carrots', stackLimit: STACK_LIMITS.carrots, usable: false },
  cucumbers: { name: 'Cucumbers', stackLimit: STACK_LIMITS.cucumbers, usable: false },
  beetroots: { name: 'Beetroots', stackLimit: STACK_LIMITS.beetroots, usable: false },
  onions: { name: 'Onions', stackLimit: STACK_LIMITS.onions, usable: false },
  cabbages: { name: 'Cabbages', stackLimit: STACK_LIMITS.cabbages, usable: false },
  potatoes: { name: 'Potatoes', stackLimit: STACK_LIMITS.potatoes, usable: false },
  pumpkins: { name: 'Pumpkins', stackLimit: STACK_LIMITS.pumpkins, usable: false },
  eggs: { name: 'Eggs', stackLimit: STACK_LIMITS.eggs, usable: false },
};
