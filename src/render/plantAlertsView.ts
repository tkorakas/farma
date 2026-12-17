import { Graphics } from 'pixi.js';
import { bedTileAt } from '../sim/beds';
import { plantNeeds } from '../sim/lifecycleSystem';
import type { GameState } from '../sim/state';
import { TILE_SIZE, type Camera, type Size } from './camera';
import { ALERT_ICONS, alertStyle } from './plantAlerts';

/** One drop above each tile whose plant reports a need. Non-interactive, redrawn every frame, in-view tiles only. */
export class PlantAlertsView {
  readonly root = new Graphics();

  constructor() {
    this.root.eventMode = 'none';
  }

  update(state: GameState, camera: Camera, view: Size): void {
    const g = this.root;
    g.clear();
    const x0 = camera.x - TILE_SIZE;
    const y0 = camera.y - TILE_SIZE;
    const x1 = camera.x + view.width / camera.zoom + TILE_SIZE;
    const y1 = camera.y + view.height / camera.zoom + TILE_SIZE;
    for (const bed of Object.values(state.map.structures)) {
      if (!bed.crops) continue;
      if ((bed.x + bed.w) * TILE_SIZE < x0 || bed.x * TILE_SIZE > x1 || (bed.y + bed.h) * TILE_SIZE < y0 || bed.y * TILE_SIZE > y1) continue;
      bed.crops.forEach((plant, i) => {
        if (!plant) return;
        const t = bedTileAt(bed, i);
        plantNeeds(plant, state.tick).forEach((need, n) => {
          const style = alertStyle(need);
          const icon = ALERT_ICONS[need.kind];
          const cx = t.x * TILE_SIZE + TILE_SIZE - 7 - n * 12;
          const cy = t.y * TILE_SIZE + 9;
          if (style.glow) g.circle(cx, cy + 1, 9).fill({ color: style.color, alpha: 0.35 });
          if (icon === 'drop') {
            g.poly([cx, cy - 6, cx - 4, cy, cx + 4, cy]).fill({ color: style.color, alpha: style.alpha });
            g.circle(cx, cy + 1, 4).fill({ color: style.color, alpha: style.alpha });
            g.rect(cx - 2, cy - 1, 1, 1).fill({ color: 0xffffff, alpha: style.alpha });
          }
        });
      });
    }
  }
}
