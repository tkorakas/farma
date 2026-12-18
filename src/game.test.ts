import { afterEach, describe, expect, it, vi } from 'vitest';
import { AUTOSAVE_DEBOUNCE_MS, AUTOSAVE_MAX_WAIT_MS, Game } from './game';
import { PENDING_AUTOSAVE_KEY, type KeyValueStorage } from './persistence/pending';
import { GAME_SAVE_ID, MemoryStore, type SaveRecord, type SaveStore } from './persistence/store';
import { msPerStep } from './sim/loop';
import { TILE_SIZE } from './render/camera';
import { getStructureAt } from './sim/map';
import { deserialize, SAVE_VERSION, serialize } from './sim/snapshot';
import { createGame } from './sim/state';

function failingStore(): SaveStore {
  const fail = () => Promise.reject(new Error('storage is full'));
  return { list: fail, get: fail, put: fail, delete: fail };
}

/** Runs the game's loop for `minutes` sim steps, giving each exactly the real time it costs. */
function play(game: Game, minutes: number): void {
  for (let i = 0; i < minutes; i++) game.loop.frame(msPerStep(game.state));
}

const flush = () => new Promise((r) => setTimeout(r, 0));
const onLeave = (game: Game) => (game as unknown as { onLeave(): void }).onLeave();

const saved = async (store: SaveStore) => {
  const record = await store.get(GAME_SAVE_ID);
  return record ? deserialize(record.data) : null;
};

describe('the one save', () => {
  it('a game has a single save that every save replaces', async () => {
    const store = new MemoryStore();
    const game = new Game(store);
    expect(await game.savedGame()).toBeNull();
    await game.autosave();
    game.send({ type: 'setSpeed', speed: 1 });
    play(game, 50);
    await game.autosave();
    expect(await store.list()).toHaveLength(1);
    expect(await game.savedGame()).toMatchObject({ id: GAME_SAVE_ID, day: 1, version: SAVE_VERSION });
    expect((await saved(store))!.clock.minute).toBe(game.state.clock.minute);
  });

  it('autosaves on a new day into that save', async () => {
    const store = new MemoryStore();
    const game = new Game(store);
    game.send({ type: 'setSpeed', speed: 1 });
    play(game, 24 * 60);
    await flush();
    expect(await store.list()).toHaveLength(1);
    expect((await game.savedGame())!.day).toBe(2);
    expect((await saved(store))!.clock.day).toBe(2);

    play(game, 24 * 60);
    await flush();
    expect(await store.list()).toHaveLength(1);
    expect((await game.savedGame())!.day).toBe(3);
  });

  it('writes land in order even when an earlier one is slow', async () => {
    const inner = new MemoryStore();
    let first = true;
    const slow: SaveStore = {
      list: () => inner.list(),
      get: (id) => inner.get(id),
      delete: (id) => inner.delete(id),
      async put(r: SaveRecord) {
        if (first) {
          first = false;
          await new Promise((res) => setTimeout(res, 20));
        }
        return inner.put(r);
      },
    };
    const game = new Game(slow);
    const a = game.autosave();
    game.send({ type: 'setSpeed', speed: 1 });
    play(game, 100);
    const b = game.autosave();
    await Promise.all([a, b]);
    expect((await saved(inner))!.clock.minute).toBe(6 * 60 + 100);
  });
});

