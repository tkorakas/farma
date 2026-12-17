# Design

## Context

`GameState` is plain data (clock, map, rng, farmers, jobs, command queue) except `map.terrain`, a `Uint8Array`. Job handlers live in a separate `JOB_HANDLERS` table, so jobs hold no closures. The RNG is one integer in the state. `Game` creates its state in the constructor, and `SimLoop`, `MapView` and the farmer views are built from that state, so loading needs a way to swap state and rebuild those. `step` already emits a `newDay` event. See proposal.md for motivation.

## Goals / Non-Goals

**Goals:**
- A pure, versioned snapshot format, independent of where it is stored.
- A small async storage interface that an IndexedDB backend implements today and an HTTP backend can implement later with no change to game code or save data.

**Non-Goals:**
- The server backend, auth, sync or conflict resolution.
- Delta or incremental saves, compression, or save encryption.
- Replays from the command log (commands stay in the state only because they are part of it).

## Decisions

**Layers.** `sim/snapshot.ts` (state <-> JSON-safe object, pure) is separate from `persistence/` (storage). A server only ever sees an opaque JSON document plus metadata.

```
GameState --serialize--> SaveData{version, state} --put--> SaveStore
                                                            |-- MemoryStore (tests)
                                                            |-- IndexedDbStore (now)
                                                            '-- HttpStore (later)
```

**Snapshot format.** `{ version: number, state: <JSON-safe GameState> }`, with `terrain` stored as a plain number array (1200 tiles, so base64 is not worth it). Whole snapshots, not deltas. Alternative considered: structured clone straight into IndexedDB; rejected because it ties the format to the browser and would not travel to a server.

**Versioning.** `SAVE_VERSION = 1`. `deserialize` takes a table of migrations (empty for now), upgrades older versions step by step, and throws a typed `SaveError` with a reason (`newer-version`, `unknown-version`, `corrupt`) otherwise. Corruption is checked structurally (required fields and types, terrain length matches the map size), not with a schema library.

**Store interface.**
```ts
interface SaveMeta { id: string; day: number; savedAt: number; version: number }
interface SaveRecord { meta: SaveMeta; data: string }  // data = JSON text of SaveData
interface SaveStore {
  list(): Promise<SaveMeta[]>;
  get(id: string): Promise<SaveRecord | null>;
  put(record: SaveRecord): Promise<void>;
  delete(id: string): Promise<void>;
}
```
Everything is async because a server backend must be. `meta` is kept beside the data so listing never parses full saves, and a server can index it. `savedAt` is stamped by the game; a future server can use it for last-write-wins. A game has one save, id `game` (`GAME_SAVE_ID`). The interface still takes an id so that, if the player can later keep several games, each simply gets its own id; a save never has more than one slot per game.

**IndexedDB backend.** One database, one object store `saves` keyed by `meta.id`, no dependency (a thin promise wrapper over the native API). Opening failures reject from each call, so callers handle them in one place. Tested with `fake-indexeddb` against the same contract test suite that runs on `MemoryStore`.

**One save, saved automatically.** There are no manual saves. `Game` saves on the `newDay` event, 1.5 s after the last command (at most 10 s apart during a burst) and when the page is hidden or closed. Each time it serializes synchronously at that moment (so the snapshot is consistent even if more steps run before the write finishes), then writes asynchronously. A failed write becomes a notice (once, until a write succeeds); the sim never awaits storage. Writes are queued so a slow earlier write cannot land after a newer one.

**Loading.** `Game` gets `loadState(state)`, which replaces `state`, recreates `SimLoop`, `MapView` and the farmer views, resets UI selection, tool and notice state, and pauses the clock. Parsing and validation happen before anything is replaced, so a refused load changes nothing. Alternative considered: reload the page with the save id in the URL; rejected as clumsy and it would hide load errors.

**Dependency injection.** `Game` receives a `SaveStore`; `main.ts` builds the IndexedDB one. Tests build a game with `MemoryStore`.

**Page close.** IndexedDB writes can be cut off while a page unloads, so on hide the save is also stashed synchronously in `localStorage` and moved into the store at the next startup if it is newer. Saving is held while the startup menu is open, so a fresh game cannot overwrite the save before the player chooses.

**Menu.** A small preact panel (New Game, Continue), opened from the toolbar and on startup. It is functional UI, not a styled title screen. On startup the menu shows over a fresh paused game; New Game just closes it.

## Risks / Trade-offs

- A state shape change without a version bump makes old saves load wrongly -> structural validation catches missing fields; the task list adds a test that fails when the serialized shape of a fresh game changes, as a prompt to bump the version.
- IndexedDB can be unavailable (private mode, quota) -> every store call can reject; the game reports it and continues.
- Whole-snapshot saves grow with the farm -> at 40x30 tiles the JSON is small; revisit if maps grow.
- Replacing state in a running `Game` can leave stale views -> `loadState` rebuilds them in one place, covered by a test that loads over a game with beds and jobs.
