import { defineWaterSpecies } from '../../sim/lifecycle';
import { PLANT_TUNING } from '../../sim/tuning';

const t = PLANT_TUNING.cucumber;

export const cucumber = defineWaterSpecies({
  id: 'cucumber',
  name: 'Cucumber',
  seedItem: 'cucumberSeeds',
  growDays: t.growDays,
  stages: [
    ['seed', 0],
    ['sprout', 0.2],
    ['growing', 0.55],
    ['ripe', 1],
  ],
  waterEveryDays: t.waterEveryDays,
  graceDays: t.graceDays,
  harvest: { item: 'cucumbers', qty: 2, harvests: t.harvests, regrowDays: t.regrowDays },
});
