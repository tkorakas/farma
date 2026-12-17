import type { Inventory } from '../sim/inventory';

/** Clicking a filled slot selects it, clicking the active one clears it, empty slots are ignored. */
export function toggleActiveSlot(active: number | null, clicked: number, pack: Inventory): number | null {
  if (!pack.slots[clicked]) return active;
  return active === clicked ? null : clicked;
}

/** The slot to show as active: none if the chosen slot is empty. */
export function shownActiveSlot(active: number | null, pack: Inventory): number | null {
  return active !== null && pack.slots[active] ? active : null;
}
