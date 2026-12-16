import { Graphics } from 'pixi.js';
import { jobProgress } from '../sim/jobs';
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
      const x = s.x * TILE_SIZE + MARGIN;
      const y = s.y * TILE_SIZE + MARGIN;
      const w = s.w * TILE_SIZE - MARGIN * 2;
      g.rect(x - 1, y - 1, w + 2, HEIGHT + 2).fill({ color: PROGRESS_BG, alpha: 0.8 });
      g.rect(x, y, w * jobProgress(state, job), HEIGHT).fill(PROGRESS_FILL);
    }
  }
}
