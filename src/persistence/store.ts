/** Describes a save without its data, so listing never parses full saves. */
export interface SaveMeta {
  /** Which game this is the save of. One save per game: today always `GAME_SAVE_ID`. */
  id: string;
  /** In-game day when saved. */
  day: number;
  /** Real time of saving, ms since the epoch. */
  savedAt: number;
  /** Save format version of `data`. */
  version: number;
}

/** `data` is the JSON text from `serialize`. Stores treat it as opaque. */
export interface SaveRecord {
  meta: SaveMeta;
  data: string;
}

/**
 * Where saves live. The game only talks to this, so the browser backend can be replaced
 * (for example by one that calls a server) without touching game code or save data.
 * Every call is async and may reject.
 */
export interface SaveStore {
  /** All saves' metadata, newest `savedAt` first. */
  list(): Promise<SaveMeta[]>;
  get(id: string): Promise<SaveRecord | null>;
  /** Stores a record, replacing any with the same id. */
  put(record: SaveRecord): Promise<void>;
  /** Removes a record. Deleting a missing id is not an error. */
  delete(id: string): Promise<void>;
}

/**
 * The id of the game's save. A game has exactly one save, which every save replaces.
 * If the player can later keep several games, each gets its own id here.
 */
export const GAME_SAVE_ID = 'game';

export function sortNewestFirst(metas: SaveMeta[]): SaveMeta[] {
  return [...metas].sort((a, b) => b.savedAt - a.savedAt);
}

/** Keeps saves in a Map. For tests and as the reference for the contract. */
export class MemoryStore implements SaveStore {
  private readonly records = new Map<string, SaveRecord>();

  async list(): Promise<SaveMeta[]> {
    return sortNewestFirst([...this.records.values()].map((r) => ({ ...r.meta })));
  }

  async get(id: string): Promise<SaveRecord | null> {
    const r = this.records.get(id);
    return r ? { meta: { ...r.meta }, data: r.data } : null;
  }

  async put(record: SaveRecord): Promise<void> {
    this.records.set(record.meta.id, { meta: { ...record.meta }, data: record.data });
  }

  async delete(id: string): Promise<void> {
    this.records.delete(id);
  }
}
