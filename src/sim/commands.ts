import type { ItemType } from './items';
import type { Speed } from './clock';

/** Every way the player can change the game goes through one of these. */
export type Command =
  | { type: 'setSpeed'; speed: Speed } // also unpauses
  | { type: 'togglePause' }
  | { type: 'placeBed'; x: number; y: number; w: number; h: number }
  /** Turns a bed back into grass at once, cancelling every job aimed at it. */
  | { type: 'removeBed'; bedId: number }
  | { type: 'orderDig'; bedId: number }
  | { type: 'orderFetch'; fromSlot: number }
  | { type: 'orderStore'; packSlot: number }
  | { type: 'orderPlant'; bedId: number; tile: number; packSlot: number }
  | { type: 'orderWater'; bedId: number; tile: number }
  | { type: 'orderHarvest'; bedId: number; tile: number }
  | { type: 'orderClear'; bedId: number; tile: number }
  | { type: 'cancelJob'; jobId: number }
  /** Dev builds only: puts items into the farmhouse. Ignored in production. */
  | { type: 'debugGive'; item: ItemType; qty: number }
  /** Dev builds only: empties every farmhouse slot. Ignored in production. */
  | { type: 'debugClearStorage' }
  /** Dev builds only: every living plant counts as just watered. Ignored in production. */
  | { type: 'debugWaterAll' }
  /** Dev builds only: every living plant grows one game day. Ignored in production. */
  | { type: 'debugGrowDay' };
