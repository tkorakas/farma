/** Balance knobs, kept in one place for the milestone 7 balance pass. */

/** The farmer's shift starts at 06:00 game time. */
export const WORK_START_MINUTE = 6 * 60;
/** The farmer's shift ends at 20:00 game time. */
export const WORK_END_MINUTE = 20 * 60;

/** Game minutes of work to dig one bed tile. */
export const DIG_MINUTES_PER_TILE = 20;

/** Game minutes of work to plant one seed. */
export const PLANT_MINUTES = 10;

/** Largest bed side length, in tiles. */
export const BED_MAX_SIZE = 6;

/** An idle farmer with nothing reachable re-scans the queue at least this often (in steps). */
export const IDLE_RESCAN_STEPS = 10;

/** Stack limit per item type (units per inventory slot). */
export const STACK_LIMITS = {
  wheatSeeds: 50,
  tomatoSeeds: 50,
  fertilizer: 20,
  eggs: 12,
} as const;

/** Slots per inventory, by owner. */
export const FARMHOUSE_SLOTS = 30;
export const PACK_SLOTS = 10;

/** Game minutes the farmer spends loading or unloading at the farmhouse door. */
export const TRANSFER_MINUTES = 5;
