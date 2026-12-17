import type { Command } from '../sim/commands';

/** Keyboard shortcuts for the clock. Returns null for keys that aren't shortcuts. */
export function keyToCommand(code: string): Command | null {
  switch (code) {
    case 'Space':
      return { type: 'togglePause' };
    case 'Digit1':
    case 'Numpad1':
      return { type: 'setSpeed', speed: 1 };
    case 'Digit2':
    case 'Numpad2':
      return { type: 'setSpeed', speed: 2 };
    case 'Digit3':
    case 'Numpad3':
      return { type: 'setSpeed', speed: 4 };
    default:
      return null;
  }
}

export type UiAction = 'toggleJobs' | 'toggleBook' | 'toggleDebug';

/** Keyboard shortcuts for UI-only actions (no sim command). Returns null for other keys. */
export function keyToUiAction(code: string): UiAction | null {
  switch (code) {
    case 'KeyJ':
      return 'toggleJobs';
    case 'KeyB':
      return 'toggleBook';
    case 'Backquote':
      return 'toggleDebug';
    default:
      return null;
  }
}

/**
 * What a key press does before the usual shortcuts. While an input has focus every key is ignored
 * (letters are text, not shortcuts), except Escape, which closes an open book. Null means carry on.
 */
export function keyRoute(code: string, typing: boolean, bookOpen: boolean): 'closeBook' | 'ignore' | null {
  if (typing) return code === 'Escape' && bookOpen ? 'closeBook' : 'ignore';
  return null;
}
