/** Balance knobs, kept in one place for the milestone 7 balance pass. */

/** The farmer's shift starts at 06:00 game time. */
export const WORK_START_MINUTE = 6 * 60;
/** The farmer's shift ends at 20:00 game time. */
export const WORK_END_MINUTE = 20 * 60;

/** Game minutes of work to dig one bed tile. */
export const DIG_MINUTES_PER_TILE = 20;

/** Game minutes of work to plant one seed. */
export const PLANT_MINUTES = 10;

/** Game minutes of work to water, harvest and clear one plant. */
export const WATER_MINUTES = 5;
export const HARVEST_MINUTES = 10;
export const CLEAR_MINUTES = 8;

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
  wheat: 50,
  tomatoes: 50,
} as const;

/** Slots per inventory, by owner. */
export const FARMHOUSE_SLOTS = 30;
export const PACK_SLOTS = 10;

/** Game minutes the farmer spends loading or unloading at the farmhouse door. */
export const TRANSFER_MINUTES = 5;

/** Game minutes in one day. Plant timings below are written in days. */
export const DAY_MINUTES = 1440;

/** Plant balance, per species, in days. Starting points for the milestone 7 balance pass. */
export const PLANT_TUNING = {
  wheat: { growDays: 6, waterEveryDays: 2, graceDays: 1, harvests: 1, regrowDays: null },
  tomato: { growDays: 3, waterEveryDays: 1, graceDays: 0.5, harvests: 3, regrowDays: 1.5 },
} as const;

/** A plant starts showing a water need once this share of its watering interval has passed. */
export const NEED_SHOWN_AT = 0.75;
/** A plant is wilting once this share of its grace period has passed overdue. */
export const WILT_AT = 0.5;
