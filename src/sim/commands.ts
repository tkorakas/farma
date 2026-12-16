import type { Speed } from './clock';

/** Every way the player can change the game goes through one of these. */
export type Command =
  | { type: 'setSpeed'; speed: Speed } // also unpauses
  | { type: 'togglePause' }
  | { type: 'placeBed'; x: number; y: number; w: number; h: number }
  | { type: 'orderDig'; bedId: number }
  | { type: 'cancelJob'; jobId: number };
