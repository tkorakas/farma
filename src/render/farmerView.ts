import { Container, Graphics, Sprite } from 'pixi.js';
import type { Farmer } from '../sim/farmer';
import { findJob, type Job } from '../sim/jobs';
import type { GameState } from '../sim/state';
import type { CharacterClips } from './assets';
import { TILE_SIZE } from './camera';
import { frameAt } from './clip';
import { FARMER_COLOR, FARMER_OUTLINE } from './colors';
import { facingFor, INITIAL_FACING, type FacingState } from './facing';

/** Action name (the tag prefix) for what the farmer is doing. */
function actionFor(farmer: Farmer, job: Job | null): string {
  if (farmer.activity === 'walking' || farmer.activity === 'goingHome') return 'walk';
  if (farmer.activity === 'working') {
    if (job?.type === 'dig') return 'dig';
    if (job?.type === 'plant' || job?.type === 'water' || job?.type === 'harvest') return 'plant';
    if (job?.type === 'clear') return 'dig';
  }
  return 'idle';
}

/** Vector from the farmer's tile to the middle of the job's target, or null without one. */
function toTarget(farmer: Farmer, state: GameState, job: Job | null): { dx: number; dy: number } | null {
  const s = job ? state.map.structures[job.target] : undefined;
  if (!s) return null;
  return { dx: s.x + (s.w - 1) / 2 - farmer.x, dy: s.y + (s.h - 1) / 2 - farmer.y };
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
  private facing: FacingState = INITIAL_FACING;

  constructor(readonly clips?: CharacterClips) {
    if (clips) {
      this.sprite = new Sprite();
      this.sprite.anchor.set(0.5, 1); // pivot on the feet: bottom centre of the frame
      this.sprite.position.y = TILE_SIZE / 2; // ...which stand on the bottom edge of the tile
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
    const job = farmer.jobId === null ? null : findJob(state, farmer.jobId);
    const stepX = farmer.x - farmer.prevX;
    const stepY = farmer.y - farmer.prevY;
    // Moving: face the last step. Working: face the job's target. Otherwise keep the last facing.
    const look = farmer.activity === 'working' ? toTarget(farmer, state, job) : { dx: stepX, dy: stepY };
    if (look) this.facing = facingFor(look.dx, look.dy, this.facing);
    sprite.scale.x = (TILE_SIZE / 32) * (this.facing.facing === 'side' && this.facing.left ? -1 : 1);

    const name = `${actionFor(farmer, job)}-${this.facing.facing}`;
    const clip = this.clips[name];
    if (!clip) return;
    if (name !== this.clipName) {
      this.clipName = name;
      this.elapsedMs = 0;
    } else this.elapsedMs += dtMs;
    sprite.texture = clip.textures[frameAt(clip, this.elapsedMs)]!;
  }
}
