import { describe, expect, it } from 'vitest';
import { PLANTS, type SpeciesId } from '../plants';
import { placeBed } from './beds';
import { careJobFor, clearRefusal, harvestRefusal, waterRefusal } from './care';
import { JOB_HANDLERS } from './jobs';
import { isSpent, newPlant, ripeAt } from './lifecycle';
import { plantNeeds } from './lifecycleSystem';
import { createGame, enqueue, type GameState } from './state';
import { step } from './step';
import { CLEAR_MINUTES, HARVEST_MINUTES, WATER_MINUTES } from './tuning';

/** A running game with a dug 3×1 bed at (20,3): tile 0 tomato, tile 1 wheat, tile 2 empty. */
function setup() {
  const state = createGame();
  enqueue(state, { type: 'setSpeed', speed: 1 });
  const bed = placeBed(state.map, 20, 3, 3, 1)!;
  bed.bed = 'dug';
  bed.crops = [newPlant(PLANTS.tomato, 0), newPlant(PLANTS.wheat, 0), null];
  return { state, bed, pack: state.farmers[0]!.pack };
}

function stepUntil(state: GameState, done: () => boolean, max = 5000) {
  for (let i = 0; i < max; i++) {
    step(state);
    if (done()) return;
  }
  throw new Error('condition never met');
}

const ripen = (p: { grown: number; species: SpeciesId }) => (p.grown = ripeAt(PLANTS[p.species]));

describe('water', () => {
  it('refuses an empty tile, a dead plant, a spent plant and a repeat order', () => {
    const { state, bed } = setup();
    expect(waterRefusal(state, bed.id, 2)).toBe('nothingPlanted');
    expect(waterRefusal(state, bed.id, 9)).toBe('notBed');
    bed.crops![1]!.dead = true;
    expect(waterRefusal(state, bed.id, 1)).toBe('dead');
    bed.crops![0]!.harvestsLeft = 0;
    expect(waterRefusal(state, bed.id, 0)).toBe('spent');
    bed.crops![0]!.harvestsLeft = 3;
    expect(waterRefusal(state, bed.id, 0)).toBeNull();
    enqueue(state, { type: 'orderWater', bedId: bed.id, tile: 0 });
    step(state);
    expect(waterRefusal(state, bed.id, 0)).toBe('alreadyOrdered');
  });

  it('two orders in one step queue one job', () => {
    const { state, bed } = setup();
    enqueue(state, { type: 'orderWater', bedId: bed.id, tile: 0 });
    enqueue(state, { type: 'orderWater', bedId: bed.id, tile: 0 });
    step(state);
    expect(state.jobs).toHaveLength(1);
    expect(JOB_HANDLERS.water.workRequired(state, state.jobs[0]!)).toBe(WATER_MINUTES);
    expect(JOB_HANDLERS.water.workSpots(state, state.jobs[0]!)).toEqual([{ x: 20, y: 3 }]);
  });

  it('completing it clears the need', () => {
    const { state, bed } = setup();
    state.tick = PLANTS.tomato.waterEvery - 10; // due: the plant was last watered at tick 0
    const plant = bed.crops![0]!;
    expect(plantNeeds(plant, state.tick)).toHaveLength(1);
    enqueue(state, { type: 'orderWater', bedId: bed.id, tile: 0 });
    stepUntil(state, () => state.jobs.length === 0);
    expect(plant.wateredAt).toBeGreaterThan(0);
    expect(plantNeeds(plant, state.tick)).toHaveLength(0);
  });

  it('a plant that dies mid-queue drops the job', () => {
    const { state, bed } = setup();
    enqueue(state, { type: 'orderWater', bedId: bed.id, tile: 0 });
    step(state);
    bed.crops![0]!.dead = true;
    step(state);
    expect(state.jobs).toHaveLength(0);
    expect(careJobFor(state, 'water', bed.id, 0)).toBeNull();
  });
});

