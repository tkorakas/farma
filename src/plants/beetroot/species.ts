import { defineWaterSpecies } from '../../sim/lifecycle';
import { PLANT_TUNING } from '../../sim/tuning';

const t = PLANT_TUNING.beetroot;

export const beetroot = defineWaterSpecies({
  id: 'beetroot',
  name: 'Beetroot',
  seedItem: 'beetrootSeeds',
  growDays: t.growDays,
  stages: [
    ['seed', 0],
    ['sprout', 0.2],
    ['growing', 0.55],
    ['ripe', 1],
  ],
  waterEveryDays: t.waterEveryDays,
  graceDays: t.graceDays,
  harvest: { item: 'beetroots', qty: 3, harvests: t.harvests, regrowDays: t.regrowDays },
});
