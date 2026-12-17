import type { SpeciesArt } from '../../sim/lifecycle';
import json from '../../../assets/sprites/carrot.json';
import url from '../../../assets/sprites/carrot.png?url';

/** One frame per stage, then a wilting and a dead look. No Pixi here: the sim-side tests import this. */
export const carrotArt: SpeciesArt = {
  url,
  json,
  stageFrames: { seed: 0, sprout: 1, growing: 2, ripe: 3 },
  wiltingFrame: 4,
  deadFrame: 5,
};
