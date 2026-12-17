import { IDBFactory } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import { IndexedDbStore } from './indexedDbStore';
import { MemoryStore, type SaveRecord, type SaveStore } from './store';

const record = (id: string, savedAt: number, data = `{"id":"${id}"}`): SaveRecord => ({
  meta: { id, day: 3, savedAt, version: 1 },
  data,
});

function contract(name: string, make: () => SaveStore): void {
  describe(`${name} follows the SaveStore contract`, () => {
    it('puts and gets a record', async () => {
      const store = make();
      await store.put(record('autosave', 10));
      expect(await store.get('autosave')).toEqual(record('autosave', 10));
    });

    it('returns null for a missing id', async () => {
      expect(await make().get('nope')).toBeNull();
    });

    it('overwrites by id without duplicating', async () => {
      const store = make();
      await store.put(record('manual:a', 1, 'one'));
      await store.put(record('manual:a', 2, 'two'));
      expect(await store.list()).toHaveLength(1);
      expect((await store.get('manual:a'))!.data).toBe('two');
    });

    it('lists metadata newest first', async () => {
      const store = make();
      await store.put(record('manual:a', 5));
      await store.put(record('autosave', 30));
      await store.put(record('manual:b', 20));
      expect((await store.list()).map((m) => m.id)).toEqual(['autosave', 'manual:b', 'manual:a']);
    });

    it('deletes a record, and deleting a missing one is fine', async () => {
      const store = make();
      await store.put(record('manual:a', 1));
      await store.delete('manual:a');
      await store.delete('manual:a');
      expect(await store.get('manual:a')).toBeNull();
      expect(await store.list()).toEqual([]);
    });
  });
}

contract('MemoryStore', () => new MemoryStore());
contract('IndexedDbStore', () => new IndexedDbStore(new IDBFactory()));

describe('IndexedDbStore failures', () => {
  const failing = (): IDBFactory =>
    ({
      open() {
        const req = {} as IDBOpenDBRequest;
        queueMicrotask(() => {
          Object.defineProperty(req, 'error', { value: new Error('denied') });
          req.onerror?.call(req, new Event('error'));
        });
        return req;
      },
    }) as unknown as IDBFactory;

  it('rejects every call when the database cannot be opened', async () => {
    const store = new IndexedDbStore(failing());
    await expect(store.list()).rejects.toThrow('denied');
    await expect(store.get('x')).rejects.toThrow('denied');
    await expect(store.put(record('x', 1))).rejects.toThrow('denied');
    await expect(store.delete('x')).rejects.toThrow('denied');
  });

  it('rejects when opening throws synchronously', async () => {
    const throwing = {
      open() {
        throw new Error('no storage');
      },
    } as unknown as IDBFactory;
    await expect(new IndexedDbStore(throwing).list()).rejects.toThrow('no storage');
  });

  it('is not left half-open: a later call opens normally once storage works', async () => {
    let healthy = false;
    const real = new IDBFactory();
    const factory = {
      open: (name: string, version?: number) => (healthy ? real.open(name, version) : failing().open(name, version)),
    } as unknown as IDBFactory;
    const store = new IndexedDbStore(factory);
    await expect(store.put(record('a', 1))).rejects.toThrow();
    healthy = true;
    await store.put(record('a', 1));
    expect(await store.get('a')).toEqual(record('a', 1));
  });
});