describe('Game loading', () => {
  it('replaces the state, pauses at the saved speed and drops UI state', async () => {
    const store = new MemoryStore();
    const game = new Game(store);
    game.send({ type: 'placeBed', x: 20, y: 10, w: 2, h: 2 });
    game.send({ type: 'orderDig', bedId: getStructureAt(game.state.map, 14, 7)!.id });
    game.send({ type: 'setSpeed', speed: 2 });
    play(game, 30);
    expect(game.state.jobs.length).toBe(1);
    const savedMinute = game.state.clock.minute;
    await game.autosave();

    game.select({ x: 1, y: 1 });
    game.setTool('bed');
    game.send({ type: 'setSpeed', speed: 4 });
    play(game, 50);
    game.menuOpen = true;
    const before = game.state;

    expect(await game.load()).toBe(true);
    expect(game.state).not.toBe(before);
    expect(game.loop.state).toBe(game.state);
    expect(game.state.clock).toMatchObject({ paused: true, speed: 2, minute: savedMinute });
    expect(game.state.jobs).toHaveLength(1);
    expect(getStructureAt(game.state.map, 20, 10)?.kind).toBe('bed');
    expect(game.selected).toBeNull();
    expect(game.tool).toBe('select');
    expect(game.menuOpen).toBe(false);
    game.send({ type: 'togglePause' });
    game.loop.frame(msPerStep(game.state));
    expect(game.state.clock.minute).toBe(savedMinute + 1);
  });

  it('new game starts fresh on day 1 at 06:00, paused', () => {
    const game = new Game(new MemoryStore());
    game.send({ type: 'setSpeed', speed: 1 });
    play(game, 100);
    game.newGame();
    expect(game.state.clock).toMatchObject({ day: 1, minute: 6 * 60, paused: true });
  });

  it('with no save, load tells the player and changes nothing', async () => {
    const game = new Game(new MemoryStore());
    const state = game.state;
    expect(await game.load()).toBe(false);
    expect(game.state).toBe(state);
    expect(game.menuMessage).toMatch(/no saved game/);
  });

  it.each([
    ['newer version', JSON.stringify({ version: 99, state: {} }), /newer version/],
    ['corrupt data', '{"version":1,"state":{}}', /unreadable/],
    ['not JSON', 'not json', /unreadable/],
  ])('refuses a save with %s and leaves the running game untouched', async (_name, data, message) => {
    const store = new MemoryStore();
    const game = new Game(store);
    game.send({ type: 'setSpeed', speed: 1 });
    play(game, 10);
    const state = game.state;
    const snapshot = serialize(state);
    await store.put({ meta: { id: GAME_SAVE_ID, day: 1, savedAt: 1, version: 1 }, data });

    expect(await game.load()).toBe(false);
    expect(game.state).toBe(state);
    expect(serialize(game.state)).toBe(snapshot);
    expect(game.state.clock.paused).toBe(false);
    expect(game.menuMessage).toMatch(message);
  });
});

describe('Game with failing storage', () => {
  it('reports and keeps running when saving, reading or loading fails', async () => {
    const game = new Game(failingStore());
    game.send({ type: 'setSpeed', speed: 1 });
    play(game, 24 * 60); // the autosave fails at the new day
    await flush();
    expect(game.state.clock.day).toBe(2);
    expect(game.notice?.text).toMatch(/Saving failed: storage is full/);

    const state = game.state;
    const snapshot = serialize(state);
    expect(await game.autosave()).toBe(false);
    expect(await game.savedGame()).toBeNull();
    expect(await game.load()).toBe(false);
    expect(game.state).toBe(state);
    expect(serialize(game.state)).toBe(snapshot);

    const minuteBefore = game.state.clock.minute;
    play(game, 10);
    expect(game.state.clock.minute).toBe(minuteBefore + 10);
  });
});

describe('a fresh game', () => {
  it('serializes the same through Game as directly', () => {
    expect(serialize(new Game(new MemoryStore()).state)).toBe(serialize(createGame(1)));
  });
});

describe('Game autosave after actions', () => {
  afterEach(() => vi.useRealTimers());

  it('batches a burst of commands into one save after the debounce', async () => {
    vi.useFakeTimers();
    const store = new MemoryStore();
    const put = vi.spyOn(store, 'put');
    const game = new Game(store);
    for (let i = 0; i < 5; i++) {
      game.send({ type: 'placeBed', x: 20 + i * 2, y: 10, w: 1, h: 1 });
      await vi.advanceTimersByTimeAsync(AUTOSAVE_DEBOUNCE_MS - 100);
    }
    expect(put).not.toHaveBeenCalled();
    game.loop.frame(0); // the commands apply
    await vi.advanceTimersByTimeAsync(AUTOSAVE_DEBOUNCE_MS);
    expect(put).toHaveBeenCalledTimes(1);
    const state = (await saved(store))!;
    expect(Object.values(state.map.structures).filter((s) => s.kind === 'bed')).toHaveLength(2 + 5);
  });

  it('still saves during a long stream of commands', async () => {
    vi.useFakeTimers();
    const store = new MemoryStore();
    const put = vi.spyOn(store, 'put');
    const game = new Game(store);
    for (let t = 0; t < AUTOSAVE_MAX_WAIT_MS + 500; t += 500) {
      game.send({ type: 'togglePause' });
      await vi.advanceTimersByTimeAsync(500);
    }
    expect(put).toHaveBeenCalledTimes(1);
  });

  it('flushAutosave saves immediately, as on page hide', async () => {
    const store = new MemoryStore();
    const game = new Game(store);
    game.send({ type: 'placeBed', x: 20, y: 10, w: 1, h: 1 });
    game.loop.frame(0);
    game.flushAutosave();
    await flush();
    expect(await saved(store)).not.toBeNull();
  });

  it('does not save while held, so the startup menu cannot overwrite the real save', async () => {
    vi.useFakeTimers();
    const store = new MemoryStore();
    await new Game(store).autosave();
    const before = (await store.get(GAME_SAVE_ID))!.data;

    const game = new Game(store);
    game.holdAutosave = true;
    game.setMenuOpen(true);
    game.send({ type: 'setSpeed', speed: 4 });
    game.flushAutosave();
    await vi.advanceTimersByTimeAsync(AUTOSAVE_MAX_WAIT_MS * 2);
    expect((await store.get(GAME_SAVE_ID))!.data).toBe(before);

    game.setMenuOpen(false); // the player chose to play this game
    game.send({ type: 'setSpeed', speed: 2 });
    await vi.advanceTimersByTimeAsync(AUTOSAVE_DEBOUNCE_MS + 10);
    expect((await store.get(GAME_SAVE_ID))!.data).not.toBe(before);
  });

  it('reports a broken store once, not after every command', async () => {
    vi.useFakeTimers();
    const game = new Game(failingStore());
    game.send({ type: 'togglePause' });
    await vi.advanceTimersByTimeAsync(AUTOSAVE_DEBOUNCE_MS + 10);
    expect(game.notice?.text).toMatch(/Saving failed/);
    game.clearNotice();
    game.send({ type: 'togglePause' });
    await vi.advanceTimersByTimeAsync(AUTOSAVE_DEBOUNCE_MS + 10);
    expect(game.notice).toBeNull();
  });
});

