import { ITEMS, type ItemType } from './items';

export interface Stack {
  item: ItemType;
  qty: number;
}

/** A fixed number of slots, each empty (null) or holding one stack. Plain data. */
export interface Inventory {
  slots: (Stack | null)[];
}

export function createInventory(capacity: number): Inventory {
  return { slots: Array.from({ length: capacity }, () => null) };
}

export function usedSlots(inv: Inventory): number {
  return inv.slots.filter((s) => s !== null).length;
}

export function freeSlots(inv: Inventory): number {
  return inv.slots.length - usedSlots(inv);
}

/** How many units of an item the inventory could take: room in its partial stacks plus empty slots. */
export function roomFor(inv: Inventory, item: ItemType): number {
  const limit = ITEMS[item].stackLimit;
  let room = 0;
  for (const s of inv.slots) {
    if (s === null) room += limit;
    else if (s.item === item) room += limit - s.qty;
  }
  return room;
}

export function canAdd(inv: Inventory, item: ItemType, qty: number): boolean {
  return qty > 0 && roomFor(inv, item) >= qty;
}

/** Adds items, topping up existing stacks first, then empty slots. All or nothing. */
export function addItems(inv: Inventory, item: ItemType, qty: number): boolean {
  if (!canAdd(inv, item, qty)) return false;
  const limit = ITEMS[item].stackLimit;
  let left = qty;
  for (const s of inv.slots) {
    if (left === 0) break;
    if (s && s.item === item && s.qty < limit) {
      const n = Math.min(left, limit - s.qty);
      s.qty += n;
      left -= n;
    }
  }
  for (let i = 0; i < inv.slots.length && left > 0; i++) {
    if (inv.slots[i] === null) {
      const n = Math.min(left, limit);
      inv.slots[i] = { item, qty: n };
      left -= n;
    }
  }
  return true;
}

/** Removes `qty` from a slot (default: the whole stack). An emptied slot becomes null. All or nothing. */
export function removeFromSlot(inv: Inventory, slot: number, qty?: number): boolean {
  const s = inv.slots[slot];
  if (!s) return false;
  const n = qty ?? s.qty;
  if (n <= 0 || n > s.qty) return false;
  s.qty -= n;
  if (s.qty === 0) inv.slots[slot] = null;
  return true;
}
