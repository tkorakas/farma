import type { SpeciesArt } from '../sim/lifecycle';
import type { SpeciesId } from '.';
import { tomatoArt } from './tomato/art';
import { wheatArt } from './wheat/art';

/** Sheet and frame mapping of every species. Render-side only; the sim never imports this. */
export const PLANT_ART: Record<SpeciesId, SpeciesArt> = { wheat: wheatArt, tomato: tomatoArt };
