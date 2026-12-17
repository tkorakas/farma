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

export type UiAction = 'toggleJobs' | 'toggleDebug';

/** Keyboard shortcuts for UI-only actions (no sim command). Returns null for other keys. */
export function keyToUiAction(code: string): UiAction | null {
  switch (code) {
    case 'KeyJ':
      return 'toggleJobs';
    case 'Backquote':
      return 'toggleDebug';
    default:
      return null;
  }
}
