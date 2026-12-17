export type ClipDirection = 'forward' | 'reverse' | 'pingpong';

/** Immutable playback data: which frames, how long each is shown, and the direction. */
export interface Clip {
  /** Frame indexes into the sheet, in tag order (first to last). */
  frames: number[];
  /** Duration in ms of each entry of `frames`. */
  durations: number[];
  direction: ClipDirection;
}

/** Frame index (an entry of `clip.frames`) to show at `elapsedMs`, looping forever. */
export function frameAt(clip: Clip, elapsedMs: number): number {
  const n = clip.frames.length;
  if (n === 0) throw new Error('empty clip');
  if (n === 1) return clip.frames[0]!;

  // Order in which positions are visited in one loop.
  const order: number[] = [];
  if (clip.direction === 'reverse') for (let i = n - 1; i >= 0; i--) order.push(i);
  else {
    for (let i = 0; i < n; i++) order.push(i);
    if (clip.direction === 'pingpong') for (let i = n - 2; i >= 1; i--) order.push(i);
  }

  const total = order.reduce((sum, i) => sum + (clip.durations[i] ?? 0), 0);
  if (total <= 0) return clip.frames[order[0]!]!;
  let t = ((elapsedMs % total) + total) % total;
  for (const i of order) {
    const d = clip.durations[i] ?? 0;
    if (t < d) return clip.frames[i]!;
    t -= d;
  }
  return clip.frames[order[order.length - 1]!]!;
}
