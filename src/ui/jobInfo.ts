import { isJobReachable, JOB_HANDLERS, jobProgress, type Job } from '../sim/jobs';
import type { FetchDetails } from '../sim/jobs';
import { ITEMS } from '../sim/items';
import { STRUCTURE_NAMES } from '../sim/map';
import type { GameState } from '../sim/state';

export interface JobRow {
  id: number;
  type: string;
  target: string;
  /** Item and quantity for jobs that move goods, else empty. */
  detail: string;
  status: string;
  /** 0..100 */
  percent: number;
}

export function jobStatus(state: GameState, job: Job): string {
  if (job.status === 'inProgress') return 'In progress';
  return isJobReachable(state, job) ? 'Queued' : 'Waiting: unreachable';
}

/** "20 × Wheat seeds" for fetch and store jobs. */
export function jobDetail(state: GameState, job: Job): string {
  if (job.type === 'fetch') {
    const d = job.details as FetchDetails;
    return `${d.qty} × ${ITEMS[d.item].name}`;
  }
  if (job.type === 'store') {
    const stack = state.farmers[0]?.pack.slots[(job.details as { fromSlot: number }).fromSlot];
    return stack ? `${stack.qty} × ${ITEMS[stack.item].name}` : '';
  }
  return '';
}

export function jobRow(state: GameState, job: Job): JobRow {
  const s = state.map.structures[job.target];
  return {
    id: job.id,
    type: JOB_HANDLERS[job.type].name,
    target: s ? `${STRUCTURE_NAMES[s.kind]} ${s.w}×${s.h} at (${s.x}, ${s.y})` : 'Gone',
    detail: jobDetail(state, job),
    status: jobStatus(state, job),
    percent: Math.floor(jobProgress(state, job) * 100),
  };
}
