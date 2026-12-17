import { describe, expect, it } from 'vitest';
import { footprintTiles } from './beds';
import { findJob, isJobReachable, JOB_HANDLERS, jobProgress } from './jobs';
import { doorTile } from './layout';
import { getStructureAt, placeStructure, type Structure } from './map';
import { findPath } from './pathfinding';
import { SimLoop } from './loop';
import { createGame, enqueue, type GameState } from './state';
import { step, type SimEvent } from './step';

// Starting layout: door at (10,9) in the yard; bed A (14,7) 3×2 is 5 tiles away, bed B (14,11) 4×3 is 6 away.
function setup() {
  const state = createGame();
  enqueue(state, { type: 'setSpeed', speed: 1 });
  const house = Object.values(state.map.structures).find((s) => s.kind === 'farmhouse')!;
  const door = doorTile(house);
  const bedA = getStructureAt(state.map, 14, 7)!;
  const bedB = getStructureAt(state.map, 14, 11)!;
  const farmer = state.farmers[0]!;
  return { state, door, bedA, bedB, farmer };
}

function dig(state: GameState, bed: Structure): void {
  enqueue(state, { type: 'orderDig', bedId: bed.id });
}

function steps(state: GameState, n: number): SimEvent[] {
  const events: SimEvent[] = [];
  for (let i = 0; i < n; i++) events.push(...step(state));
  return events;
}

function stepUntil(state: GameState, done: () => boolean, max = 5000): number {
  for (let i = 1; i <= max; i++) {
    step(state);
    if (done()) return i;
  }
  throw new Error('condition never met');
}

/** Encloses tile (x, y) with solid structures on all four sides, leaving it walkable but unreachable. */
function wallOff(state: GameState, x: number, y: number): void {
  placeStructure(state.map, 'farmhouse', x - 1, y - 1, 3, 1);
  placeStructure(state.map, 'farmhouse', x - 1, y + 1, 3, 1);
  placeStructure(state.map, 'farmhouse', x - 1, y, 1, 1);
  placeStructure(state.map, 'farmhouse', x + 1, y, 1, 1);
}

describe('farmer', () => {
  it('starts as exactly one idle farmer on the door tile', () => {
    const { state, door } = setup();
    expect(state.farmers).toHaveLength(1);
    expect(state.farmers[0]).toMatchObject({ x: door.x, y: door.y, activity: 'idle', jobId: null });
  });

  it('walks a path in exactly its length in steps, one tile per step', () => {
    const { state, door, bedA, farmer } = setup();
    const path = findPath(state.map, door, footprintTiles(bedA))!;
    expect(path).toHaveLength(5);
    dig(state, bedA);
    for (let i = 0; i < path.length; i++) {
      step(state);
      expect({ x: farmer.x, y: farmer.y }).toEqual(path[i]);
      expect(Math.abs(farmer.x - farmer.prevX) + Math.abs(farmer.y - farmer.prevY)).toBe(1);
    }
    expect(farmer.activity).toBe('working');
    expect(state.jobs[0]!.workDone).toBe(0); // walking is not work
    step(state);
    expect(state.jobs[0]!.workDone).toBe(1);
    expect(farmer.prevX).toBe(farmer.x);
  });
});

describe('dig job handler', () => {
  it('a 3×2 bed needs 120 minutes, is worked from any bed tile and ends dug', () => {
    const { state, bedA } = setup();
    dig(state, bedA);
    step(state);
    const job = state.jobs[0]!;
    const handler = JOB_HANDLERS.dig;
    expect(handler.workRequired(state, job)).toBe(120);
    expect(handler.workSpots(state, job)).toHaveLength(6);
    expect(handler.isValid(state, job)).toBe(true);
    handler.complete(state, job);
    expect(bedA.bed).toBe('dug');
    expect(handler.isValid(state, job)).toBe(false);
  });

  it('completes after 120 minutes of work: bed dug, job gone, farmer free', () => {
    const { state, bedA, farmer } = setup();
    dig(state, bedA);
    stepUntil(state, () => farmer.activity === 'working');
    const events = steps(state, 119);
    expect(bedA.bed).toBe('untilled');
    expect(jobProgress(state, state.jobs[0]!)).toBeCloseTo(119 / 120);
    expect(events).toEqual([]);
    expect(step(state)).toEqual([{ type: 'structuresChanged' }]);
    expect(bedA.bed).toBe('dug');
    expect(state.jobs).toHaveLength(0);
    expect(farmer).toMatchObject({ activity: 'idle', jobId: null });
  });
});

