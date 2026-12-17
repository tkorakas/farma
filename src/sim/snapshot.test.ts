import { describe, expect, it } from 'vitest';
import { deserialize, SAVE_VERSION, SaveError, serialize } from './snapshot';
import { createGame, enqueue, type GameState } from './state';
import { step, applyCommands } from './step';
import { getStructureAt } from './map';
import { addItems } from './inventory';
import { findStorage } from './transfers';
import { nextFloat } from './rng';
import { PLANTS } from '../plants';
import { newPlant } from './lifecycle';

function run(state: GameState, steps: number): void {
  for (let i = 0; i < steps; i++) {
    applyCommands(state);
    step(state);
  }
}

/** A game that has run a while, with a new bed, a dug bed, crops, and jobs in progress. */
function busyGame(): GameState {
  const state = createGame(7);
  addItems(findStorage(state)!.inventory!, 'wheatSeeds', 20);
  const bed = getStructureAt(state.map, 13, 7)!;
  enqueue(state, { type: 'setSpeed', speed: 2 });
  enqueue(state, { type: 'placeBed', x: 20, y: 10, w: 2, h: 2 });
  enqueue(state, { type: 'orderDig', bedId: bed.id });
  enqueue(state, { type: 'orderFetch', fromSlot: 0 });
  run(state, 400);
  for (let i = 0; i < 5; i++) nextFloat(state.rng);
  enqueue(state, { type: 'orderDig', bedId: getStructureAt(state.map, 13, 11)!.id });
  run(state, 30);
  enqueue(state, { type: 'togglePause' }); // left in the queue
  return state;
}

const roundTrip = (s: GameState) => deserialize(serialize(s));

describe('snapshot', () => {
  it('round trips a busy game exactly', () => {
    const state = busyGame();
    expect(state.jobs.length).toBeGreaterThan(0);
    expect(state.commandQueue).toHaveLength(1);
    const copy = roundTrip(state);
    expect(copy).toEqual(state);
    expect(copy.map.terrain).toBeInstanceOf(Uint8Array);
    expect(copy.map.structureId).toBeInstanceOf(Int32Array);
  });

  it('a restored game and the original have the same future', () => {
    const state = busyGame();
    const copy = roundTrip(state);
    for (const s of [state, copy]) {
      enqueue(s, { type: 'setSpeed', speed: 4 }); // unpauses after the queued toggle
      enqueue(s, { type: 'placeBed', x: 25, y: 4, w: 1, h: 3 });
      enqueue(s, { type: 'orderDig', bedId: getStructureAt(s.map, 20, 10)!.id });
      run(s, 1500);
    }
    expect(copy).toEqual(state);
    expect(state.clock.day).toBeGreaterThan(1);
  });

  it('refuses a newer version', () => {
    const data = JSON.parse(serialize(createGame()));
    data.version = SAVE_VERSION + 1;
    expect(() => deserialize(JSON.stringify(data))).toThrowError(expect.objectContaining({ reason: 'newer-version' }));
  });

  it('refuses an unknown version', () => {
    for (const version of [0, -1]) {
      const data = JSON.parse(serialize(createGame()));
      data.version = version;
      expect(() => deserialize(JSON.stringify(data))).toThrowError(expect.objectContaining({ reason: 'unknown-version' }));
    }
  });

  it('refuses text that is not JSON, or has no state', () => {
    for (const text of ['', 'not json', '[]', '{"version":1}', '{"state":{}}', 'null']) {
      expect(() => deserialize(text)).toThrow(SaveError);
      expect(() => deserialize(text)).toThrowError(expect.objectContaining({ reason: 'corrupt' }));
    }
  });

  it('refuses a missing or wrong field', () => {
    type Raw = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
    const mutations: ((s: Raw) => void)[] = [
      (s) => delete s.clock,
      (s) => delete s.rng,
      (s) => (s.map.terrain = s.map.terrain.slice(1)),
      (s) => (s.farmers = []),
      (s) => (s.jobs = 'none'),
      (s) => (s.clock.minute = 5000),
      (s) => (s.map.structures[3].crops = []),
    ];
    for (const mutate of mutations) {
      const data = JSON.parse(serialize(busyGame()));
      mutate(data.state);
      expect(() => deserialize(JSON.stringify(data))).toThrowError(expect.objectContaining({ reason: 'corrupt' }));
    }
  });

  it('pins the serialized shape of a fresh game: change it only with a SAVE_VERSION bump and a migration', () => {
    const data = JSON.parse(serialize(createGame(1)));
    const shape = (v: unknown): unknown =>
      Array.isArray(v)
        ? v.length === 0
          ? []
          : [shape(v[0])]
        : v && typeof v === 'object'
          ? Object.fromEntries(Object.entries(v).map(([k, x]) => [/^\d+$/.test(k) ? '#' : k, shape(x)]))
          : typeof v;
    expect({ version: SAVE_VERSION, shape: shape(data) }).toMatchSnapshot();
  });

  it('round trips planted tiles with their growth', () => {
    const state = createGame(3);
    const bed = getStructureAt(state.map, 13, 7)!;
    bed.bed = 'dug';
    bed.crops![0] = { ...newPlant(PLANTS.tomato, 5), grown: 900, stalled: 12 };
    bed.crops![1] = { ...newPlant(PLANTS.wheat, 0), dead: true };
    const copy = roundTrip(state);
    expect(copy).toEqual(state);
    expect(copy.map.structures[bed.id]!.crops![0]).toMatchObject({ species: 'tomato', grown: 900, stalled: 12 });
  });

  it('refuses a plant with a missing field or an unknown species', () => {
    for (const mutate of [
      (p: Record<string, unknown>) => delete p.grown,
      (p: Record<string, unknown>) => (p.species = 'turnip'),
      (p: Record<string, unknown>) => (p.dead = 'no'),
    ]) {
      const state = createGame(3);
      const bed = getStructureAt(state.map, 13, 7)!;
      bed.crops![0] = newPlant(PLANTS.wheat, 0);
      const data = JSON.parse(serialize(state));
      mutate(data.state.map.structures[bed.id].crops[0]);
      expect(() => deserialize(JSON.stringify(data))).toThrowError(expect.objectContaining({ reason: 'corrupt' }));
    }
  });

  it('migrates a version 1 save: planted crops become fresh plants', () => {
    const state = createGame(3);
    const bed = getStructureAt(state.map, 13, 7)!;
    bed.bed = 'dug';
    bed.crops![0] = newPlant(PLANTS.wheat, 0);
    state.tick = 321;
    const data = JSON.parse(serialize(state));
    // The old shape: a planted tile was just `{ crop }`.
    data.version = 1;
    const crops = data.state.map.structures[bed.id].crops as unknown[];
    crops[0] = { crop: 'wheat' };
    crops[1] = { crop: 'tomato' };
    crops[2] = { crop: 'turnip' }; // unknown species: the tile is emptied, not a crash
    const loaded = deserialize(JSON.stringify(data));
    const tiles = loaded.map.structures[bed.id]!.crops!;
    expect(tiles[0]).toEqual({ species: 'wheat', grown: 0, wateredAt: 321, harvestsLeft: 1, stalled: 0, dead: false });
    expect(tiles[1]).toMatchObject({ species: 'tomato', grown: 0, wateredAt: 321, harvestsLeft: 3 });
    expect(tiles[2]).toBeNull();
    expect(tiles[3]).toBeNull();
  });
});
