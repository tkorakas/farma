import { Graphics } from 'pixi.js';
import type { Farmer } from '../sim/farmer';
import { TILE_SIZE } from './camera';
import { FARMER_COLOR, FARMER_OUTLINE } from './colors';

/** The farmer as a circle, interpolated between tiles so movement looks smooth. Hidden at home. */
export class FarmerView {
  readonly root = new Graphics();

  constructor() {
    this.root.circle(0, 0, TILE_SIZE * 0.3).fill(FARMER_COLOR).stroke({ width: 2, color: FARMER_OUTLINE });
  }

  /** `alpha` is the loop's 0..1 progress toward the next step. */
  update(farmer: Farmer, alpha: number): void {
    this.root.visible = farmer.activity !== 'home';
    const x = farmer.prevX + (farmer.x - farmer.prevX) * alpha;
    const y = farmer.prevY + (farmer.y - farmer.prevY) * alpha;
    this.root.position.set((x + 0.5) * TILE_SIZE, (y + 0.5) * TILE_SIZE);
  }
}
