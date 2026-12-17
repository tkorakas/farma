import { Graphics } from 'pixi.js';
import { bedTileAt } from '../sim/beds';
import type { PlantDetails } from '../sim/jobs';
import { plantJobs } from '../sim/planting';
import type { GameState } from '../sim/state';
import { TILE_SIZE } from './camera';
import { PENDING_CROP } from './colors';

/** A faint ring on every tile with a queued or in-progress plant job. Redrawn every frame. */
export class PendingCropsView {
  readonly root = new Graphics();

  update(state: GameState): void {
    const g = this.root;
    g.clear();
    for (const { job, d } of plantJobs(state)) {
      const bed = state.map.structures[job.target];
      if (!bed) continue;
      const t = bedTileAt(bed, (d as PlantDetails).tile);
      g.circle(t.x * TILE_SIZE + TILE_SIZE / 2, t.y * TILE_SIZE + TILE_SIZE / 2, TILE_SIZE * 0.26).stroke({
        width: 2,
        color: PENDING_CROP,
        alpha: 0.55,
      });
    }
  }
}
