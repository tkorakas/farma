import { defineWaterSpecies } from '../../sim/lifecycle';
import { PLANT_TUNING } from '../../sim/tuning';

const t = PLANT_TUNING.potato;

export const potato = defineWaterSpecies({
  id: 'potato',
  name: 'Potato',
  seedItem: 'potatoSeeds',
  growDays: t.growDays,
  stages: [
    ['seed', 0],
    ['sprout', 0.2],
    ['growing', 0.55],
    ['ripe', 1],
  ],
  waterEveryDays: t.waterEveryDays,
  graceDays: t.graceDays,
  harvest: { item: 'potatoes', qty: 5, harvests: t.harvests, regrowDays: t.regrowDays },
});
