import { defineWaterSpecies } from '../../sim/lifecycle';
import { PLANT_TUNING } from '../../sim/tuning';

const t = PLANT_TUNING.onion;

export const onion = defineWaterSpecies({
  id: 'onion',
  name: 'Onion',
  seedItem: 'onionSeeds',
  growDays: t.growDays,
  stages: [
    ['seed', 0],
    ['sprout', 0.2],
    ['growing', 0.55],
    ['ripe', 1],
  ],
  waterEveryDays: t.waterEveryDays,
  graceDays: t.graceDays,
  harvest: { item: 'onions', qty: 4, harvests: t.harvests, regrowDays: t.regrowDays },
});
