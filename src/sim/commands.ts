import type { ItemType } from './items';
import type { Speed } from './clock';

/** Every way the player can change the game goes through one of these. */
export type Command =
  | { type: 'setSpeed'; speed: Speed } // also unpauses
  | { type: 'togglePause' }
  | { type: 'placeBed'; x: number; y: number; w: number; h: number }
  | { type: 'orderDig'; bedId: number }
  | { type: 'orderFetch'; fromSlot: number }
  | { type: 'orderStore'; packSlot: number }
  | { type: 'orderPlant'; bedId: number; tile: number; packSlot: number }
  | { type: 'cancelJob'; jobId: number }
  /** Dev builds only: puts items into the farmhouse. Ignored in production. */
  | { type: 'debugGive'; item: ItemType; qty: number }
  /** Dev builds only: empties every farmhouse slot. Ignored in production. */
  | { type: 'debugClearStorage' };
