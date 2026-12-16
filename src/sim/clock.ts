export type Speed = 1 | 2 | 4;

export const MINUTES_PER_DAY = 24 * 60;
export const DAY_START_MINUTE = 6 * 60; // 06:00
export const NIGHT_START_MINUTE = 22 * 60; // 22:00

export interface ClockState {
  /** Day number, starting at 1. A day runs from 06:00 to the next 06:00. */
  day: number;
  /** Minute of the day, 0..1439 (0 = 00:00). */
  minute: number;
  /** Selected speed; kept while paused so unpausing resumes at it. */
  speed: Speed;
  paused: boolean;
}

export function createClock(): ClockState {
  return { day: 1, minute: DAY_START_MINUTE, speed: 1, paused: true };
}

export function isNight(minute: number): boolean {
  return minute >= NIGHT_START_MINUTE || minute < DAY_START_MINUTE;
}

/**
 * Advances the clock by one in-game minute.
 * Returns the new day number if this step started a new day (at 06:00), otherwise null.
 */
export function advanceMinute(clock: ClockState): number | null {
  clock.minute = (clock.minute + 1) % MINUTES_PER_DAY;
  if (clock.minute === DAY_START_MINUTE) {
    clock.day += 1;
    return clock.day;
  }
  return null;
}

/** "Day N, HH:MM" */
export function formatClock(clock: Pick<ClockState, 'day' | 'minute'>): string {
  const h = Math.floor(clock.minute / 60);
  const m = clock.minute % 60;
  return `Day ${clock.day}, ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
