import type { GameState } from './state';
import { isTerrain, NO_STRUCTURE, Terrain, type FarmMap } from './map';
import { PLANTS } from '../plants';
import { newPlant } from './lifecycle';

/** Bump when the shape of GameState changes, and add a migration from the old version. */
export const SAVE_VERSION = 2;

export type SaveErrorReason = 'newer-version' | 'unknown-version' | 'corrupt';

export class SaveError extends Error {
  constructor(
    readonly reason: SaveErrorReason,
    message: string,
  ) {
    super(message);
    this.name = 'SaveError';
  }
}

/** What the player is told when a save is refused. */
export function saveErrorMessage(error: SaveError): string {
  switch (error.reason) {
    case 'newer-version':
      return 'This save is from a newer version of the game.';
    case 'unknown-version':
      return 'This save uses a format this game does not know.';
    case 'corrupt':
      return 'This save is unreadable.';
  }
}

export interface SaveData {
  version: number;
  state: unknown;
}

/** Upgrades a state from version N to N + 1, keyed by N. */
const MIGRATIONS: Record<number, (state: Record<string, unknown>) => Record<string, unknown>> = {
  // 1 -> 2: planted tiles were `{ crop }`; they become freshly planted plants of that species.
  1: (state) => {
    const tick = isInt(state.tick) ? state.tick : 0;
    const map = state.map;
    if (!isObject(map) || !isObject(map.structures)) return state;
    for (const s of Object.values(map.structures)) {
      if (!isObject(s) || !Array.isArray(s.crops)) continue;
      s.crops = s.crops.map((c: unknown) => {
        if (!isObject(c)) return null;
        const species = typeof c.crop === 'string' && c.crop in PLANTS ? PLANTS[c.crop as keyof typeof PLANTS] : null;
        return species ? newPlant(species, tick) : null;
      });
    }
    return state;
  },
};

/** The state as JSON-safe data. Typed arrays become plain arrays; `structureId` is derived, so it is left out. */
function toJsonSafe(state: GameState): unknown {
  const { map, ...rest } = state;
  const mapData: Record<string, unknown> = { ...map, terrain: Array.from(map.terrain) };
  delete mapData.structureId;
  return { ...rest, map: mapData };
}

/** JSON text of the full game state, stamped with SAVE_VERSION. */
export function serialize(state: GameState): string {
  const data: SaveData = { version: SAVE_VERSION, state: toJsonSafe(state) };
  return JSON.stringify(data);
}

/** Reads and validates save text. Throws SaveError if it cannot be loaded; never returns a partial state. */
export function deserialize(text: string): GameState {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw corrupt('not JSON');
  }
  if (!isObject(data) || typeof data.version !== 'number' || !Number.isInteger(data.version)) throw corrupt('no version');
  let version = data.version;
  if (version > SAVE_VERSION) throw new SaveError('newer-version', `save version ${version} is newer than ${SAVE_VERSION}`);
  if (version < 1) throw new SaveError('unknown-version', `unknown save version ${version}`);
  if (!isObject(data.state)) throw corrupt('no state');
  let state = data.state;
  while (version < SAVE_VERSION) {
    const migrate = MIGRATIONS[version];
    if (!migrate) throw new SaveError('unknown-version', `no migration from version ${version}`);
    state = migrate(state);
    version++;
  }
  return restore(state);
}

function corrupt(why: string): SaveError {
  return new SaveError('corrupt', `corrupt save: ${why}`);
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

const isInt = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v);
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

function need(ok: boolean, why: string): void {
  if (!ok) throw corrupt(why);
}

function checkInventory(inv: unknown, where: string): void {
  need(isObject(inv) && Array.isArray(inv.slots), `${where} inventory`);
  for (const s of (inv as { slots: unknown[] }).slots) {
    need(s === null || (isObject(s) && typeof s.item === 'string' && isInt(s.qty) && s.qty > 0), `${where} slot`);
  }
}

