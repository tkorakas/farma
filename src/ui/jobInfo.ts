import { isJobReachable, JOB_HANDLERS, jobProgress, type Job } from '../sim/jobs';
import type { CareDetails, FetchDetails, PlantDetails } from '../sim/jobs';
import { bedTileAt } from '../sim/beds';
import { ITEMS } from '../sim/items';
import { PLANTS } from '../plants';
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

/** "20 × Wheat seeds" for fetch and store jobs, "Wheat at (21, 3)" for plant jobs. */
export function jobDetail(state: GameState, job: Job): string {
  if (job.type === 'plant') {
    const d = job.details as PlantDetails;
    const bed = state.map.structures[job.target];
    const species = ITEMS[d.item].seedSpecies;
    if (!bed || !species) return '';
    const t = bedTileAt(bed, d.tile);
    return `${PLANTS[species].name} at (${t.x}, ${t.y})`;
  }
  if (job.type === 'water' || job.type === 'harvest' || job.type === 'clear') {
    const bed = state.map.structures[job.target];
    const tile = (job.details as CareDetails).tile;
    const plant = bed?.crops?.[tile];
    if (!bed || !plant) return '';
    const t = bedTileAt(bed, tile);
    const species = PLANTS[plant.species];
    const where = `${species.name} at (${t.x}, ${t.y})`;
    if (job.type !== 'harvest') return where;
    return `${where}: ${species.harvest.qty} × ${ITEMS[species.harvest.item].name}`;
  }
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