describe('harvest', () => {
  it('only takes ripe plants', () => {
    const { state, bed } = setup();
    expect(harvestRefusal(state, bed.id, 0)).toBe('notRipe');
    expect(harvestRefusal(state, bed.id, 2)).toBe('nothingPlanted');
    ripen(bed.crops![0]!);
    expect(harvestRefusal(state, bed.id, 0)).toBeNull();
    enqueue(state, { type: 'orderHarvest', bedId: bed.id, tile: 1 });
    step(state);
    expect(state.jobs).toHaveLength(0);
  });

  it('counts room already claimed by queued harvests', () => {
    const { state, bed, pack } = setup();
    bed.crops = [newPlant(PLANTS.tomato, 0), newPlant(PLANTS.tomato, 0), null];
    bed.crops.forEach((p) => p && ripen(p));
    // Room for exactly one tomato yield (3): nine full slots and a slot with 47 of 50.
    for (let i = 0; i < 9; i++) pack.slots[i] = { item: 'fertilizer', qty: 1 };
    pack.slots[9] = { item: 'tomatoes', qty: 47 };
    enqueue(state, { type: 'orderHarvest', bedId: bed.id, tile: 0 });
    step(state);
    expect(harvestRefusal(state, bed.id, 1)).toBe('packFull');
    enqueue(state, { type: 'orderHarvest', bedId: bed.id, tile: 1 });
    step(state);
    expect(state.jobs.filter((j) => j.type === 'harvest')).toHaveLength(1);
  });

  it('a regrowing plant keeps growing with 2 of 3 left, and the last harvest makes it spent', () => {
    const { state, bed, pack } = setup();
    const plant = bed.crops![0]!;
    ripen(plant);
    enqueue(state, { type: 'orderHarvest', bedId: bed.id, tile: 0 });
    step(state);
    expect(JOB_HANDLERS.harvest.workRequired(state, state.jobs[0]!)).toBe(HARVEST_MINUTES);
    stepUntil(state, () => state.jobs.length === 0);
    expect(pack.slots.find((s) => s?.item === 'tomatoes')!.qty).toBe(3);
    expect(plant.harvestsLeft).toBe(2);
    expect(plant.grown).toBeGreaterThanOrEqual(PLANTS.tomato.harvest.regrowTo!);
    expect(plant.grown).toBeLessThan(PLANTS.tomato.harvest.regrowTo! + 10);
    expect(plant.grown).toBeLessThan(ripeAt(PLANTS.tomato));
    expect(isSpent(plant)).toBe(false);

    plant.harvestsLeft = 1;
    ripen(plant);
    enqueue(state, { type: 'orderHarvest', bedId: bed.id, tile: 0 });
    stepUntil(state, () => state.jobs.length === 0);
    expect(pack.slots.find((s) => s?.item === 'tomatoes')!.qty).toBe(6);
    expect(isSpent(plant)).toBe(true);
    expect(plantNeeds(plant, state.tick + 99999)).toEqual([]);
  });

  it('a spent plant does not die of thirst', () => {
    const { state, bed } = setup();
    const plant = bed.crops![1]!;
    ripen(plant);
    enqueue(state, { type: 'orderHarvest', bedId: bed.id, tile: 1 });
    stepUntil(state, () => state.jobs.length === 0);
    expect(isSpent(plant)).toBe(true);
    state.tick += 10 * 1440;
    for (let i = 0; i < 3000; i++) step(state);
    expect(plant.dead).toBe(false);
  });

  it('is all or nothing when the pack fills before it completes', () => {
    const { state, bed, pack } = setup();
    ripen(bed.crops![0]!);
    enqueue(state, { type: 'orderHarvest', bedId: bed.id, tile: 0 });
    step(state);
    for (let i = 0; i < 10; i++) pack.slots[i] = { item: 'fertilizer', qty: 1 };
    stepUntil(state, () => state.jobs.length === 0);
    expect(bed.crops![0]).toMatchObject({ harvestsLeft: 3 });
    expect(pack.slots.some((s) => s?.item === 'tomatoes')).toBe(false);
  });
});

describe('clear', () => {
  it('takes only spent or dead plants', () => {
    const { state, bed } = setup();
    expect(clearRefusal(state, bed.id, 0)).toBe('notClearable');
    expect(clearRefusal(state, bed.id, 2)).toBe('nothingPlanted');
    bed.crops![0]!.dead = true;
    expect(clearRefusal(state, bed.id, 0)).toBeNull();
    bed.crops![1]!.harvestsLeft = 0;
    expect(clearRefusal(state, bed.id, 1)).toBeNull();
  });

  it('empties the tile so it can be planted again', () => {
    const { state, bed, pack } = setup();
    bed.crops![0]!.dead = true;
    enqueue(state, { type: 'orderClear', bedId: bed.id, tile: 0 });
    step(state);
    expect(JOB_HANDLERS.clear.workRequired(state, state.jobs[0]!)).toBe(CLEAR_MINUTES);
    stepUntil(state, () => state.jobs.length === 0);
    expect(bed.crops![0]).toBeNull();
    pack.slots[0] = { item: 'wheatSeeds', qty: 2 };
    enqueue(state, { type: 'orderPlant', bedId: bed.id, tile: 0, packSlot: 0 });
    stepUntil(state, () => state.jobs.length === 0);
    expect(bed.crops![0]).toMatchObject({ species: 'wheat' });
  });

  it('a living plant is not cleared', () => {
    const { state, bed } = setup();
    enqueue(state, { type: 'orderClear', bedId: bed.id, tile: 0 });
    step(state);
    expect(state.jobs).toHaveLength(0);
  });
});
