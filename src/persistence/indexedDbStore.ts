import { sortNewestFirst, type SaveMeta, type SaveRecord, type SaveStore } from './store';

const DB_NAME = 'farm-saves';
const STORE_NAME = 'saves';

const request = <T>(req: IDBRequest<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB request failed'));
  });

/**
 * Saves in the browser's IndexedDB: one database, one object store keyed by `meta.id`.
 * The database opens on first use; if opening fails, every call rejects and the next call tries again.
 */
export class IndexedDbStore implements SaveStore {
  private opening: Promise<IDBDatabase> | null = null;

  constructor(private readonly factory: IDBFactory = indexedDB) {}

  private open(): Promise<IDBDatabase> {
    if (this.opening) return this.opening;
    const opening = new Promise<IDBDatabase>((resolve, reject) => {
      let req: IDBOpenDBRequest;
      try {
        req = this.factory.open(DB_NAME, 1);
      } catch (e) {
        reject(e);
        return;
      }
      req.onupgradeneeded = () => {
        req.result.createObjectStore(STORE_NAME, { keyPath: 'meta.id' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error ?? new Error('Could not open IndexedDB'));
      req.onblocked = () => reject(new Error('IndexedDB is blocked'));
    });
    this.opening = opening;
    opening.catch(() => {
      if (this.opening === opening) this.opening = null; // allow a retry
    });
    return opening;
  }

  private async run<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
    const db = await this.open();
    const tx = db.transaction(STORE_NAME, mode);
    const done = new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('IndexedDB transaction failed'));
      tx.onabort = () => reject(tx.error ?? new Error('IndexedDB transaction aborted'));
    });
    const result = await request(action(tx.objectStore(STORE_NAME)));
    await done;
    return result;
  }

  async list(): Promise<SaveMeta[]> {
    const records = await this.run('readonly', (s) => s.getAll() as IDBRequest<SaveRecord[]>);
    return sortNewestFirst(records.map((r) => r.meta));
  }

  async get(id: string): Promise<SaveRecord | null> {
    return (await this.run('readonly', (s) => s.get(id) as IDBRequest<SaveRecord | undefined>)) ?? null;
  }

  async put(record: SaveRecord): Promise<void> {
    await this.run('readwrite', (s) => s.put(record));
  }

  async delete(id: string): Promise<void> {
    await this.run('readwrite', (s) => s.delete(id));
  }
}
