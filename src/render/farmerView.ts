import { Container, Graphics, Sprite } from 'pixi.js';
import type { Farmer } from '../sim/farmer';
import { findJob } from '../sim/jobs';
import type { GameState } from '../sim/state';
import type { CharacterClips } from './assets';
import { TILE_SIZE } from './camera';
import { frameAt } from './clip';
import { FARMER_COLOR, FARMER_OUTLINE } from './colors';

/** Clip name for what the farmer is doing. */
function clipFor(farmer: Farmer, state: GameState): string {
  if (farmer.activity === 'walking' || farmer.activity === 'goingHome') return 'walk';
  if (farmer.activity === 'working') {
    const job = farmer.jobId === null ? null : findJob(state, farmer.jobId);
    if (job?.type === 'dig') return 'dig';
    if (job?.type === 'plant') return 'plant';
  }
  return 'idle';
}

/**
 * The farmer, interpolated between tiles so movement looks smooth. Hidden at home.
 * Drawn from the animation `clips` when the sheet loaded, otherwise as a circle.
 */
export class FarmerView {
  readonly root = new Container();
  private readonly sprite?: Sprite;
  private clipName = '';
  private elapsedMs = 0;
  private facing = 1;

  constructor(readonly clips?: CharacterClips) {
    if (clips) {
      this.sprite = new Sprite();
      this.sprite.anchor.set(0.5, 0.75); // feet near the tile centre
      this.sprite.scale.set(TILE_SIZE / 32);
      this.root.addChild(this.sprite);
    } else {
      const g = new Graphics();
      g.circle(0, 0, TILE_SIZE * 0.3).fill(FARMER_COLOR).stroke({ width: 2, color: FARMER_OUTLINE });
      this.root.addChild(g);
    }
  }

  /** `alpha` is the loop's 0..1 progress toward the next step; `dtMs` is real frame time. */
  update(farmer: Farmer, alpha: number, state: GameState, dtMs: number): void {
    this.root.visible = farmer.activity !== 'home';
    const x = farmer.prevX + (farmer.x - farmer.prevX) * alpha;
    const y = farmer.prevY + (farmer.y - farmer.prevY) * alpha;
    this.root.position.set((x + 0.5) * TILE_SIZE, (y + 0.5) * TILE_SIZE);

    const sprite = this.sprite;
    if (!sprite || !this.clips) return;
    if (farmer.x > farmer.prevX) this.facing = 1;
    else if (farmer.x < farmer.prevX) this.facing = -1;
    sprite.scale.x = (TILE_SIZE / 32) * this.facing;

    const name = clipFor(farmer, state);
    const clip = this.clips[name];
    if (!clip) return;
    if (name !== this.clipName) {
      this.clipName = name;
      this.elapsedMs = 0;
    } else this.elapsedMs += dtMs;
    sprite.texture = clip.textures[frameAt(clip, this.elapsedMs)]!;
  }
}
