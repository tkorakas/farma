import type { Facing } from './sheet';

/** Which way a character looks, and whether the side pose is mirrored (facing left). */
export interface FacingState {
  facing: Facing;
  /** Only meaningful for `side`; kept for up/down so a stop after walking left still faces left. */
  left: boolean;
}

export const INITIAL_FACING: FacingState = { facing: 'down', left: false };

/**
 * Facing after looking along (dx, dy), y growing downward. The larger axis wins and a tie
 * picks the horizontal side. A zero vector keeps `previous`.
 */
export function facingFor(dx: number, dy: number, previous: FacingState): FacingState {
  if (dx === 0 && dy === 0) return previous;
  if (Math.abs(dx) >= Math.abs(dy)) return { facing: 'side', left: dx < 0 };
  return { facing: dy > 0 ? 'down' : 'up', left: previous.left };
}
