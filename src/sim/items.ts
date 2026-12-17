import type { Crop } from './map';
import { STACK_LIMITS } from './tuning';

export type ItemType = keyof typeof STACK_LIMITS;

export interface ItemInfo {
  name: string;
  stackLimit: number;
  /** Usable items can go in the farmer's pack and be applied to the world. Others can only be stored. */
  usable: boolean;
  /** The crop this item plants. Only seeds have one, and only seeds can paint. */
  seedCrop?: Crop;
}

export const ITEMS: Record<ItemType, ItemInfo> = {
  wheatSeeds: { name: 'Wheat seeds', stackLimit: STACK_LIMITS.wheatSeeds, usable: true, seedCrop: 'wheat' },
  tomatoSeeds: { name: 'Tomato seeds', stackLimit: STACK_LIMITS.tomatoSeeds, usable: true, seedCrop: 'tomato' },
  fertilizer: { name: 'Fertilizer', stackLimit: STACK_LIMITS.fertilizer, usable: true },
  eggs: { name: 'Eggs', stackLimit: STACK_LIMITS.eggs, usable: false },
};
