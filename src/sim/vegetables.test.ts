import { describe, expect, it } from 'vitest';
import { PLANTS, SPECIES_IDS, type SpeciesId } from '../plants';
import { ITEMS } from './items';
import { placeBed } from './beds';
import { newPlant, ripeAt } from './lifecycle';
import { lifecycleSystem } from './lifecycleSystem';
import { createGame } from './state';
import { DAY_MINUTES, PLANT_TUNING } from './tuning';

const NEW_SPECIES = SPECIES_IDS.filter((id) => id !== 'wheat' && id !== 'tomato');

describe('vegetable items', () => {
  it.each(SPECIES_IDS)('%s: seeds are usable and plant it, the harvest is not usable', (id) => {
    const species = PLANTS[id];
    const seeds = ITEMS[species.seedItem as keyof typeof ITEMS];
    expect(seeds.usable).toBe(true);
    expect(seeds.seedSpecies).toBe(id);
    const harvest = ITEMS[species.harvest.item as keyof typeof ITEMS];
    expect(harvest.usable).toBe(false);
    expect(harvest.seedSpecies).toBeUndefined();
  });

  it('there are ten new species', () => expect(NEW_SPECIES).toHaveLength(10));
});

describe('vegetable balance', () => {
  const days = (id: SpeciesId) => PLANT_TUNING[id].growDays;

  it('radish is the fastest of all', () => {
    for (const id of SPECIES_IDS) if (id !== 'radish') expect(days('radish')).toBeLessThan(days(id));
  });

  it('potato and pumpkin outlast tomato', () => {
    expect(days('potato')).toBeGreaterThan(days('tomato'));
    expect(days('pumpkin')).toBeGreaterThan(days('tomato'));
  });

  it('lettuce is thirstier than potato', () => {
    expect(PLANT_TUNING.lettuce.waterEveryDays).toBeLessThan(PLANT_TUNING.potato.waterEveryDays);
  });

  it('only tomato, peas and cucumber give more than one harvest', () => {
    const repeat = SPECIES_IDS.filter((id) => PLANT_TUNING[id].harvests > 1).sort();
    expect(repeat).toEqual(['cucumber', 'peas', 'tomato']);
  });
});

describe('vegetable growth', () => {
  it.each(NEW_SPECIES)('%s grows to ripe when watered and harvests its own item', (id) => {
    const state = createGame();
    const bed = placeBed(state.map, 20, 3, 1, 1)!;
    bed.bed = 'dug';
    const species = PLANTS[id];
    const plant = newPlant(species, 0);
    bed.crops = [plant];
    const total = ripeAt(species);
    for (let i = 0; i < total + 1; i++) {
      state.tick++;
      if (i % 30 === 0) plant.wateredAt = state.tick;
      lifecycleSystem(state);
    }
    expect(plant.dead).toBeFalsy();
    expect(plant.grown).toBeGreaterThanOrEqual(total);
    expect(species.harvest.item in ITEMS).toBe(true);
    expect(total).toBe(PLANT_TUNING[id].growDays * DAY_MINUTES);
  });
});
