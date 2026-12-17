import { describe, expect, it } from 'vitest';
import { placeBed } from '../sim/beds';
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
