/** Balance knobs, kept in one place for the milestone 7 balance pass. */

/** The farmer's shift starts at 06:00 game time. */
export const WORK_START_MINUTE = 6 * 60;
/** The farmer's shift ends at 20:00 game time. */
export const WORK_END_MINUTE = 20 * 60;

/** Game minutes of work to dig one bed tile. */
export const DIG_MINUTES_PER_TILE = 20;

/** Largest bed side length, in tiles. */
export const BED_MAX_SIZE = 6;

/** An idle farmer with nothing reachable re-scans the queue at least this often (in steps). */
export const IDLE_RESCAN_STEPS = 10;
