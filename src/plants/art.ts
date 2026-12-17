import type { SpeciesArt } from '../sim/lifecycle';
import type { SpeciesId } from '.';
import { radishArt } from './radish/art';
import { lettuceArt } from './lettuce/art';
import { peasArt } from './peas/art';
import { carrotArt } from './carrot/art';
import { cucumberArt } from './cucumber/art';
import { beetrootArt } from './beetroot/art';
import { onionArt } from './onion/art';
import { cabbageArt } from './cabbage/art';
import { potatoArt } from './potato/art';
import { pumpkinArt } from './pumpkin/art';
import { tomatoArt } from './tomato/art';
import { wheatArt } from './wheat/art';

/** Sheet and frame mapping of every species. Render-side only; the sim never imports this. */
export const PLANT_ART: Record<SpeciesId, SpeciesArt> = {
  wheat: wheatArt,
  tomato: tomatoArt,
  radish: radishArt,
  lettuce: lettuceArt,
  peas: peasArt,
  carrot: carrotArt,
  cucumber: cucumberArt,
  beetroot: beetrootArt,
  onion: onionArt,
  cabbage: cabbageArt,
  potato: potatoArt,
  pumpkin: pumpkinArt,
};
