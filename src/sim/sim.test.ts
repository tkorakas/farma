import { describe, expect, it } from 'vitest';
import { advanceMinute, createClock, formatClock, DAY_START_MINUTE } from './clock';
import { createRng, nextFloat, nextInt } from './rng';
import { createGame, enqueue, type GameState } from './state';
import { step, type SimEvent } from './step';
import { MAX_STEPS_PER_FRAME, SimLoop } from './loop';
import { getStructureAt } from './map';
import { PLANTS } from '../plants';
import { placeBed } from './beds';
import { newPlant } from './lifecycle';

function running(speed: 1 | 2 | 4 = 1): GameState {
  const state = createGame();
  enqueue(state, { type: 'setSpeed', speed });
  return state;
}

describe('rng', () => {
  it('is reproducible from a seed', () => {
    const a = createRng(42);
    const b = createRng(42);
    const seqA = Array.from({ length: 5 }, () => nextFloat(a));
    const seqB = Array.from({ length: 5 }, () => nextFloat(b));
    expect(seqA).toEqual(seqB);
    expect(new Set(seqA).size).toBe(5);
    for (const v of seqA) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it('nextInt stays in range', () => {
    const rng = createRng(7);
    for (let i = 0; i < 1000; i++) {
      const v = nextInt(rng, 1, 6);
      expect(v).toBeGreaterThanOrEqual(1);
      expect(v).toBeLessThanOrEqual(6);
    }
  });
});

describe('command queue', () => {
  it('does not apply commands until the next step', () => {
    const state = createGame();
    enqueue(state, { type: 'setSpeed', speed: 2 });
    expect(state.clock.paused).toBe(true);
    expect(state.clock.speed).toBe(1);
    step(state);
    expect(state.clock.paused).toBe(false);
    expect(state.clock.speed).toBe(2);
    expect(state.commandQueue).toHaveLength(0);
  });

  it('applies commands in the order they were queued', () => {
    const state = createGame();
    enqueue(state, { type: 'setSpeed', speed: 4 });
    enqueue(state, { type: 'setSpeed', speed: 2 });
    enqueue(state, { type: 'togglePause' });
    step(state);
    expect(state.clock.speed).toBe(2);
    expect(state.clock.paused).toBe(true);
    expect(state.tick).toBe(0); // paused by the last command, so time didn't move
  });

  it('toggle pause resumes at the previously selected speed', () => {
    const state = running(4);
    step(state);
    enqueue(state, { type: 'togglePause' });
    step(state);
    expect(state.clock.paused).toBe(true);
    enqueue(state, { type: 'togglePause' });
    step(state);
    expect(state.clock.paused).toBe(false);
    expect(state.clock.speed).toBe(4);
  });
});

describe('removeBed command', () => {
  it('removes a bed while paused, and a new bed fits on the freed tiles', () => {
    const state = createGame();
    enqueue(state, { type: 'placeBed', x: 20, y: 3, w: 3, h: 2 });
    step(state);
    const bed = getStructureAt(state.map, 20, 3)!;
    const revision = state.revision;
    enqueue(state, { type: 'removeBed', bedId: bed.id });
    const events = step(state);
    expect(state.clock.paused).toBe(true);
    expect(state.tick).toBe(0);
    expect(events).toEqual([{ type: 'structuresChanged' }]);
    expect(state.revision).toBeGreaterThan(revision);
    expect(getStructureAt(state.map, 21, 4)).toBeNull();

    enqueue(state, { type: 'placeBed', x: 21, y: 3, w: 2, h: 2 });
    step(state);
    expect(getStructureAt(state.map, 21, 3)).toMatchObject({ kind: 'bed', w: 2, h: 2 });
  });

  it('does nothing for a structure that is not a bed', () => {
    const state = createGame();
    const house = Object.values(state.map.structures).find((s) => s.kind === 'farmhouse')!;
    enqueue(state, { type: 'removeBed', bedId: house.id });
    expect(step(state)).toEqual([]);
    expect(state.map.structures[house.id]).toBe(house);
  });
});

describe('clock', () => {
  it('new game starts paused on Day 1 06:00 at 1×', () => {
    const state = createGame();
    expect(formatClock(state.clock)).toBe('Day 1, 06:00');
    expect(state.clock.paused).toBe(true);
    expect(state.clock.speed).toBe(1);
  });

  it('formats Day 3 08:00 after 07:59', () => {
    const clock = { ...createClock(), day: 3, minute: 7 * 60 + 59 };
    advanceMinute(clock);
    expect(formatClock(clock)).toBe('Day 3, 08:00');
  });

  it('paused steps do not advance time', () => {
    const state = createGame();
    for (let i = 0; i < 10; i++) step(state);
    expect(state.tick).toBe(0);
    expect(state.clock.minute).toBe(DAY_START_MINUTE);
  });
});

describe('step / new-day signal', () => {
  it('raises exactly one new-day signal when stepping across midnight to 06:00', () => {
    const state = running();
    state.clock.day = 4;
    state.clock.minute = 23 * 60; // 23:00 on day 4
    const events: SimEvent[] = [];
    for (let i = 0; i < 8 * 60; i++) events.push(...step(state)); // through midnight to 07:00
    expect(events).toEqual([{ type: 'newDay', day: 5 }]);
    expect(formatClock(state.clock)).toBe('Day 5, 07:00');
  });

  it('midnight itself does not change the day', () => {
    const state = running();
    state.clock.minute = 23 * 60 + 59;
    const events = step(state);
    expect(events).toEqual([]);
    expect(state.clock.day).toBe(1);
    expect(state.clock.minute).toBe(0);
  });
});

describe('fixed-step loop', () => {
  /** Runs the loop at a fixed frame rate until `until` is true; returns real seconds elapsed. */
  function runUntil(loop: SimLoop, fps: number, until: () => boolean, maxSeconds = 1000): number {
    const frameMs = 1000 / fps;
    let elapsed = 0;
    while (!until() && elapsed < maxSeconds * 1000) {
      loop.frame(frameMs);
      elapsed += frameMs;
    }
    return elapsed / 1000;
  }

  it('daytime 06:00 → 22:00 takes about 240 s at 1×', () => {
    const loop = new SimLoop(running(1));
    const seconds = runUntil(loop, 60, () => loop.state.clock.minute >= 22 * 60);
    expect(seconds).toBeGreaterThan(235);
    expect(seconds).toBeLessThan(245);
  });

  it('2× and 4× scale daytime', () => {
    for (const speed of [2, 4] as const) {
      const loop = new SimLoop(running(speed));
      const seconds = runUntil(loop, 60, () => loop.state.clock.minute >= 22 * 60);
      expect(seconds).toBeCloseTo(240 / speed, 0);
    }
  });

  it('night 22:00 → 06:00 takes at most 10 s at 1×', () => {
    const state = running(1);
    state.clock.minute = 22 * 60;
    const loop = new SimLoop(state);
    const seconds = runUntil(loop, 60, () => state.clock.day === 2);
    expect(state.clock.minute).toBe(DAY_START_MINUTE);
    expect(seconds).toBeLessThanOrEqual(10);
    expect(seconds).toBeGreaterThan(1); // still a visible pause, not instant
  });

  it('caps the number of steps in one very long frame', () => {
    const loop = new SimLoop(running(4));
    const steps = loop.frame(60 * 60 * 1000); // an hour-long frame (tab in background)
    expect(steps).toBe(MAX_STEPS_PER_FRAME);
    // the backlog is dropped, not carried into the next frame
    expect(loop.frame(16)).toBeLessThanOrEqual(1);
  });

  it('applies queued commands while paused', () => {
    const loop = new SimLoop(createGame());
    enqueue(loop.state, { type: 'setSpeed', speed: 2 });
    loop.frame(0);
    expect(loop.state.clock.paused).toBe(false);
    expect(loop.state.clock.speed).toBe(2);
  });

  it('emits new-day events through the loop', () => {
    const days: number[] = [];
    const loop = new SimLoop(running(4), (e) => e.type === 'newDay' && days.push(e.day));
    runUntil(loop, 60, () => loop.state.clock.day === 3);
    expect(days).toEqual([2, 3]);
  });
});

describe('determinism', () => {
  /** Same scripted commands (keyed to sim ticks), different frame rates. */
  function play(fps: number, targetTick: number): string {
    let snapshot = '';
    const onStep = (s: GameState) => {
      nextFloat(s.rng); // consume randomness every step, as future systems will
      if (s.tick === 100) enqueue(s, { type: 'setSpeed', speed: 4 });
      if (s.tick === 700) enqueue(s, { type: 'setSpeed', speed: 2 });
      if (s.tick === 1500) enqueue(s, { type: 'setSpeed', speed: 1 });
      // Beds: dig a starting bed, place a new one and dig it, and order one off shift (21:40).
      if (s.tick === 50) enqueue(s, { type: 'orderDig', bedId: getStructureAt(s.map, 14, 7)!.id });
      if (s.tick === 60) enqueue(s, { type: 'placeBed', x: 20, y: 3, w: 2, h: 2 });
      if (s.tick === 61) enqueue(s, { type: 'orderDig', bedId: getStructureAt(s.map, 20, 3)!.id });
      // Inventory: seed the farmhouse, fetch (day), store back, and a fetch off shift.
      if (s.tick === 30) enqueue(s, { type: 'debugGive', item: 'wheatSeeds', qty: 70 });
      if (s.tick === 31) enqueue(s, { type: 'orderFetch', fromSlot: 0 });
      if (s.tick === 400) enqueue(s, { type: 'orderStore', packSlot: 0 });
      if (s.tick === 945) enqueue(s, { type: 'orderFetch', fromSlot: 0 });
      // Planting: two tiles of the new bed, once it is dug, with seeds from pack slot 0.
      if (s.tick === 320) {
        const bed = getStructureAt(s.map, 20, 3)!;
        enqueue(s, { type: 'orderPlant', bedId: bed.id, tile: 0, packSlot: 0 });
        enqueue(s, { type: 'orderPlant', bedId: bed.id, tile: 3, packSlot: 0 });
      }
      if (s.tick === 940) enqueue(s, { type: 'orderDig', bedId: getStructureAt(s.map, 14, 11)!.id });
      if (s.tick === targetTick) snapshot = serialize(s);
    };
    const loop = new SimLoop(running(1), undefined, onStep);
    const frameMs = 1000 / fps;
    while (!snapshot) loop.frame(frameMs);
    return snapshot;
  }

  function serialize(s: GameState): string {
    return JSON.stringify({
      tick: s.tick,
      clock: s.clock,
      rng: s.rng,
      queue: s.commandQueue,
      terrain: Array.from(s.map.terrain),
      structureId: Array.from(s.map.structureId),
      structures: s.map.structures,
      farmers: s.farmers,
      inventory: Object.values(s.map.structures).map((st) => st.inventory ?? null),
      jobs: s.jobs,
      nextJobId: s.nextJobId,
      revision: s.revision,
    });
  }

  it('reaches identical state at 30 FPS and 144 FPS', () => {
    const target = 2200; // crosses a night and several speed changes
    const a = play(30, target);
    const b = play(144, target);
    expect(a).toBe(b);
    const end = JSON.parse(a);
    expect(end.clock.day).toBe(2);
    const bedStates = Object.values(end.structures as Record<string, { kind: string; bed?: string }>)
      .filter((st) => st.kind === 'bed')
      .map((st) => st.bed);
    // A and the new bed are dug on day 1; B, ordered off shift, is dug during day 2.
    expect(bedStates).toEqual(['dug', 'dug', 'dug']);
    expect(end.jobs).toEqual([]);
    const newBed = (Object.values(end.structures) as { kind: string; x: number; crops?: unknown[] }[]).find(
      (st) => st.kind === 'bed' && st.x === 20,
    )!;
    expect((newBed.crops as ({ species: string } | null)[]).map((c) => c?.species ?? null)).toEqual(['wheat', null, null, 'wheat']);
    expect(end.farmers[0].pack.slots[0]).toEqual({ item: 'wheatSeeds', qty: 18 });
  });
});

describe('plant determinism', () => {
  /** A bed of both species over four in-game days, watered once at tick 1000 and left to wilt and die. */
  function play(fps: number): string {
    const state = createGame();
    enqueue(state, { type: 'setSpeed', speed: 4 });
    const bed = placeBed(state.map, 20, 3, 4, 1)!;
    bed.bed = 'dug';
    bed.crops = [newPlant(PLANTS.wheat, 0), newPlant(PLANTS.tomato, 0), newPlant(PLANTS.wheat, 0), newPlant(PLANTS.tomato, 0)];
    let out = '';
    const target = 4 * 1440;
    const loop = new SimLoop(state, undefined, (s) => {
      if (s.tick === 1000) enqueue(s, { type: 'debugWaterAll' });
      if (s.tick === 2500) enqueue(s, { type: 'debugGrowDay' });
      if (s.tick === target) out = JSON.stringify({ tick: s.tick, crops: bed.crops });
    });
    while (!out) loop.frame(1000 / fps);
    return out;
  }

  it('reaches identical plants at 30 FPS and 144 FPS', () => {
    const a = play(30);
    expect(play(144)).toBe(a);
    const { crops } = JSON.parse(a) as { crops: { species: string; dead: boolean; grown: number }[] };
    // Watered once at tick 1000: tomato (1 day) is dead by day 4, wheat (2 days) is still alive or just dead,
    // so both species ended up in different states and the run exercised real lifecycle changes.
    expect(crops.find((c) => c.species === 'tomato')!.dead).toBe(true);
    expect(crops.find((c) => c.species === 'wheat')!.grown).toBeGreaterThan(1440);
  });
});
