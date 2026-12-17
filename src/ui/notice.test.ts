import { describe, expect, it } from 'vitest';
import { advanceNoticeTimer, escapeAction, NOTICE_MS } from './notice';

describe('advanceNoticeTimer', () => {
  it('counts down in real time', () => {
    let left = NOTICE_MS;
    left = advanceNoticeTimer(left, 1000, false);
    expect(left).toBe(2000);
    left = advanceNoticeTimer(left, 2000, false);
    expect(left).toBeLessThanOrEqual(0);
  });

  it('holds while hovering and restarts after leaving', () => {
    let left = advanceNoticeTimer(NOTICE_MS, 2500, false);
    for (let i = 0; i < 100; i++) left = advanceNoticeTimer(left, 100, true); // 10 s of hover
    expect(left).toBe(NOTICE_MS);
    left = advanceNoticeTimer(left, 2900, false);
    expect(left).toBeGreaterThan(0);
    left = advanceNoticeTimer(left, 200, false);
    expect(left).toBeLessThanOrEqual(0);
  });
});

describe('escapeAction', () => {
  it('closes a notice before leaving a tool', () => {
    expect(escapeAction(true, 'bed')).toBe('clearNotice');
    expect(escapeAction(true, 'select')).toBe('clearNotice');
  });
  it('leaves a tool before deselecting', () => {
    expect(escapeAction(false, 'bed')).toBe('leaveTool');
    expect(escapeAction(false, 'select')).toBe('deselect');
  });
});
