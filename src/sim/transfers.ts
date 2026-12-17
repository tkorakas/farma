import { addItems, canAdd, createInventory, removeFromSlot, type Inventory } from './inventory';
import { ITEMS } from './items';
import { createJob, type FetchDetails, type Job, type StoreDetails } from './jobs';
import type { Structure } from './map';
import { reservedInPackSlot } from './planting';
import type { GameState } from './state';

/** The structure that stores goods. The farmhouse is the only one for now. */
export function findStorage(state: GameState): Structure | null {
  return Object.values(state.map.structures).find((s) => s.inventory) ?? null;
}

export function fetchJobs(state: GameState): { job: Job; d: FetchDetails }[] {
  return state.jobs.filter((j) => j.type === 'fetch').map((job) => ({ job, d: job.details as FetchDetails }));
}

export function storeJobs(state: GameState): { job: Job; d: StoreDetails }[] {
  return state.jobs.filter((j) => j.type === 'store').map((job) => ({ job, d: job.details as StoreDetails }));
}

// Reservations are derived from the queue, so they vanish with the job that made them.

/** Quantity in a storage slot reserved by queued fetches. */
export function reservedInSlot(state: GameState, slot: number): number {
  return fetchJobs(state)
    .filter(({ d }) => d.fromSlot === slot)
    .reduce((sum, { d }) => sum + d.qty, 0);
}

/** Quantity in a storage slot that no queued fetch has claimed. */
export function availableInSlot(state: GameState, storage: Inventory, slot: number): number {
  const s = storage.slots[slot];
  return s ? Math.max(0, s.qty - reservedInSlot(state, slot)) : 0;
}

/** Pack slots with a queued fetch into them or a queued store out of them. */
export function pendingPackSlots(state: GameState): Set<number> {
  const pending = new Set<number>();
  for (const { d } of fetchJobs(state)) pending.add(d.toSlot);
  for (const { d } of storeJobs(state)) pending.add(d.fromSlot);
  return pending;
}

/** Storage as it would be once every queued store has landed (queued fetches are not counted: conservative). */
function storageAfterQueuedStores(state: GameState, storage: Inventory): Inventory {
  const copy: Inventory = JSON.parse(JSON.stringify(storage));
  const pack = state.farmers[0]?.pack ?? createInventory(0);
  for (const { d } of storeJobs(state)) {
    const stack = pack.slots[d.fromSlot];
    if (stack) addItems(copy, stack.item, stack.qty);
  }
  return copy;
}

export function orderFetch(state: GameState, fromSlot: number): Job | null {
  const house = findStorage(state);
  const farmer = state.farmers[0];
  const stack = house?.inventory?.slots[fromSlot];
  if (!house?.inventory || !farmer || !stack || !ITEMS[stack.item].usable) return null;
  const qty = Math.min(availableInSlot(state, house.inventory, fromSlot), ITEMS[stack.item].stackLimit);
  if (qty <= 0) return null;
  const pending = pendingPackSlots(state);
  const toSlot = farmer.pack.slots.findIndex((s, i) => s === null && !pending.has(i));
  if (toSlot < 0) return null;
  return createJob(state, 'fetch', house.id, { item: stack.item, qty, fromSlot, toSlot });
}

export function orderStore(state: GameState, packSlot: number): Job | null {
  const house = findStorage(state);
  const farmer = state.farmers[0];
  const stack = farmer?.pack.slots[packSlot];
  if (!house?.inventory || !farmer || !stack || pendingPackSlots(state).has(packSlot)) return null;
  if (reservedInPackSlot(state, packSlot) > 0) return null;
  if (!canAdd(storageAfterQueuedStores(state, house.inventory), stack.item, stack.qty)) return null;
  return createJob(state, 'store', house.id, { fromSlot: packSlot });
}

/** Source still holds the items and the destination slot is free. */
export function fetchIsValid(state: GameState, job: Job): boolean {
  const house = state.map.structures[job.target];
  const farmer = state.farmers[0];
  const d = job.details as FetchDetails | undefined;
  if (!house?.inventory || !farmer || !d) return false;
  const src = house.inventory.slots[d.fromSlot];
  return !!src && src.item === d.item && src.qty >= d.qty && farmer.pack.slots[d.toSlot] === null;
}

export function fetchComplete(state: GameState, job: Job): void {
  if (!fetchIsValid(state, job)) return;
  const house = state.map.structures[job.target]!;
  const d = job.details as FetchDetails;
  removeFromSlot(house.inventory!, d.fromSlot, d.qty);
  state.farmers[0]!.pack.slots[d.toSlot] = { item: d.item, qty: d.qty };
}

export function storeIsValid(state: GameState, job: Job): boolean {
  const house = state.map.structures[job.target];
  const d = job.details as StoreDetails | undefined;
  return !!house?.inventory && !!d && !!state.farmers[0]?.pack.slots[d.fromSlot];
}

export function storeComplete(state: GameState, job: Job): void {
  if (!storeIsValid(state, job)) return;
  const pack = state.farmers[0]!.pack;
  const d = job.details as StoreDetails;
  const stack = pack.slots[d.fromSlot]!;
  if (addItems(state.map.structures[job.target]!.inventory!, stack.item, stack.qty)) removeFromSlot(pack, d.fromSlot);
}
