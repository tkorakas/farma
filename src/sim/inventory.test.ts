import { describe, expect, it } from 'vitest';
import { addItems, createInventory, freeSlots, removeFromSlot, usedSlots } from './inventory';
import { ITEMS } from './items';

describe('item catalog', () => {
  it('marks seeds and fertilizer usable and eggs not', () => {
    expect(ITEMS.wheatSeeds.usable).toBe(true);
    expect(ITEMS.tomatoSeeds.usable).toBe(true);
    expect(ITEMS.fertilizer.usable).toBe(true);
    expect(ITEMS.eggs.usable).toBe(false);
  });
});

describe('inventory', () => {
  it('respects the stack limit and never mixes items', () => {
    const inv = createInventory(4);
    const limit = ITEMS.wheatSeeds.stackLimit;
    expect(addItems(inv, 'wheatSeeds', limit + 5)).toBe(true);
    expect(inv.slots[0]).toEqual({ item: 'wheatSeeds', qty: limit });
    expect(inv.slots[1]).toEqual({ item: 'wheatSeeds', qty: 5 });
    addItems(inv, 'fertilizer', 3);
    expect(inv.slots[2]).toEqual({ item: 'fertilizer', qty: 3 });
    expect(usedSlots(inv)).toBe(3);
    expect(freeSlots(inv)).toBe(1);
  });

  it('merges into existing stacks before empty slots', () => {
    const inv = createInventory(4);
    inv.slots[2] = { item: 'wheatSeeds', qty: 40 };
    addItems(inv, 'wheatSeeds', 20);
    expect(inv.slots[2]).toEqual({ item: 'wheatSeeds', qty: 50 });
    expect(inv.slots[0]).toEqual({ item: 'wheatSeeds', qty: 10 });
  });

  it('leaves the inventory unchanged when the amount does not fit', () => {
    const inv = createInventory(1);
    inv.slots[0] = { item: 'wheatSeeds', qty: 45 };
    const before = JSON.stringify(inv);
    expect(addItems(inv, 'wheatSeeds', 6)).toBe(false);
    expect(addItems(inv, 'eggs', 1)).toBe(false);
    expect(JSON.stringify(inv)).toBe(before);
  });

  it('empties a slot when removing down to zero', () => {
    const inv = createInventory(2);
    addItems(inv, 'fertilizer', 5);
    expect(removeFromSlot(inv, 0, 2)).toBe(true);
    expect(inv.slots[0]).toEqual({ item: 'fertilizer', qty: 3 });
    expect(removeFromSlot(inv, 0, 4)).toBe(false);
    expect(removeFromSlot(inv, 0)).toBe(true);
    expect(inv.slots[0]).toBeNull();
    expect(removeFromSlot(inv, 0)).toBe(false);
  });
});
