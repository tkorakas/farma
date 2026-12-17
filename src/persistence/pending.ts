import { GAME_SAVE_ID, type SaveRecord } from './store';

/** The slice of the Storage API used for the unload stash, so tests can pass a fake. */
export type KeyValueStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export const PENDING_AUTOSAVE_KEY = 'farm-pending-autosave';

/** The stashed save, or null if there is none or it is not a record. */
export function readPending(storage: KeyValueStorage): SaveRecord | null {
  try {
    const text = storage.getItem(PENDING_AUTOSAVE_KEY);
    if (!text) return null;
    const r = JSON.parse(text) as SaveRecord;
    const m = r?.meta;
    return m && m.id === GAME_SAVE_ID && typeof m.savedAt === 'number' && typeof r.data === 'string' ? r : null;
  } catch {
    return null;
  }
}

export function clearPending(storage: KeyValueStorage): void {
  try {
    storage.removeItem(PENDING_AUTOSAVE_KEY);
  } catch {
    // Nothing to clear if storage is unavailable.
  }
}
