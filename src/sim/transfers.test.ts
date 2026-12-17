import { describe, expect, it, vi } from 'vitest';
import { addItems } from './inventory';
import { JOB_HANDLERS } from './jobs';
import { doorTile } from './layout';
import { createGame, enqueue, type GameState } from './state';
import { step } from './step';
import { availableInSlot, findStorage, pendingPackSlots, reservedInSlot } from './transfers';

function setup() {
  const state = createGame();
  enqueue(state, { type: 'setSpeed', speed: 1 });
  const house = findStorage(state)!;
  const farmer = state.farmers[0]!;
  return { state, house, storage: house.inventory!, farmer, pack: farmer.pack };
}

function stepUntil(state: GameState, done: () => boolean, max = 5000): number {
  for (let i = 1; i <= max; i++) {
    step(state);
    if (done()) return i;
  }
  throw new Error('condition never met');
}

describe('inventories in a new game', () => {
  it('has 30 empty farmhouse slots and 10 empty pack slots', () => {
    const { storage, pack } = setup();
    expect(storage.slots).toHaveLength(30);
    expect(pack.slots).toHaveLength(10);
    expect([...storage.slots, ...pack.slots].every((s) => s === null)).toBe(true);
  });

  it('round-trips through JSON', () => {
    const { state, storage } = setup();
    addItems(storage, 'wheatSeeds', 20);
    state.commandQueue = [];
    const copy = JSON.parse(JSON.stringify(state));
    expect(copy.farmers).toEqual(state.farmers);
    expect(copy.map.structures).toEqual(state.map.structures);
  });
});

describe('reservations', () => {
  it('one and several queued fetches reduce what is available', () => {
    const { state, storage } = setup();
    addItems(storage, 'wheatSeeds', 50);
    addItems(storage, 'fertilizer', 20);
    enqueue(state, { type: 'orderFetch', fromSlot: 0 });
    enqueue(state, { type: 'orderFetch', fromSlot: 0 });
    enqueue(state, { type: 'orderFetch', fromSlot: 1 });
    step(state);
    expect(state.jobs).toHaveLength(2); // second order for slot 0 refused
    expect(reservedInSlot(state, 0)).toBe(50);
    expect(availableInSlot(state, storage, 0)).toBe(0);
    expect(availableInSlot(state, storage, 1)).toBe(0);
    expect([...pendingPackSlots(state)]).toEqual([0, 1]);
  });

  it('partly fetched stacks leave the rest available', () => {
    const { state, storage } = setup();
    addItems(storage, 'wheatSeeds', 70); // slots: 50 + 20
    storage.slots[0]!.qty = 70 - 0; // oversize on purpose: one slot of 70
    storage.slots[1] = null;
    enqueue(state, { type: 'orderFetch', fromSlot: 0 });
    step(state);
    expect(state.jobs[0]!.details).toMatchObject({ qty: 50 });
    expect(availableInSlot(state, storage, 0)).toBe(20);
  });

  it('queued stores count against storage room', () => {
    const { state, storage, pack } = setup();
    for (let i = 0; i < 29; i++) storage.slots[i] = { item: 'eggs', qty: 12 };
    pack.slots[0] = { item: 'fertilizer', qty: 5 };
    pack.slots[1] = { item: 'tomatoSeeds', qty: 5 };
    enqueue(state, { type: 'orderStore', packSlot: 0 });
    enqueue(state, { type: 'orderStore', packSlot: 1 });
    step(state);
    expect(state.jobs).toHaveLength(1); // only one free slot left
  });
});

describe('order refusals', () => {
  it('refuses goods that are not usable', () => {
    const { state, storage } = setup();
    addItems(storage, 'eggs', 6);
    enqueue(state, { type: 'orderFetch', fromSlot: 0 });
    step(state);
    expect(state.jobs).toHaveLength(0);
  });

  it('refuses a fetch when the pack is full or pending, and empty slots', () => {
    const { state, storage, pack } = setup();
    addItems(storage, 'fertilizer', 5);
    enqueue(state, { type: 'orderFetch', fromSlot: 5 });
    step(state);
    expect(state.jobs).toHaveLength(0);
    for (let i = 0; i < 10; i++) pack.slots[i] = { item: 'fertilizer', qty: 1 };
    enqueue(state, { type: 'orderFetch', fromSlot: 0 });
    step(state);
    expect(state.jobs).toHaveLength(0);
  });

  it('refuses a store when storage is full, or the slot is empty or pending', () => {
    const { state, storage, pack } = setup();
    pack.slots[0] = { item: 'fertilizer', qty: 5 };
    enqueue(state, { type: 'orderStore', packSlot: 3 });
    step(state);
    expect(state.jobs).toHaveLength(0);
    enqueue(state, { type: 'orderStore', packSlot: 0 });
    enqueue(state, { type: 'orderStore', packSlot: 0 });
    step(state);
    expect(state.jobs).toHaveLength(1);
    state.jobs = [];
    for (let i = 0; i < 30; i++) storage.slots[i] = { item: 'eggs', qty: 12 };
    enqueue(state, { type: 'orderStore', packSlot: 0 });
    step(state);
    expect(state.jobs).toHaveLength(0);
  });

  it('cancel releases reservations, and orders apply while paused', () => {
    const { state, storage } = setup();
    state.clock.paused = true;
    addItems(storage, 'wheatSeeds', 20);
    enqueue(state, { type: 'orderFetch', fromSlot: 0 });
    step(state);
    expect(state.jobs).toHaveLength(1);
    expect(pendingPackSlots(state).has(0)).toBe(true);
    enqueue(state, { type: 'cancelJob', jobId: state.jobs[0]!.id });
    step(state);
    expect(state.jobs).toHaveLength(0);
    expect(availableInSlot(state, storage, 0)).toBe(20);
    expect(pendingPackSlots(state).size).toBe(0);
  });
});