function restore(raw: Record<string, unknown>): GameState {
  need(isInt(raw.tick) && isInt(raw.nextJobId) && isInt(raw.revision), 'counters');

  const clock = raw.clock;
  need(
    isObject(clock) &&
      isInt(clock.day) &&
      isInt(clock.minute) &&
      clock.minute >= 0 &&
      clock.minute < 1440 &&
      (clock.speed === 1 || clock.speed === 2 || clock.speed === 4) &&
      typeof clock.paused === 'boolean',
    'clock',
  );

  need(isObject(raw.rng) && isInt(raw.rng.seed), 'rng');
  need(Array.isArray(raw.commandQueue) && raw.commandQueue.every((c) => isObject(c) && typeof c.type === 'string'), 'commands');

  const map = raw.map;
  need(isObject(map) && isInt(map.width) && isInt(map.height) && map.width > 0 && map.height > 0, 'map size');
  const m = map as Record<string, unknown>;
  const width = m.width as number;
  const height = m.height as number;
  need(Array.isArray(m.terrain) && m.terrain.length === width * height && m.terrain.every((t) => isInt(t) && t >= 0 && t < 256), 'terrain');
  need(isInt(m.nextStructureId) && isObject(m.structures), 'structures');

  const structureId = new Int32Array(width * height).fill(NO_STRUCTURE);
  const structures = m.structures as Record<string, unknown>;
  for (const [key, s] of Object.entries(structures)) {
    need(
      isObject(s) &&
        s.id === Number(key) &&
        typeof s.kind === 'string' &&
        isInt(s.x) &&
        isInt(s.y) &&
        isInt(s.w) &&
        isInt(s.h) &&
        s.w > 0 &&
        s.h > 0 &&
        s.x >= 0 &&
        s.y >= 0 &&
        s.x + s.w <= width &&
        s.y + s.h <= height &&
        typeof s.solid === 'boolean',
      'structure',
    );
    const st = s as Record<string, unknown> & { id: number; x: number; y: number; w: number; h: number; kind: string };
    if (st.kind === 'bed') {
      need(st.bed === 'untilled' || st.bed === 'dug', 'bed state');
      need(Array.isArray(st.crops) && st.crops.length === st.w * st.h, 'bed crops');
      for (const c of st.crops as unknown[]) {
        need(
          c === null ||
            (isObject(c) &&
              typeof c.species === 'string' &&
              c.species in PLANTS &&
              isNum(c.grown) &&
              isNum(c.wateredAt) &&
              isNum(c.harvestsLeft) &&
              isNum(c.stalled) &&
              typeof c.dead === 'boolean'),
          'bed crop',
        );
      }
    }
    if (st.inventory !== undefined) checkInventory(st.inventory, 'structure');
    for (let ty = st.y; ty < st.y + st.h; ty++) {
      for (let tx = st.x; tx < st.x + st.w; tx++) {
        const i = ty * width + tx;
        need(structureId[i] === NO_STRUCTURE, 'overlapping structures');
        structureId[i] = st.id;
      }
    }
  }

  need(Array.isArray(raw.farmers) && raw.farmers.length > 0, 'farmers');
  for (const f of raw.farmers as unknown[]) {
    need(
      isObject(f) &&
        isNum(f.x) &&
        isNum(f.y) &&
        isNum(f.prevX) &&
        isNum(f.prevY) &&
        Array.isArray(f.path) &&
        f.path.every((p) => isObject(p) && isInt(p.x) && isInt(p.y)) &&
        (f.jobId === null || isInt(f.jobId)) &&
        typeof f.activity === 'string' &&
        isObject(f.home) &&
        isInt(f.home.x) &&
        isInt(f.home.y) &&
        isInt(f.scannedRevision) &&
        isInt(f.nextScanTick),
      'farmer',
    );
    checkInventory((f as Record<string, unknown>).pack, 'farmer');
  }

  need(Array.isArray(raw.jobs), 'jobs');
  for (const j of raw.jobs as unknown[]) {
    need(
      isObject(j) &&
        isInt(j.id) &&
        typeof j.type === 'string' &&
        isInt(j.target) &&
        (j.status === 'queued' || j.status === 'inProgress') &&
        isNum(j.workDone) &&
        isInt(j.createdTick) &&
        (j.details === undefined || isObject(j.details)),
      'job',
    );
  }

  const farmMap: FarmMap = {
    width,
    height,
    // A terrain this version does not know (e.g. from a later one) loads as grass.
    terrain: Uint8Array.from(m.terrain as number[], (t) => (isTerrain(t) ? t : Terrain.Grass)),
    structureId,
    structures: structures as FarmMap['structures'],
    nextStructureId: m.nextStructureId as number,
  };
  return { ...(raw as unknown as GameState), map: farmMap };
}
