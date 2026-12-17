import { describe, expect, it } from 'vitest';
import { PLANTS } from '../plants';
import { placeBed } from '../sim/beds';
import { newPlant, ripeAt } from '../sim/lifecycle';
import { addItems } from '../sim/inventory';
import { createGame, enqueue } from '../sim/state';
import { step } from '../sim/step';
import { findStorage } from '../sim/transfers';
import { jobRow } from './jobInfo';

describe('jobRow', () => {
  it('describes fetch and store jobs with item and quantity', () => {
    const state = createGame();
    addItems(findStorage(state)!.inventory!, 'wheatSeeds', 20);
    state.farmers[0]!.pack.slots[3] = { item: 'fertilizer', qty: 5 };
    enqueue(state, { type: 'orderFetch', fromSlot: 0 });
    enqueue(state, { type: 'orderStore', packSlot: 3 });
    step(state);
    const rows = state.jobs.map((j) => jobRow(state, j));
    expect(rows[0]).toMatchObject({ type: 'Fetch', detail: '20 × Wheat seeds' });
    expect(rows[0]!.target).toContain('Farmhouse');
    expect(rows[1]).toMatchObject({ type: 'Store', detail: '5 × Fertilizer' });
  });
});

describe('plant jobs', () => {
  it('names the crop and the bed tile', () => {
    const state = createGame();
    const bed = placeBed(state.map, 20, 3, 3, 2)!;
    bed.bed = 'dug';
    state.farmers[0]!.pack.slots[0] = { item: 'wheatSeeds', qty: 5 };
    enqueue(state, { type: 'orderPlant', bedId: bed.id, tile: 4, packSlot: 0 });
    step(state);
    const row = jobRow(state, state.jobs[0]!);
    expect(row).toMatchObject({ type: 'Plant', detail: 'Wheat at (21, 4)' });
    expect(row.target).toContain('Bed 3×2');
  });
});

describe('care jobs', () => {
  it('names the plant and tile, and shows the yield for a harvest', () => {
    const state = createGame();
    const bed = placeBed(state.map, 20, 3, 3, 1)!;
    bed.bed = 'dug';
    bed.crops = [newPlant(PLANTS.tomato, 0), newPlant(PLANTS.wheat, 0), newPlant(PLANTS.wheat, 0)];
    bed.crops[0]!.grown = ripeAt(PLANTS.tomato);
    bed.crops[2]!.dead = true;
    enqueue(state, { type: 'orderWater', bedId: bed.id, tile: 1 });
    enqueue(state, { type: 'orderHarvest', bedId: bed.id, tile: 0 });
    enqueue(state, { type: 'orderClear', bedId: bed.id, tile: 2 });
    step(state);
    const rows = state.jobs.map((j) => jobRow(state, j));
    expect(rows[0]).toMatchObject({ type: 'Water', detail: 'Wheat at (21, 3)' });
    expect(rows[1]).toMatchObject({ type: 'Harvest', detail: 'Tomato at (20, 3): 3 × Tomatoes' });
    expect(rows[2]).toMatchObject({ type: 'Clear', detail: 'Wheat at (22, 3)' });
  });
});