describe('transfer handlers', () => {
  it('work at the door for 5 minutes', () => {
    const { state, house, storage } = setup();
    addItems(storage, 'wheatSeeds', 20);
    enqueue(state, { type: 'orderFetch', fromSlot: 0 });
    step(state);
    const job = state.jobs[0]!;
    expect(JOB_HANDLERS.fetch.workSpots(state, job)).toEqual([doorTile(house)]);
    expect(JOB_HANDLERS.fetch.workRequired(state, job)).toBe(5);
  });

  it('fetch and store move the right amounts, ending back in storage', () => {
    const { state, storage, pack, farmer } = setup();
    addItems(storage, 'wheatSeeds', 20);
    addItems(storage, 'fertilizer', 5);
    enqueue(state, { type: 'orderFetch', fromSlot: 0 });
    stepUntil(state, () => farmer.activity === 'working'); // already at the door
    stepUntil(state, () => state.jobs.length === 0);
    expect(storage.slots[0]).toBeNull();
    expect(pack.slots[0]).toEqual({ item: 'wheatSeeds', qty: 20 });
    expect(storage.slots[1]).toEqual({ item: 'fertilizer', qty: 5 });

    enqueue(state, { type: 'orderStore', packSlot: 0 });
    step(state);
    expect(state.jobs).toHaveLength(1);
    stepUntil(state, () => state.jobs.length === 0);
    expect(pack.slots[0]).toBeNull();
    expect(storage.slots[0]).toEqual({ item: 'wheatSeeds', qty: 20 });
  });

  it('a transfer whose source is gone moves nothing and leaves the queue', () => {
    const { state, storage, pack } = setup();
    addItems(storage, 'wheatSeeds', 20);
    enqueue(state, { type: 'orderFetch', fromSlot: 0 });
    step(state);
    storage.slots[0] = null; // stock vanishes
    step(state);
    expect(state.jobs).toHaveLength(0);
    expect(pack.slots.every((s) => s === null)).toBe(true);
    // Calling complete directly on a stale job also does nothing.
    const job = { id: 99, type: 'fetch' as const, target: findStorage(state)!.id, status: 'queued' as const, workDone: 0, createdTick: 0, details: { item: 'wheatSeeds' as const, qty: 20, fromSlot: 0, toSlot: 0 } };
    JOB_HANDLERS.fetch.complete(state, job);
    expect(pack.slots[0]).toBeNull();
  });
});

describe('interleaved orders', () => {
  it('a store ordered while a second fetch is in progress loses nothing', () => {
    const { state, storage, pack } = setup();
    addItems(storage, 'wheatSeeds', 70);
    enqueue(state, { type: 'orderFetch', fromSlot: 0 });
    enqueue(state, { type: 'orderFetch', fromSlot: 1 });
    stepUntil(state, () => state.jobs.length === 1);
    enqueue(state, { type: 'orderStore', packSlot: 0 });
    stepUntil(state, () => state.jobs.length === 0);
    const total = [...storage.slots, ...pack.slots].reduce((n, s) => n + (s?.qty ?? 0), 0);
    expect(total).toBe(70);
    expect(pack.slots[1]).toEqual({ item: 'wheatSeeds', qty: 20 });
  });
});

describe('debug commands', () => {
  it('debugGive ignores quantities that are not positive whole numbers', () => {
    const { state, storage } = setup();
    for (const qty of [-5, 0, 2.5, NaN]) {
      enqueue(state, { type: 'debugGive', item: 'wheatSeeds', qty });
    }
    step(state);
    expect(storage.slots.every((s) => s === null)).toBe(true);
    enqueue(state, { type: 'debugGive', item: 'wheatSeeds', qty: 70 });
    step(state);
    expect(storage.slots[0]).toEqual({ item: 'wheatSeeds', qty: 50 });
    expect(storage.slots[1]).toEqual({ item: 'wheatSeeds', qty: 20 });
  });

  it('debugClearStorage empties every slot, also while paused', () => {
    const { state, storage } = setup();
    state.clock.paused = true;
    addItems(storage, 'wheatSeeds', 70);
    addItems(storage, 'eggs', 20);
    addItems(storage, 'fertilizer', 5);
    enqueue(state, { type: 'debugClearStorage' });
    step(state);
    expect(storage.slots).toHaveLength(30);
    expect(storage.slots.every((s) => s === null)).toBe(true);
  });

  it('debugClearStorage drops a queued fetch and leaves the pack alone', () => {
    const { state, storage, pack } = setup();
    addItems(storage, 'wheatSeeds', 20);
    pack.slots[4] = { item: 'fertilizer', qty: 3 };
    enqueue(state, { type: 'orderFetch', fromSlot: 0 });
    step(state);
    expect(state.jobs).toHaveLength(1);
    enqueue(state, { type: 'debugClearStorage' });
    step(state);
    expect(state.jobs).toHaveLength(0);
    expect(pack.slots[4]).toEqual({ item: 'fertilizer', qty: 3 });
    expect(pack.slots.filter((s) => s !== null)).toHaveLength(1);
  });

  it('ignores debug commands in production builds', () => {
    vi.stubEnv('DEV', false);
    try {
      const { state, storage } = setup();
      addItems(storage, 'eggs', 12);
      const before = JSON.stringify(storage);
      enqueue(state, { type: 'debugGive', item: 'wheatSeeds', qty: 10 });
      step(state);
      expect(JSON.stringify(storage)).toBe(before);
      enqueue(state, { type: 'debugClearStorage' });
      step(state);
      expect(JSON.stringify(storage)).toBe(before);
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
