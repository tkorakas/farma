import { defineWaterSpecies } from '../../sim/lifecycle';
import { PLANT_TUNING } from '../../sim/tuning';

const t = PLANT_TUNING.cabbage;

export const cabbage = defineWaterSpecies({
  id: 'cabbage',
  name: 'Cabbage',
  seedItem: 'cabbageSeeds',
  growDays: t.growDays,
  stages: [
    ['seed', 0],
    ['sprout', 0.2],
    ['growing', 0.55],
    ['ripe', 1],
  ],
  waterEveryDays: t.waterEveryDays,
  graceDays: t.graceDays,
  harvest: { item: 'cabbages', qty: 2, harvests: t.harvests, regrowDays: t.regrowDays },
});
