import { isJobReachable, JOB_HANDLERS, jobProgress, type Job } from '../sim/jobs';
import { STRUCTURE_NAMES } from '../sim/map';
import type { GameState } from '../sim/state';

export interface JobRow {
  id: number;
  type: string;
  target: string;
  status: string;
  /** 0..100 */
  percent: number;
}

export function jobStatus(state: GameState, job: Job): string {
  if (job.status === 'inProgress') return 'In progress';
  return isJobReachable(state, job) ? 'Queued' : 'Waiting: unreachable';
}

export function jobRow(state: GameState, job: Job): JobRow {
  const s = state.map.structures[job.target];
  return {
    id: job.id,
    type: JOB_HANDLERS[job.type].name,
    target: s ? `${STRUCTURE_NAMES[s.kind]} ${s.w}×${s.h} at (${s.x}, ${s.y})` : 'Gone',
    status: jobStatus(state, job),
    percent: Math.floor(jobProgress(state, job) * 100),
  };
}
