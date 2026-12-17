import { defineWaterSpecies } from '../../sim/lifecycle';
import { PLANT_TUNING } from '../../sim/tuning';

const t = PLANT_TUNING.carrot;

export const carrot = defineWaterSpecies({
  id: 'carrot',
  name: 'Carrot',
  seedItem: 'carrotSeeds',
  growDays: t.growDays,
  stages: [
    ['seed', 0],
    ['sprout', 0.2],
    ['growing', 0.55],
    ['ripe', 1],
  ],
  waterEveryDays: t.waterEveryDays,
  graceDays: t.graceDays,
  harvest: { item: 'carrots', qty: 4, harvests: t.harvests, regrowDays: t.regrowDays },
});
