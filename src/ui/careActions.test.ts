import { describe, expect, it } from 'vitest';
import { PLANTS } from '../plants';
import { placeBed } from '../sim/beds';
import { newPlant, ripeAt } from '../sim/lifecycle';
import { createGame, enqueue } from '../sim/state';
import { step } from '../sim/step';
import { careActions } from './careActions';

function setup() {
  const state = createGame();
  const bed = placeBed(state.map, 20, 3, 1, 1)!;
  bed.bed = 'dug';
  const plant = newPlant(PLANTS.tomato, 0);
  bed.crops = [plant];
  return { state, bed, plant, tile: { x: 20, y: 3 } };
}

describe('careActions', () => {
  it('offers nothing for a healthy, unripe plant and for an empty tile', () => {
    const { state, bed, tile } = setup();
    expect(careActions(state, tile)).toBeNull();
    bed.crops![0] = null;
    expect(careActions(state, tile)).toBeNull();
  });

  it('thirsty plant: Water', () => {
    const { state, bed, tile } = setup();
    state.tick = PLANTS.tomato.waterEvery;
    expect(careActions(state, tile)).toEqual({ label: 'Water', command: { type: 'orderWater', bedId: bed.id, tile: 0 } });
  });

  it('ripe plant: Harvest', () => {
    const { state, bed, plant, tile } = setup();
    plant.grown = ripeAt(PLANTS.tomato);
    expect(careActions(state, tile)).toEqual({ label: 'Harvest', command: { type: 'orderHarvest', bedId: bed.id, tile: 0 } });
  });

  it('spent and dead plants: Clear', () => {
    const { state, bed, plant, tile } = setup();
    plant.harvestsLeft = 0;
    expect(careActions(state, tile)).toMatchObject({ label: 'Clear' });
    plant.harvestsLeft = 3;
    plant.dead = true;
    expect(careActions(state, tile)).toEqual({ label: 'Clear', command: { type: 'orderClear', bedId: bed.id, tile: 0 } });
  });

  it('hides the action once it is ordered', () => {
    const { state, bed, plant, tile } = setup();
    plant.dead = true;
    enqueue(state, { type: 'orderClear', bedId: bed.id, tile: 0 });
    step(state);
    expect(careActions(state, tile)).toBeNull();
  });
});
