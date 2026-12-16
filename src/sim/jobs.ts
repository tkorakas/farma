import { footprintTiles } from './beds';
import type { TilePos } from './map';
import { findPath } from './pathfinding';
import type { GameState } from './state';
import { DIG_MINUTES_PER_TILE } from './tuning';

export type JobType = 'dig';
/** Done and cancelled jobs are removed from the queue, so only these two are stored. */
export type JobStatus = 'queued' | 'inProgress';

export interface Job {
  id: number;
  type: JobType;
  /** Structure id the job acts on. */
  target: number;
  status: JobStatus;
  /** Game minutes of work done so far. */
  workDone: number;
  createdTick: number;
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
};

/** Adds a job to the end of the queue. */
export function createJob(state: GameState, type: JobType, target: number): Job {
  const job: Job = { id: state.nextJobId++, type, target, status: 'queued', workDone: 0, createdTick: state.tick };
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