describe('orderDig / cancelJob commands', () => {
  it('queues jobs in order and ignores duplicates and dug beds', () => {
    const { state, bedA, bedB } = setup();
    dig(state, bedA);
    dig(state, bedA);
    dig(state, bedB);
    step(state);
    expect(state.jobs.map((j) => j.target)).toEqual([bedA.id, bedB.id]);
    expect(state.jobs.map((j) => j.id)).toEqual([1, 2]);
    dig(state, bedA); // already has a job (in progress now)
    bedB.bed = 'dug'; // dug beds can't be dug again (its job is dropped as invalid)
    step(state);
    dig(state, bedB);
    step(state);
    expect(state.jobs.map((j) => j.target)).toEqual([bedA.id]);
  });

  it('cancelling a queued job removes it', () => {
    const { state, bedA, bedB } = setup();
    dig(state, bedA);
    dig(state, bedB);
    step(state);
    enqueue(state, { type: 'cancelJob', jobId: state.jobs[1]!.id });
    step(state);
    expect(state.jobs).toHaveLength(1);
    expect(state.jobs[0]!.target).toBe(bedA.id);
  });

  it('cancelling the in-progress job loses its progress and frees the farmer for the next job', () => {
    const { state, bedA, bedB, farmer } = setup();
    dig(state, bedA);
    dig(state, bedB);
    stepUntil(state, () => farmer.activity === 'working');
    steps(state, 30);
    const jobA = state.jobs[0]!;
    expect(jobA.workDone).toBe(30);
    enqueue(state, { type: 'cancelJob', jobId: jobA.id });
    step(state); // cancel applies, then the free farmer picks up B and starts walking
    expect(findJob(state, jobA.id)).toBeNull();
    expect(bedA.bed).toBe('untilled');
    expect(farmer.jobId).toBe(state.jobs[0]!.id);
    expect(state.jobs[0]).toMatchObject({ target: bedB.id, status: 'inProgress' });
    // Re-ordering A starts from zero.
    dig(state, bedA);
    step(state);
    expect(state.jobs[1]).toMatchObject({ target: bedA.id, workDone: 0, status: 'queued' });
  });

  it('both commands apply while paused, without unpausing', () => {
    const loop = new SimLoop(createGame());
    const bed = getStructureAt(loop.state.map, 14, 7)!;
    enqueue(loop.state, { type: 'orderDig', bedId: bed.id });
    loop.frame(16);
    expect(loop.state.jobs).toHaveLength(1);
    expect(loop.state.clock.paused).toBe(true);
    enqueue(loop.state, { type: 'cancelJob', jobId: loop.state.jobs[0]!.id });
    loop.frame(16);
    expect(loop.state.jobs).toHaveLength(0);
    expect(loop.state.clock.paused).toBe(true);
    expect(loop.state.tick).toBe(0);
  });
});

describe('assignment', () => {
  it('takes the oldest reachable job even if a newer one is closer', () => {
    const { state, bedA, bedB, farmer } = setup();
    dig(state, bedB); // older, 5 tiles away
    dig(state, bedA); // newer, 4 tiles away
    step(state);
    expect(findJob(state, farmer.jobId!)!.target).toBe(bedB.id);
    expect(state.jobs.map((j) => j.status)).toEqual(['inProgress', 'queued']);
  });

  it('skips an unreachable job, which stays queued', () => {
    const { state, bedA, farmer } = setup();
    wallOff(state, 30, 3);
    enqueue(state, { type: 'placeBed', x: 30, y: 3, w: 1, h: 1 });
    step(state);
    const walled = getStructureAt(state.map, 30, 3)!;
    enqueue(state, { type: 'orderDig', bedId: walled.id });
    dig(state, bedA);
    step(state);
    const [stuck, ok] = state.jobs;
    expect(stuck).toMatchObject({ target: walled.id, status: 'queued' });
    expect(isJobReachable(state, stuck!)).toBe(false);
    expect(ok).toMatchObject({ target: bedA.id, status: 'inProgress' });
    expect(isJobReachable(state, ok!)).toBe(true);
    expect(findJob(state, farmer.jobId!)).toBe(ok);
  });

  it('stays idle in place with nothing reachable, and picks up a new order on the next step', () => {
    const { state, bedA, door, farmer } = setup();
    wallOff(state, 30, 3);
    enqueue(state, { type: 'placeBed', x: 30, y: 3, w: 1, h: 1 });
    step(state);
    enqueue(state, { type: 'orderDig', bedId: getStructureAt(state.map, 30, 3)!.id });
    steps(state, 25);
    expect(farmer).toMatchObject({ x: door.x, y: door.y, activity: 'idle', jobId: null });
    dig(state, bedA);
    step(state);
    expect(farmer.activity).toBe('walking');
  });

  it('after completing a job the farmer takes the next one', () => {
    const { state, bedA, bedB, farmer } = setup();
    dig(state, bedA);
    dig(state, bedB);
    stepUntil(state, () => bedA.bed === 'dug');
    expect(farmer.activity).toBe('idle');
    step(state);
    expect(farmer.activity).toBe('walking');
    expect(findJob(state, farmer.jobId!)!.target).toBe(bedB.id);
  });
});

describe('work hours', () => {
  it('at 20:00 stops, keeps the job and its progress, and goes home; at 06:00 resumes', () => {
    const { state, bedB, door, farmer } = setup();
    dig(state, bedB);
    stepUntil(state, () => farmer.activity === 'working');
    steps(state, 50);
    const job = state.jobs[0]!;
    state.clock.minute = 20 * 60 - 1; // jump to 19:59
    step(state); // 20:00
    expect(farmer.activity).toBe('goingHome');
    stepUntil(state, () => farmer.activity === 'home');
    expect({ x: farmer.x, y: farmer.y }).toEqual(door);
    expect(job).toMatchObject({ status: 'inProgress', workDone: 50 });
    expect(farmer.jobId).toBe(job.id);

    stepUntil(state, () => state.clock.minute === 6 * 60 - 1);
    expect(farmer.activity).toBe('home');
    expect(job.workDone).toBe(50);
    step(state); // 06:00
    expect(farmer.activity).toBe('walking');
    expect(farmer.jobId).toBe(job.id);
    stepUntil(state, () => farmer.activity === 'working');
    step(state);
    expect(job.workDone).toBe(51);
  });

  it('a job ordered at 22:00 is not worked until 06:00', () => {
    const { state, bedA, farmer } = setup();
    state.clock.minute = 22 * 60 - 1;
    step(state); // 22:00: farmer is at the door, goes straight in
    expect(farmer.activity).toBe('home');
    dig(state, bedA);
    stepUntil(state, () => state.clock.minute === 6 * 60 - 1);
    expect(state.jobs[0]).toMatchObject({ status: 'queued', workDone: 0 });
    expect(farmer.activity).toBe('home');
    step(state); // 06:00
    expect(farmer.activity).toBe('walking');
    expect(state.jobs[0]!.status).toBe('inProgress');
  });
});
