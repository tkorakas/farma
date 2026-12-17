import type { Command } from '../sim/commands';
import type { TilePos } from '../sim/map';

/** Real milliseconds a notice stays up. */
export const NOTICE_MS = 3000;

/** A short message on the map next to a tile, with at most one action. */
export interface Notice {
  text: string;
  tile: TilePos;
  action?: { label: string; command: Command };
}

/**
 * Time left on a notice after `dtMs` of real time. While the cursor is over it the countdown holds
 * at its full length, so it starts again from the top when the cursor leaves.
 */
export function advanceNoticeTimer(remainingMs: number, dtMs: number, hovering: boolean): number {
  return hovering ? NOTICE_MS : remainingMs - dtMs;
}

export type EscapeAction = 'clearNotice' | 'leaveTool' | 'deselect';

/** What Escape does: close a notice first, then leave a tool, then deselect. */
export function escapeAction(hasNotice: boolean, tool: string): EscapeAction {
  if (hasNotice) return 'clearNotice';
  return tool !== 'select' ? 'leaveTool' : 'deselect';
}
