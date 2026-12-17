import { describe, expect, it } from 'vitest';
import { frameAt, type Clip } from './clip';

const clip = (direction: Clip['direction'], frames: number[], durations: number[]): Clip => ({
  frames,
  durations,
  direction,
});

describe('frameAt', () => {
  it('forward wraps after the total duration', () => {
    const c = clip('forward', [2, 3, 4], [100, 100, 100]);
    expect([0, 99, 100, 250, 300, 400].map((t) => frameAt(c, t))).toEqual([2, 2, 3, 4, 2, 3]);
  });

  it('reverse runs backwards', () => {
    const c = clip('reverse', [2, 3, 4], [100, 100, 100]);
    expect([0, 100, 200, 300].map((t) => frameAt(c, t))).toEqual([4, 3, 2, 4]);
  });

  it('a 2-frame ping-pong goes 1, 2, 1, 2', () => {
    const c = clip('pingpong', [0, 1], [450, 450]);
    expect([0, 450, 900, 1350].map((t) => frameAt(c, t))).toEqual([0, 1, 0, 1]);
  });

  it('ping-pong does not repeat the end frames', () => {
    const c = clip('pingpong', [0, 1, 2], [10, 10, 10]);
    expect([0, 10, 20, 30, 40].map((t) => frameAt(c, t))).toEqual([0, 1, 2, 1, 0]);
  });

  it('respects uneven durations', () => {
    const c = clip('forward', [0, 1], [300, 100]);
    expect([0, 299, 300, 399, 400].map((t) => frameAt(c, t))).toEqual([0, 0, 1, 1, 0]);
  });

  it('a 1-frame clip always returns that frame', () => {
    const c = clip('pingpong', [7], [100]);
    expect([0, 5, 10000].map((t) => frameAt(c, t))).toEqual([7, 7, 7]);
  });
});
