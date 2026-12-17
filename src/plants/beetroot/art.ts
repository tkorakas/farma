import type { SpeciesArt } from '../../sim/lifecycle';
import json from '../../../assets/sprites/beetroot.json';
import url from '../../../assets/sprites/beetroot.png?url';

/** One frame per stage, then a wilting and a dead look. No Pixi here: the sim-side tests import this. */
export const beetrootArt: SpeciesArt = {
  url,
  json,
  stageFrames: { seed: 0, sprout: 1, growing: 2, ripe: 3 },
  wiltingFrame: 4,
  deadFrame: 5,
};
