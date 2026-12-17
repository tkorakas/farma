import { describe, expect, it } from 'vitest';
import { createInventory } from '../sim/inventory';
import { shownActiveSlot, toggleActiveSlot } from './brush';

describe('active brush slot', () => {
  const pack = createInventory(10);
  pack.slots[2] = { item: 'fertilizer', qty: 5 };
  pack.slots[4] = { item: 'wheatSeeds', qty: 9 };

  it('selects, switches and toggles off', () => {
    expect(toggleActiveSlot(null, 2, pack)).toBe(2);
    expect(toggleActiveSlot(2, 4, pack)).toBe(4);
    expect(toggleActiveSlot(2, 2, pack)).toBeNull();
  });

  it('ignores empty slots', () => {
    expect(toggleActiveSlot(null, 0, pack)).toBeNull();
    expect(toggleActiveSlot(2, 0, pack)).toBe(2);
  });

  it('shows no active slot when the chosen slot is empty', () => {
    expect(shownActiveSlot(2, pack)).toBe(2);
    expect(shownActiveSlot(0, pack)).toBeNull();
    expect(shownActiveSlot(null, pack)).toBeNull();
  });
});
