import { describe, expect, it, vi } from 'vitest';

vi.mock('./tuning', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./tuning')>()),
  DIG_MINUTES_PER_TILE: 40,
}));

import { JOB_HANDLERS } from './jobs';
import { getStructureAt } from './map';
import { createGame, enqueue } from './state';
import { step } from './step';

describe('balance config', () => {
  it('changing DIG_MINUTES_PER_TILE alone changes how long digging takes', () => {
    const state = createGame();
    const bed = getStructureAt(state.map, 14, 7)!; // 3×2 = 6 tiles
    enqueue(state, { type: 'orderDig', bedId: bed.id });
    step(state);
    // 6 tiles × 40 minutes (the default 20 would give 120).
    expect(JOB_HANDLERS.dig.workRequired(state, state.jobs[0]!)).toBe(240);
  });
});
