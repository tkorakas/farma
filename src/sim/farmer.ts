import { createInventory, type Inventory } from './inventory';
import { findJob, JOB_HANDLERS, removeJob, type Job } from './jobs';
import { isWalkable, type TilePos } from './map';
import { findPath } from './pathfinding';
import type { GameState } from './state';
import type { SimEvent } from './step';
import { IDLE_RESCAN_STEPS, PACK_SLOTS, WORK_END_MINUTE, WORK_START_MINUTE } from './tuning';

export type FarmerActivity = 'idle' | 'walking' | 'working' | 'goingHome' | 'home';

/** Plain data, so it serializes with the rest of GameState. */
export interface Farmer {
  x: number;
  y: number;
  /** Position before the last step, for render interpolation. */
  prevX: number;
  prevY: number;
  /** Tiles still to step onto, in order. */
  path: TilePos[];
  jobId: number | null;
  activity: FarmerActivity;
  /** The farmhouse door tile: where the farmer goes home and comes out. */
  home: TilePos;
  /** What the farmer carries: usable items only. */
  pack: Inventory;
  /** Idle re-scan throttle: `state.revision` at the last failed scan, and the tick to scan again anyway. */
  scannedRevision: number;
  nextScanTick: number;
}

export function createFarmer(home: TilePos): Farmer {
  return {
    x: home.x,
    y: home.y,
    prevX: home.x,
    prevY: home.y,
    path: [],
    jobId: null,
    activity: 'idle',
    home: { ...home },
    pack: createInventory(PACK_SLOTS),
    scannedRevision: -1,
    nextScanTick: 0,
  };
}

export function isWorkHours(minute: number): boolean {
  return minute >= WORK_START_MINUTE && minute < WORK_END_MINUTE;
}

/** Runs once per step, after commands are applied and the clock has advanced. */
export function updateFarmers(state: GameState): SimEvent[] {
  const events: SimEvent[] = [];
  // Drop jobs whose target is gone or no longer needs the work (e.g. demolished, later).
  for (const job of [...state.jobs]) {
    if (!JOB_HANDLERS[job.type].isValid(state, job)) removeJob(state, job.id);
  }
  for (const farmer of state.farmers) updateFarmer(state, farmer, events);
  return events;
}

function updateFarmer(state: GameState, f: Farmer, events: SimEvent[]): void {
  f.prevX = f.x;
  f.prevY = f.y;

  if (!isWorkHours(state.clock.minute)) {
    if (f.activity === 'home') return;
    if (f.activity !== 'goingHome') {
      // Shift over: stop, keep the job and its progress, head for the door.
      f.activity = 'goingHome';
      f.path = findPath(state.map, f, [f.home]) ?? [];
    }
    if (f.path.length) walk(state, f, [f.home]);
    if (!f.path.length) {
      f.x = f.prevX = f.home.x;
      f.y = f.prevY = f.home.y;
      f.activity = 'home';
    }
    return;
  }

  if (f.activity === 'home' || f.activity === 'goingHome') {
    // Shift start: come out of the door and resume the kept job, if any.
    f.activity = 'idle';
    f.path = [];
    f.scannedRevision = -1;
    const kept = f.jobId === null ? null : findJob(state, f.jobId);
    f.jobId = null;
    if (kept) {
      const path = findPath(state.map, f, workSpots(state, kept));
      if (path) assign(f, kept, path);
      else kept.status = 'queued';
    }
  }

  if (f.activity === 'idle') tryAssign(state, f);

  if (f.activity === 'walking') {
    const job = f.jobId === null ? null : findJob(state, f.jobId);
    if (!job) return release(f);
    if (!walk(state, f, workSpots(state, job))) {
      job.status = 'queued';
      return release(f);
    }
    if (!f.path.length) f.activity = 'working';
    return; // walking is not work
  }

  if (f.activity === 'working') {
    const job = f.jobId === null ? null : findJob(state, f.jobId);
    if (!job) return release(f);
    const handler = JOB_HANDLERS[job.type];
    job.workDone += 1;
    if (job.workDone >= handler.workRequired(state, job)) {
      handler.complete(state, job);
      removeJob(state, job.id);
      events.push({ type: 'structuresChanged' });
    }
  }
}

function workSpots(state: GameState, job: Job): TilePos[] {
  return JOB_HANDLERS[job.type].workSpots(state, job);
}

/** Takes the oldest queued job with a reachable work spot. Throttled while nothing is reachable. */
function tryAssign(state: GameState, f: Farmer): void {
  if (f.scannedRevision === state.revision && state.tick < f.nextScanTick) return;
  for (const job of state.jobs) {
    if (job.status !== 'queued') continue;
    const path = findPath(state.map, f, workSpots(state, job));
    if (path) {
      assign(f, job, path);
      return;
    }
  }
  f.scannedRevision = state.revision;
  f.nextScanTick = state.tick + IDLE_RESCAN_STEPS;
}

function assign(f: Farmer, job: Job, path: TilePos[]): void {
  job.status = 'inProgress';
  f.jobId = job.id;
  f.path = path;
  f.activity = path.length ? 'walking' : 'working';
}

function release(f: Farmer): void {
  f.jobId = null;
  f.path = [];
  f.activity = 'idle';
}

/**
 * Moves one tile along the path. If the next tile has become blocked, re-paths to `goals` first.
 * Returns false if the goals can no longer be reached.
 */
function walk(state: GameState, f: Farmer, goals: TilePos[]): boolean {
  let next = f.path[0];
  if (next && !isWalkable(state.map, next.x, next.y)) {
    const path = findPath(state.map, f, goals);
    if (!path) return false;
    f.path = path;
    next = f.path[0];
  }
  if (!next) return true;
  f.path.shift();
  f.x = next.x;
  f.y = next.y;
  return true;
}
