import type { SpeciesArt } from '../../sim/lifecycle';
import json from '../../../assets/sprites/cucumber.json';
import url from '../../../assets/sprites/cucumber.png?url';

/** One frame per stage, then a wilting and a dead look. No Pixi here: the sim-side tests import this. */
export const cucumberArt: SpeciesArt = {
  url,
  json,
  stageFrames: { seed: 0, sprout: 1, growing: 2, ripe: 3 },
  wiltingFrame: 4,
  deadFrame: 5,
};
