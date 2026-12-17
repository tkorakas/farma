import { describe, expect, it } from 'vitest';
import { PLANTS } from '../plants';
import { addItems } from './inventory';
import { newPlant } from './lifecycle';
import { JOB_HANDLERS } from './jobs';
import { placeBed } from './beds';
import { freeSeeds, plantJobFor, plantRefusal, reservedInPackSlot } from './planting';
import { createGame, enqueue, type GameState } from './state';
import { step } from './step';
import { PLANT_MINUTES } from './tuning';
import { findStorage } from './transfers';

/** A running game with a 2×1 bed at (20,3), optionally dug, and 20 wheat seeds in pack slot 0. */
function setup(dug = true) {
  const state = createGame();
  enqueue(state, { type: 'setSpeed', speed: 1 });
  const bed = placeBed(state.map, 20, 3, 2, 1)!;
  if (dug) bed.bed = 'dug';
  const pack = state.farmers[0]!.pack;
  pack.slots[0] = { item: 'wheatSeeds', qty: 20 };
  return { state, bed, pack };
}

function stepUntil(state: GameState, done: () => boolean, max = 5000) {
  for (let i = 0; i < max; i++) {
    step(state);
    if (done()) return;
  }
  throw new Error('condition never met');
}

describe('seed reservations', () => {
  it('counts free seeds with 0, 1 and several plant jobs', () => {
    const { state, bed } = setup();
    expect(freeSeeds(state, 0)).toBe(20);
    enqueue(state, { type: 'orderPlant', bedId: bed.id, tile: 0, packSlot: 0 });
    step(state);
    expect(reservedInPackSlot(state, 0)).toBe(1);
    expect(freeSeeds(state, 0)).toBe(19);
    enqueue(state, { type: 'orderPlant', bedId: bed.id, tile: 1, packSlot: 0 });
    step(state);
    expect(freeSeeds(state, 0)).toBe(18);
    expect(freeSeeds(state, 5)).toBe(0); // empty slot
  });

  it('refuses a store while seeds are reserved, and allows it after cancelling', () => {
    const { state, bed } = setup();
    enqueue(state, { type: 'orderPlant', bedId: bed.id, tile: 0, packSlot: 0 });
    enqueue(state, { type: 'orderStore', packSlot: 0 });
    step(state);
    expect(state.jobs.map((j) => j.type)).toEqual(['plant']);
    enqueue(state, { type: 'cancelJob', jobId: state.jobs[0]!.id });
    enqueue(state, { type: 'orderStore', packSlot: 0 });
    step(state);
    expect(state.jobs.map((j) => j.type)).toEqual(['store']);
  });
});

describe('plantRefusal', () => {
  it('returns null for a plantable tile', () => {
    const { state, bed } = setup();
    expect(plantRefusal(state, bed.id, 0, 0)).toBeNull();
  });

  it('notDug', () => {
    const { state, bed } = setup(false);
    expect(plantRefusal(state, bed.id, 0, 0)).toBe('notDug');
  });

  it('digOrdered', () => {
    const { state, bed } = setup(false);
    enqueue(state, { type: 'orderDig', bedId: bed.id });
    step(state);
    expect(plantRefusal(state, bed.id, 0, 0)).toBe('digOrdered');
  });

  it('alreadyPlanted', () => {
    const { state, bed } = setup();
    bed.crops![0] = newPlant(PLANTS.wheat, 0);
    expect(plantRefusal(state, bed.id, 0, 0)).toBe('alreadyPlanted');
  });

  it('alreadyOrdered', () => {
    const { state, bed } = setup();
    enqueue(state, { type: 'orderPlant', bedId: bed.id, tile: 0, packSlot: 0 });
    step(state);
    expect(plantRefusal(state, bed.id, 0, 0)).toBe('alreadyOrdered');
  });

  it('noSeeds when every seed is reserved', () => {
    const { state, bed, pack } = setup();
    pack.slots[0]!.qty = 1;
    enqueue(state, { type: 'orderPlant', bedId: bed.id, tile: 0, packSlot: 0 });
    step(state);
    expect(plantRefusal(state, bed.id, 1, 0)).toBe('noSeeds');
  });

  it('notSeeds for an empty slot or a non-seed item', () => {
    const { state, bed, pack } = setup();
    pack.slots[1] = { item: 'fertilizer', qty: 5 };
    expect(plantRefusal(state, bed.id, 0, 1)).toBe('notSeeds');
    expect(plantRefusal(state, bed.id, 0, 2)).toBe('notSeeds');
  });

  it('pendingStore', () => {
    const { state, bed } = setup();
    addItems(findStorage(state)!.inventory!, 'eggs', 1);
    enqueue(state, { type: 'orderStore', packSlot: 0 });
    step(state);
    expect(state.jobs[0]!.type).toBe('store');
    expect(plantRefusal(state, bed.id, 0, 0)).toBe('pendingStore');
  });

  it('notBed for a bad bed or tile', () => {
    const { state, bed } = setup();
    expect(plantRefusal(state, 9999, 0, 0)).toBe('notBed');
    expect(plantRefusal(state, bed.id, 2, 0)).toBe('notBed');
    expect(plantRefusal(state, bed.id, -1, 0)).toBe('notBed');
  });
});

