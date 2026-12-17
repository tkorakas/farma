import { describe, expect, it } from 'vitest';
import { PLANTS, SPECIES_IDS } from '../plants';
import { defineWaterSpecies } from '../sim/lifecycle';
import { PLANT_TUNING } from '../sim/tuning';
import { allPlants, gameFacts, searchPlants } from './knowledge';

describe('allPlants', () => {
  it('lists exactly the game species, ordered by name', () => {
    expect(allPlants()).toEqual([...SPECIES_IDS].sort((a, b) => PLANTS[a].name.localeCompare(PLANTS[b].name)));
  });
});

describe('searchPlants', () => {
  it('shows every plant for an empty search', () => {
    expect(searchPlants('')).toEqual(allPlants());
    expect(searchPlants('   ')).toEqual(allPlants());
  });
  it('matches the common name', () => expect(searchPlants('tom')).toEqual(['tomato']));
  it('matches the botanical name', () => expect(searchPlants('solanum')).toEqual(['potato', 'tomato']));
  it('matches the family', () => expect(searchPlants('poaceae')).toEqual(['wheat']));
  it('ignores case', () => expect(searchPlants('WHEAT')).toEqual(['wheat']));
  it('ignores accents', () => expect(searchPlants('tómato')).toEqual(['tomato']));
  it('returns nothing when no plant matches', () => expect(searchPlants('zzz')).toEqual([]));
});

describe('gameFacts', () => {
  it('reads the numbers from the tuning of the species', () => {
    const t = PLANT_TUNING.tomato;
    expect(gameFacts(PLANTS.tomato)).toEqual({ daysToRipe: t.growDays, waterEveryDays: t.waterEveryDays, harvests: t.harvests });
  });

  it('follows a retuned species', () => {
    const make = (growDays: number) =>
      defineWaterSpecies({
        id: 'tomato',
        name: 'Tomato',
        seedItem: 'tomatoSeeds',
        growDays,
        stages: [['seed', 0], ['ripe', 1]],
        waterEveryDays: 1,
        graceDays: 0.5,
        harvest: { item: 'tomatoes', qty: 3, harvests: 2, regrowDays: null },
      });
    expect(gameFacts(make(3)).daysToRipe).toBe(3);
    expect(gameFacts(make(5)).daysToRipe).toBe(5);
  });
});

describe('ripeArt', () => {
  it('finds the ripe frame of every species on its sheet', async () => {
    const { PLANT_ART } = await import('../plants/art');
    const { ripeArt } = await import('./knowledge');
    for (const id of Object.keys(PLANT_ART) as (keyof typeof PLANT_ART)[]) {
      const crop = ripeArt(PLANT_ART[id]);
      expect(crop, id).not.toBeNull();
      expect(crop!.x + crop!.w).toBeLessThanOrEqual(crop!.sheetW);
    }
  });
});
