import { footprintTiles } from './beds';
import type { ItemType } from './items';
import { doorTile } from './layout';
import type { TilePos } from './map';
import { findPath } from './pathfinding';
import type { GameState } from './state';
import { plantComplete, plantIsValid, plantWorkSpots } from './planting';
import { careComplete, careIsValid, careWorkSpots } from './care';
import { fetchComplete, fetchIsValid, storeComplete, storeIsValid } from './transfers';
import { CLEAR_MINUTES, DIG_MINUTES_PER_TILE, HARVEST_MINUTES, PLANT_MINUTES, TRANSFER_MINUTES, WATER_MINUTES } from './tuning';

export type JobType = 'dig' | 'fetch' | 'store' | 'plant' | 'water' | 'harvest' | 'clear';

/** Job types that act on one tile of a bed (`details.tile`) rather than a whole structure. */
export const TILE_JOB_TYPES: readonly JobType[] = ['plant', 'water', 'harvest', 'clear'];

/** Farmhouse slot to pack slot. */
export interface FetchDetails {
  item: ItemType;
  qty: number;
  fromSlot: number;
  toSlot: number;
}
/** Pack slot to farmhouse storage (the whole stack). */
export interface StoreDetails {
  fromSlot: number;
}
/** Plants one seed from a pack slot on one tile of the target bed (`tile` indexes the bed's `crops`). */
export interface PlantDetails {
  tile: number;
  item: ItemType;
  packSlot: number;
}
/** Waters, harvests or clears one tile of the target bed. */
export interface CareDetails {
  tile: number;
}
export type JobDetails = FetchDetails | StoreDetails | PlantDetails | CareDetails;
/** Done and cancelled jobs are removed from the queue, so only these two are stored. */
export type JobStatus = 'queued' | 'inProgress';

export interface Job {
  id: number;
  type: JobType;
  /** Structure id the job acts on (for plant jobs, the bed; the tile is in `details`). */
  target: number;
  status: JobStatus;
  /** Game minutes of work done so far. */
  workDone: number;
  createdTick: number;
  /** What a job needs beyond its target (fetch, store and plant). Dig jobs have none. */
  details?: JobDetails;
}

/** Per-type behaviour. A new job type is one new entry in JOB_HANDLERS. */
export interface JobHandler {
  name: string;
  workRequired(state: GameState, job: Job): number;
  /** Tiles the farmer may stand on to work the job. */
  workSpots(state: GameState, job: Job): TilePos[];
  isValid(state: GameState, job: Job): boolean;
  /** Applies the job's effect. Called once, when work reaches workRequired. */
  complete(state: GameState, job: Job): void;
}

function targetBed(state: GameState, job: Job) {
  const s = state.map.structures[job.target];
  return s && s.kind === 'bed' ? s : null;
}

function transferSpots(state: GameState, job: Job): TilePos[] {
  const house = state.map.structures[job.target];
  return house ? [doorTile(house)] : [];
}

export const JOB_HANDLERS: Record<JobType, JobHandler> = {
  dig: {
    name: 'Dig',
    workRequired: (state, job) => {
      const bed = targetBed(state, job);
      return bed ? DIG_MINUTES_PER_TILE * bed.w * bed.h : 0;
    },
    workSpots: (state, job) => {
      const bed = targetBed(state, job);
      return bed ? footprintTiles(bed) : [];
    },
    isValid: (state, job) => targetBed(state, job)?.bed === 'untilled',
    complete: (state, job) => {
      const bed = targetBed(state, job);
      if (bed) bed.bed = 'dug';
    },
  },
  fetch: {
    name: 'Fetch',
    workRequired: () => TRANSFER_MINUTES,
    workSpots: transferSpots,
    isValid: fetchIsValid,
    complete: fetchComplete,
  },
  store: {
    name: 'Store',
    workRequired: () => TRANSFER_MINUTES,
    workSpots: transferSpots,
    isValid: storeIsValid,
    complete: storeComplete,
  },
  plant: {
    name: 'Plant',
    workRequired: () => PLANT_MINUTES,
    workSpots: plantWorkSpots,
    isValid: plantIsValid,
    complete: plantComplete,
  },
  water: {
    name: 'Water',
    workRequired: () => WATER_MINUTES,
    workSpots: careWorkSpots,
    isValid: (state, job) => careIsValid(state, job, 'water'),
    complete: (state, job) => careComplete(state, job, 'water'),
  },
  harvest: {
    name: 'Harvest',
    workRequired: () => HARVEST_MINUTES,
    workSpots: careWorkSpots,
    isValid: (state, job) => careIsValid(state, job, 'harvest'),
    complete: (state, job) => careComplete(state, job, 'harvest'),
  },
  clear: {
    name: 'Clear',
    workRequired: () => CLEAR_MINUTES,
    workSpots: careWorkSpots,
    isValid: (state, job) => careIsValid(state, job, 'clear'),
    complete: (state, job) => careComplete(state, job, 'clear'),
  },
};

/** Adds a job to the end of the queue. */
export function createJob(state: GameState, type: JobType, target: number, details?: JobDetails): Job {
  const job: Job = { id: state.nextJobId++, type, target, status: 'queued', workDone: 0, createdTick: state.tick };
  if (details) job.details = details;
  state.jobs.push(job);
  state.revision++;
  return job;
}

export function findJob(state: GameState, id: number): Job | null {
  return state.jobs.find((j) => j.id === id) ?? null;
}

export function jobForTarget(state: GameState, type: JobType, target: number): Job | null {
  return state.jobs.find((j) => j.type === type && j.target === target) ?? null;
}

/** 0..1 */
export function jobProgress(state: GameState, job: Job): number {
  const required = JOB_HANDLERS[job.type].workRequired(state, job);
  return required > 0 ? Math.min(1, job.workDone / required) : 0;
}

/** Whether the farmer could walk to a work spot of this job from where they are now. */
export function isJobReachable(state: GameState, job: Job): boolean {
  const farmer = state.farmers[0];
  if (!farmer) return false;
  return findPath(state.map, farmer, JOB_HANDLERS[job.type].workSpots(state, job)) !== null;
}

/** Removes a job from the queue (done or cancelled) and frees any farmer assigned to it. */
export function removeJob(state: GameState, id: number): void {
  const i = state.jobs.findIndex((j) => j.id === id);
  if (i < 0) return;
  state.jobs.splice(i, 1);
  state.revision++;
  for (const f of state.farmers) {
    if (f.jobId !== id) continue;
    f.jobId = null;
    // Off shift the farmer keeps heading home; on shift they become free.
    if (f.activity === 'walking' || f.activity === 'working') {
      f.activity = 'idle';
      f.path = [];
    }
  }
}
