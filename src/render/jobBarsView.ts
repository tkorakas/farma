import { Graphics } from 'pixi.js';
import { bedTileAt } from '../sim/beds';
import { jobProgress, TILE_JOB_TYPES, type CareDetails } from '../sim/jobs';
import type { GameState } from '../sim/state';
import { TILE_SIZE } from './camera';
import { PROGRESS_BG, PROGRESS_FILL } from './colors';

const HEIGHT = 6;
const MARGIN = 4;

/** Progress bars along the top edge of each in-progress job's target. Redrawn every frame. */
export class JobBarsView {
  readonly root = new Graphics();

  update(state: GameState): void {
    const g = this.root;
    g.clear();
    for (const job of state.jobs) {
      if (job.status !== 'inProgress' || job.workDone <= 0) continue;
      const s = state.map.structures[job.target];
      if (!s) continue;
      // A tile job (planting, care) gets a bar over its own tile, other jobs over the whole structure.
      const tile = TILE_JOB_TYPES.includes(job.type) ? bedTileAt(s, (job.details as CareDetails).tile) : null;
      const x = (tile ? tile.x : s.x) * TILE_SIZE + MARGIN;
      const y = (tile ? tile.y : s.y) * TILE_SIZE + MARGIN;
      const w = (tile ? 1 : s.w) * TILE_SIZE - MARGIN * 2;
      g.rect(x - 1, y - 1, w + 2, HEIGHT + 2).fill({ color: PROGRESS_BG, alpha: 0.8 });
      g.rect(x, y, w * jobProgress(state, job), HEIGHT).fill(PROGRESS_FILL);
    }
  }
}