describe('saving when the page closes', () => {
  const fakeStorage = (): KeyValueStorage & { map: Map<string, string> } => {
    const map = new Map<string, string>();
    return {
      map,
      getItem: (k) => map.get(k) ?? null,
      setItem: (k, v) => void map.set(k, v),
      removeItem: (k) => void map.delete(k),
    };
  };

  it('stashes synchronously when the store write may be cut off, and a later startup recovers it', async () => {
    const stash = fakeStorage();
    const closing = new Game(new MemoryStore(), 1, stash); // its store write never lands in the next session
    closing.send({ type: 'placeBed', x: 20, y: 10, w: 2, h: 2 });
    closing.loop.frame(0);
    onLeave(closing);
    expect(stash.map.has(PENDING_AUTOSAVE_KEY)).toBe(true); // there before any promise settles

    const store = new MemoryStore();
    await new Game(store, 1, stash).recoverPendingAutosave();
    expect(getStructureAt((await saved(store))!.map, 20, 10)?.kind).toBe('bed');
    expect(stash.map.has(PENDING_AUTOSAVE_KEY)).toBe(false);
  });

  it('keeps a newer save already in the store over an older stash', async () => {
    const stash = fakeStorage();
    const old = new Game(new MemoryStore(), 1, stash);
    onLeave(old);
    const stale = stash.map.get(PENDING_AUTOSAVE_KEY)!.replace(/"savedAt":\d+/, '"savedAt":1');
    await flush();
    stash.map.set(PENDING_AUTOSAVE_KEY, stale);

    const store = new MemoryStore();
    await new Game(store, 1, fakeStorage()).autosave();
    const before = await store.get(GAME_SAVE_ID);
    await new Game(store, 1, stash).recoverPendingAutosave();
    expect(await store.get(GAME_SAVE_ID)).toEqual(before);
    expect(stash.map.has(PENDING_AUTOSAVE_KEY)).toBe(false);
  });

  it('drops the stash once the real write lands', async () => {
    const stash = fakeStorage();
    const game = new Game(new MemoryStore(), 1, stash);
    onLeave(game);
    await flush();
    expect(stash.map.has(PENDING_AUTOSAVE_KEY)).toBe(false);
  });

  it('ignores junk in the stash and does not stash while held', async () => {
    const stash = fakeStorage();
    stash.map.set(PENDING_AUTOSAVE_KEY, 'junk');
    const store = new MemoryStore();
    const game = new Game(store, 1, stash);
    await game.recoverPendingAutosave();
    expect(await store.list()).toEqual([]);

    stash.map.clear();
    game.holdAutosave = true;
    onLeave(game);
    expect(stash.map.size).toBe(0);
  });
});

describe('the knowledge book', () => {
  it('toggles open and closed without touching the clock or the save', () => {
    const game = new Game(new MemoryStore());
    game.send({ type: 'setSpeed', speed: 1 });
    expect(game.bookOpen).toBe(false);
    game.toggleBook();
    expect(game.bookOpen).toBe(true);
    const minute = game.state.clock.minute;
    play(game, 30);
    expect(game.state.clock.paused).toBe(false);
    expect(game.state.clock.minute).toBe(minute + 30);
    game.toggleBook();
    expect(game.bookOpen).toBe(false);
  });
});

