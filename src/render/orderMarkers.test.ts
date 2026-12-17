import { afterEach, describe, expect, it, vi } from 'vitest';
import { PLANTS } from '../plants';
import { placeBed } from '../sim/beds';
import { createJob } from '../sim/jobs';
import { newPlant } from '../sim/lifecycle';
import { createGame } from '../sim/state';
import { loadOrderMarkers } from './assets';
import { MARKER_FRAMES, orderMarkers } from './orderMarkers';
import { OrderMarkersView } from './orderMarkersView';

function setup() {
  const state = createGame();
  const bed = placeBed(state.map, 20, 3, 3, 1)!;
  bed.bed = 'dug';
  bed.crops = [newPlant(PLANTS.tomato, 0), newPlant(PLANTS.wheat, 0), null];
  return { state, bed };
}

describe('orderMarkers', () => {
  it('maps each care kind to its own frame and tile', () => {
    const { state, bed } = setup();
    createJob(state, 'water', bed.id, { tile: 0 });
    createJob(state, 'harvest', bed.id, { tile: 1 });
    createJob(state, 'clear', bed.id, { tile: 2 });
    const markers = orderMarkers(state);
    expect(markers.map((m) => [m.kind, m.tile])).toEqual([
      ['water', { x: 20, y: 3 }],
      ['harvest', { x: 21, y: 3 }],
      ['clear', { x: 22, y: 3 }],
    ]);
    expect(new Set(markers.map((m) => MARKER_FRAMES[m.kind])).size).toBe(3);
  });

  it('is active only while in progress', () => {
    const { state, bed } = setup();
    const job = createJob(state, 'water', bed.id, { tile: 0 });
    expect(orderMarkers(state)[0]!.active).toBe(false);
    job.status = 'inProgress';
    expect(orderMarkers(state)[0]!.active).toBe(true);
  });

  it('ignores plant and other job types, and vanishes with the job', () => {
    const { state, bed } = setup();
    createJob(state, 'plant', bed.id, { tile: 2, item: 'wheatSeed', packSlot: 0 } as never);
    createJob(state, 'dig', bed.id);
    expect(orderMarkers(state)).toEqual([]);
    const job = createJob(state, 'water', bed.id, { tile: 0 });
    state.jobs.splice(state.jobs.indexOf(job), 1);
    expect(orderMarkers(state)).toEqual([]);
  });
});

describe('loadOrderMarkers', () => {
  afterEach(() => vi.restoreAllMocks());

  it('a failing sheet leaves the entry undefined and logs once', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(await loadOrderMarkers('x.png', { nope: true })).toBeUndefined();
    expect(error).toHaveBeenCalledTimes(1);
  });
});

describe('OrderMarkersView fallback', () => {
  it('draws a plain badge per ordered tile when art is missing, none otherwise', () => {
    const { state, bed } = setup();
    const view = new OrderMarkersView(undefined);
    view.update(state);
    const width = () => view.root.getLocalBounds().width;
    expect(width()).toBe(0);
    createJob(state, 'water', bed.id, { tile: 0 });
    createJob(state, 'clear', bed.id, { tile: 1 });
    view.update(state);
    expect(width()).toBeGreaterThan(0);
    expect(view.root.eventMode).toBe('none');
    state.jobs.length = 0;
    view.update(state);
    expect(width()).toBe(0);
  });
});
