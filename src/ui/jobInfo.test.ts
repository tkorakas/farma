import { describe, expect, it } from 'vitest';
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