describe('the bed size label', () => {
  /** A game with a camera at the origin and 1:1 zoom, so screen px = world px. */
  function withCamera(zoom = 1) {
    const game = new Game(new MemoryStore());
    (game as unknown as { cameraController: unknown }).cameraController = { camera: { x: 0, y: 0, zoom }, setTool() {} };
    const tool = (game as unknown as { bedTool: { start(x: number, y: number): void; move(x: number, y: number): void; end(x: number, y: number): void } }).bedTool;
    return { game, tool };
  }
  const at = (tile: number) => tile * TILE_SIZE + TILE_SIZE / 2;

  it('shows W×H above the top-right corner while dragging, and nothing otherwise', () => {
    const { game, tool } = withCamera();
    game.setTool('bed');
    expect(game.bedPreviewLabel()).toBeNull(); // hovering only
    tool.start(at(20), at(3));
    tool.move(at(23), at(5));
    expect(game.bedPreviewLabel()).toEqual({ text: '4×3', x: 24 * TILE_SIZE, y: 3 * TILE_SIZE });
    tool.move(at(18), at(3)); // dragged left of the anchor
    expect(game.bedPreviewLabel()).toEqual({ text: '3×1', x: 21 * TILE_SIZE, y: 3 * TILE_SIZE });
    tool.end(at(18), at(3));
    expect(game.bedPreviewLabel()).toBeNull();
  });

  it('follows the zoom', () => {
    const { game, tool } = withCamera(2);
    game.setTool('bed');
    tool.start(at(5) * 2, at(5) * 2);
    expect(game.bedPreviewLabel()).toEqual({ text: '1×1', x: 6 * TILE_SIZE * 2, y: 5 * TILE_SIZE * 2 });
  });

  it('shows for invalid previews too, and not with other tools', () => {
    const { game, tool } = withCamera();
    game.setTool('bed');
    tool.start(at(14), at(7)); // on a starting bed
    tool.move(at(15), at(7));
    expect(game.bedPreviewLabel()?.text).toBe('2×1');
    game.setTool('select');
    expect(game.bedPreviewLabel()).toBeNull();
  });
});

describe('removing a bed from the tile panel', () => {
  /** A paused game with a 2×2 bed at (20,3), selected. */
  function withBed(dug: boolean) {
    const game = new Game(new MemoryStore());
    game.send({ type: 'placeBed', x: 20, y: 3, w: 2, h: 2 });
    play(game, 1);
    const bed = getStructureAt(game.state.map, 20, 3)!;
    if (dug) bed.bed = 'dug';
    game.select({ x: 20, y: 3 });
    return { game, bed };
  }

  it('removes an untilled bed on the first press', () => {
    const { game, bed } = withBed(false);
    game.pressRemoveBed(bed.id);
    expect(game.removeConfirm).toBeNull();
    play(game, 1);
    expect(game.state.map.structures[bed.id]).toBeUndefined();
    expect(game.state.clock.paused).toBe(true);
  });

  it('asks before removing a dug bed, and removes it on the second press', () => {
    const { game, bed } = withBed(true);
    game.pressRemoveBed(bed.id);
    expect(game.removeConfirm).toBe(bed.id);
    play(game, 1);
    expect(game.state.map.structures[bed.id]).toBe(bed);
    game.pressRemoveBed(bed.id);
    expect(game.removeConfirm).toBeNull();
    play(game, 1);
    expect(game.state.map.structures[bed.id]).toBeUndefined();
  });

  it('drops the confirmation when another tile is selected in between', () => {
    const { game, bed } = withBed(true);
    game.pressRemoveBed(bed.id);
    game.select({ x: 25, y: 3 });
    expect(game.removeConfirm).toBeNull();
    game.select({ x: 21, y: 4 });
    game.pressRemoveBed(bed.id); // asks again rather than removing
    play(game, 1);
    expect(game.state.map.structures[bed.id]).toBe(bed);
    expect(game.removeConfirm).toBe(bed.id);
  });

  it('drops the confirmation when the panel closes, the tool changes or a game loads', () => {
    const { game, bed } = withBed(true);
    game.pressRemoveBed(bed.id);
    game.select(null);
    expect(game.removeConfirm).toBeNull();
    game.pressRemoveBed(bed.id);
    game.setTool('bed');
    expect(game.removeConfirm).toBeNull();
    game.pressRemoveBed(bed.id);
    game.newGame();
    expect(game.removeConfirm).toBeNull();
  });
});