describe('plant job', () => {
  it('plants the crop and leaves 19 of 20 seeds', () => {
    const { state, bed, pack } = setup();
    enqueue(state, { type: 'orderPlant', bedId: bed.id, tile: 1, packSlot: 0 });
    stepUntil(state, () => bed.crops![1] !== null);
    expect(bed.crops![0]).toBeNull();
    expect(bed.crops![1]).toMatchObject({ species: 'wheat', stalled: 0, dead: false, harvestsLeft: 1 });
    expect(pack.slots[0]).toEqual({ item: 'wheatSeeds', qty: 19 });
    expect(state.jobs).toHaveLength(0);
  });

  it('works the tile for PLANT_MINUTES and stands on it', () => {
    const { state, bed } = setup();
    enqueue(state, { type: 'orderPlant', bedId: bed.id, tile: 1, packSlot: 0 });
    step(state);
    const job = plantJobFor(state, bed.id, 1)!;
    expect(JOB_HANDLERS.plant.workRequired(state, job)).toBe(PLANT_MINUTES);
    expect(JOB_HANDLERS.plant.workSpots(state, job)).toEqual([{ x: 21, y: 3 }]);
  });

  it('a job whose seeds are gone leaves the queue with the tile empty', () => {
    const { state, bed, pack } = setup();
    enqueue(state, { type: 'orderPlant', bedId: bed.id, tile: 0, packSlot: 0 });
    step(state);
    pack.slots[0] = null;
    step(state);
    expect(state.jobs).toHaveLength(0);
    expect(bed.crops![0]).toBeNull();
  });

  it('mixes seed types in one bed', () => {
    const { state, bed, pack } = setup();
    pack.slots[1] = { item: 'tomatoSeeds', qty: 10 };
    enqueue(state, { type: 'orderPlant', bedId: bed.id, tile: 0, packSlot: 0 });
    enqueue(state, { type: 'orderPlant', bedId: bed.id, tile: 1, packSlot: 1 });
    stepUntil(state, () => state.jobs.length === 0);
    expect(bed.crops!.map((c) => c?.species)).toEqual(['wheat', 'tomato']);
    expect(pack.slots[0]!.qty).toBe(19);
    expect(pack.slots[1]!.qty).toBe(9);
  });

  it('each vegetable seed plants its own species', () => {
    const state = createGame();
    enqueue(state, { type: 'setSpeed', speed: 1 });
    const bed = placeBed(state.map, 20, 3, 3, 1)!;
    bed.bed = 'dug';
    const pack = state.farmers[0]!.pack;
    pack.slots[0] = { item: 'carrotSeeds', qty: 5 };
    pack.slots[1] = { item: 'pumpkinSeeds', qty: 5 };
    pack.slots[2] = { item: 'peaSeeds', qty: 5 };
    for (let tile = 0; tile < 3; tile++) enqueue(state, { type: 'orderPlant', bedId: bed.id, tile, packSlot: tile });
    stepUntil(state, () => state.jobs.length === 0);
    expect(bed.crops!.map((c) => c?.species)).toEqual(['carrot', 'pumpkin', 'peas']);
  });
});

