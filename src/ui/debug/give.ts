import { canAdd, type Inventory } from '../../sim/inventory';
import type { ItemType } from '../../sim/items';

export interface GiveCheck {
  /** The parsed quantity (NaN when the text is empty or not a number). */
  qty: number;
  /** The quantity is a positive whole number. */
  valid: boolean;
  /** The whole amount would fit in the inventory (false whenever it is not valid). */
  fits: boolean;
}

/** Turns what the player typed into a quantity and says whether giving it would work. */
export function checkGive(inv: Inventory, item: ItemType, qtyText: string): GiveCheck {
  const qty = qtyText.trim() === '' ? NaN : Number(qtyText);
  const valid = Number.isInteger(qty) && qty > 0;
  return { qty, valid, fits: valid && canAdd(inv, item, qty) };
}
