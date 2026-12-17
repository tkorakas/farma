import { defineWaterSpecies } from '../../sim/lifecycle';
import { PLANT_TUNING } from '../../sim/tuning';

const t = PLANT_TUNING.peas;

export const peas = defineWaterSpecies({
  id: 'peas',
  name: 'Peas',
  seedItem: 'peaSeeds',
  growDays: t.growDays,
  stages: [
    ['seed', 0],
    ['sprout', 0.2],
    ['growing', 0.55],
    ['ripe', 1],
  ],
  waterEveryDays: t.waterEveryDays,
  graceDays: t.graceDays,
  harvest: { item: 'peas', qty: 3, harvests: t.harvests, regrowDays: t.regrowDays },
});
