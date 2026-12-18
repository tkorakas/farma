import { describe, expect, it } from 'vitest';
import { PLANTS } from '../plants';
import { placeBed } from '../sim/beds';
import { newPlant } from '../sim/lifecycle';
import { createMap } from '../sim/map';
import { removeBedLabel } from './bedRemoval';

describe('removeBedLabel', () => {
  const dugBed = (plants: number, dead = 0) => {
    const bed = placeBed(createMap(), 2, 2, 3, 2)!;
    bed.bed = 'dug';
    for (let i = 0; i < plants; i++) bed.crops![i] = { ...newPlant(PLANTS.wheat, 0), dead: i < dead };
    return bed;
  };

  it('is plain before the first press', () => {
    expect(removeBedLabel(dugBed(3), false)).toBe('Remove bed');
  });

  it('counts the plants that will be lost, dead ones included', () => {
    expect(removeBedLabel(dugBed(5, 2), true)).toBe('Confirm remove: 5 plants are lost');
    expect(removeBedLabel(dugBed(1), true)).toBe('Confirm remove: 1 plant is lost');
  });

  it('mentions the dug soil when there are no plants', () => {
    expect(removeBedLabel(dugBed(0), true)).toBe('Confirm remove: the dug soil is lost');
  });
});
