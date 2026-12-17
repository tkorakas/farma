import { defineWaterSpecies } from '../../sim/lifecycle';
import { PLANT_TUNING } from '../../sim/tuning';

const t = PLANT_TUNING.radish;

export const radish = defineWaterSpecies({
  id: 'radish',
  name: 'Radish',
  seedItem: 'radishSeeds',
  growDays: t.growDays,
  stages: [
    ['seed', 0],
    ['sprout', 0.2],
    ['growing', 0.55],
    ['ripe', 1],
  ],
  waterEveryDays: t.waterEveryDays,
  graceDays: t.graceDays,
  harvest: { item: 'radishes', qty: 3, harvests: t.harvests, regrowDays: t.regrowDays },
});
