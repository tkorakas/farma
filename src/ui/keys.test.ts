import { describe, expect, it } from 'vitest';
import { createGame, enqueue } from '../sim/state';
import { step } from '../sim/step';
import { keyRoute, keyToCommand, keyToUiAction } from './keys';

function press(state: ReturnType<typeof createGame>, code: string) {
  const command = keyToCommand(code);
  if (command) enqueue(state, command);
  step(state);
}

describe('ui action keys', () => {
  it('maps J to the jobs panel and backquote to the debug panel', () => {
    expect(keyToUiAction('KeyJ')).toBe('toggleJobs');
    expect(keyToUiAction('Backquote')).toBe('toggleDebug');
    expect(keyToUiAction('KeyQ')).toBeNull();
  });
});

describe('keyboard shortcuts → commands', () => {
  it('maps Space and 1/2/3', () => {
    expect(keyToCommand('Space')).toEqual({ type: 'togglePause' });
    expect(keyToCommand('Digit1')).toEqual({ type: 'setSpeed', speed: 1 });
    expect(keyToCommand('Digit2')).toEqual({ type: 'setSpeed', speed: 2 });
    expect(keyToCommand('Digit3')).toEqual({ type: 'setSpeed', speed: 4 });
    expect(keyToCommand('KeyQ')).toBeNull();
  });

  it('picking 2× while paused unpauses at 2×', () => {
    const state = createGame();
    expect(state.clock.paused).toBe(true);
    press(state, 'Digit2');
    expect(state.clock.paused).toBe(false);
    expect(state.clock.speed).toBe(2);
  });

  it('3 while running at 1× switches to 4×', () => {
    const state = createGame();
    press(state, 'Digit1');
    press(state, 'Digit3');
    expect(state.clock.speed).toBe(4);
    expect(state.clock.paused).toBe(false);
  });

  it('Space pauses and resumes at the previously selected speed', () => {
    const state = createGame();
    press(state, 'Digit2');
    press(state, 'Space');
    expect(state.clock.paused).toBe(true);
    const minute = state.clock.minute;
    step(state);
    expect(state.clock.minute).toBe(minute);
    press(state, 'Space');
    expect(state.clock.paused).toBe(false);
    expect(state.clock.speed).toBe(2);
  });
});

describe('keyboard shortcuts → UI actions', () => {
  it('maps J to the jobs panel toggle and is not a sim command', () => {
    expect(keyToUiAction('KeyJ')).toBe('toggleJobs');
    expect(keyToCommand('KeyJ')).toBeNull();
    expect(keyToUiAction('Space')).toBeNull();
    expect(keyToUiAction('KeyQ')).toBeNull();
  });
});

describe('book key', () => {
  it('maps B to the knowledge book toggle and is not a sim command', () => {
    expect(keyToUiAction('KeyB')).toBe('toggleBook');
    expect(keyToCommand('KeyB')).toBeNull();
  });
});

describe('keyRoute', () => {
  it('ignores shortcut letters while typing in the search box', () => {
    for (const code of ['KeyJ', 'KeyB', 'Space', 'Digit1']) expect(keyRoute(code, true, true)).toBe('ignore');
  });
  it('lets Escape close the book while typing', () => {
    expect(keyRoute('Escape', true, true)).toBe('closeBook');
  });
  it('ignores Escape while typing elsewhere, with no book open', () => {
    expect(keyRoute('Escape', true, false)).toBe('ignore');
  });
  it('does not intercept keys when not typing', () => {
    expect(keyRoute('KeyB', false, true)).toBeNull();
    expect(keyRoute('Escape', false, true)).toBeNull();
  });
});
