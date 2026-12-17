import { bedTileAt } from '../sim/beds';
import type { CareKind } from '../sim/care';
import type { CareDetails, Job } from '../sim/jobs';
import type { TilePos } from '../sim/map';
import type { GameState } from '../sim/state';

/** One marker to draw: a tile with a queued (`active` false) or in-progress care order. */
export interface OrderMarker {
  jobId: number;
  tile: TilePos;
  kind: CareKind;
  active: boolean;
}

/** Frame of each kind in the `order-markers` sheet. */
export const MARKER_FRAMES: Record<CareKind, number> = { water: 0, harvest: 1, clear: 2 };

/** Primitive fallback colour per kind, used when the sheet is missing. */
export const MARKER_COLORS: Record<CareKind, number> = { water: 0x0099db, harvest: 0xfeae34, clear: 0xe43b44 };

const isCare = (job: Job): job is Job & { type: CareKind } => job.type in MARKER_FRAMES;

/** Markers for every care job, derived from job state only. Plant, dig, fetch and store jobs show none. */
export function orderMarkers(state: GameState): OrderMarker[] {
  const markers: OrderMarker[] = [];
  for (const job of state.jobs) {
    if (!isCare(job)) continue;
    const bed = state.map.structures[job.target];
    if (!bed) continue;
    markers.push({ jobId: job.id, tile: bedTileAt(bed, (job.details as CareDetails).tile), kind: job.type, active: job.status === 'inProgress' });
  }
  return markers;
}