describe('planted tiles live', () => {
  it('a planted tile stalls after a day unwatered and dies after two', () => {
    const { state, bed } = setup();
    enqueue(state, { type: 'orderPlant', bedId: bed.id, tile: 0, packSlot: 0 });
    stepUntil(state, () => bed.crops![0] !== null);
    const plant = bed.crops![0]!;
    const minute = PLANTS.wheat.waterEvery;
    for (let i = 0; i < 24 * 60; i++) step(state); // a day: still inside the interval
    expect(plant.stalled).toBe(0);
    expect(plant.grown).toBeGreaterThan(1000);
    for (let i = 0; i < 24 * 60; i++) step(state); // second day: overdue from here on
    expect(minute).toBe(2 * 24 * 60);
    expect(plant.stalled).toBeGreaterThan(0);
    expect(plant.dead).toBe(false);
    const grown = plant.grown;
    for (let i = 0; i < 24 * 60; i++) step(state);
    expect(plant.dead).toBe(true);
    expect(plant.grown).toBeLessThan(grown + 30);
  });
});

describe('orderPlant command', () => {
  it('two orders for the same tile in one step queue one job', () => {
    const { state, bed } = setup();
    enqueue(state, { type: 'orderPlant', bedId: bed.id, tile: 0, packSlot: 0 });
    enqueue(state, { type: 'orderPlant', bedId: bed.id, tile: 0, packSlot: 0 });
    step(state);
    expect(state.jobs).toHaveLength(1);
  });

  it('while paused queues the job without unpausing', () => {
    const { state, bed } = setup();
    enqueue(state, { type: 'togglePause' });
    step(state);
    expect(state.clock.paused).toBe(true);
    enqueue(state, { type: 'orderPlant', bedId: bed.id, tile: 0, packSlot: 0 });
    step(state);
    expect(state.jobs).toHaveLength(1);
    expect(state.clock.paused).toBe(true);
  });

  it('cancelling frees the seed', () => {
    const { state, bed } = setup();
    enqueue(state, { type: 'orderPlant', bedId: bed.id, tile: 0, packSlot: 0 });
    step(state);
    expect(freeSeeds(state, 0)).toBe(19);
    enqueue(state, { type: 'cancelJob', jobId: state.jobs[0]!.id });
    step(state);
    expect(freeSeeds(state, 0)).toBe(20);
  });
});

describe('full flow', () => {
  it('fetch seeds, dig a 2×1 bed, plant both tiles with different seeds', () => {
    const state = createGame();
    enqueue(state, { type: 'setSpeed', speed: 1 });
    const storage = findStorage(state)!.inventory!;
    addItems(storage, 'wheatSeeds', 20);
    addItems(storage, 'tomatoSeeds', 10);
    const bed = placeBed(state.map, 20, 3, 2, 1)!;
    enqueue(state, { type: 'orderFetch', fromSlot: 0 });
    enqueue(state, { type: 'orderFetch', fromSlot: 1 });
    enqueue(state, { type: 'orderDig', bedId: bed.id });
    stepUntil(state, () => state.jobs.length === 0 && bed.bed === 'dug');
    const pack = state.farmers[0]!.pack;
    expect(pack.slots.slice(0, 2).map((s) => s?.item)).toEqual(['wheatSeeds', 'tomatoSeeds']);
    enqueue(state, { type: 'orderPlant', bedId: bed.id, tile: 0, packSlot: 0 });
    enqueue(state, { type: 'orderPlant', bedId: bed.id, tile: 1, packSlot: 1 });
    stepUntil(state, () => state.jobs.length === 0);
    expect(bed.crops!.map((c) => c?.species)).toEqual(['wheat', 'tomato']);
    expect(pack.slots[0]).toEqual({ item: 'wheatSeeds', qty: 19 });
    expect(pack.slots[1]).toEqual({ item: 'tomatoSeeds', qty: 9 });
  });
});
