# Tasks

## 1. Snapshot format

- [x] 1.1 Add `src/sim/snapshot.ts` with `SAVE_VERSION`, `serialize(state)` and `deserialize(text)` (terrain as number array, structural validation, typed `SaveError` with `newer-version` / `unknown-version` / `corrupt`); verify with `snapshot.test.ts` covering a round trip on a game with beds, crops, jobs and a non-trivial RNG
- [x] 1.2 Test that a restored game and the original produce identical state after the same steps and commands; verify `pnpm test` passes
- [x] 1.3 Test refusal of a newer version, an unknown version, non-JSON text and a missing field, and a test that pins the serialized shape of a fresh game so a state change prompts a version bump

## 2. Storage interface and backends

- [x] 2.1 Add `src/persistence/store.ts` (`SaveMeta`, `SaveRecord`, `SaveStore`) and `MemoryStore`; verify with a shared contract test suite (put/get/list/delete, overwrite by id, missing id returns null, list sorted newest first)
- [x] 2.2 Add `IndexedDbStore` over the native API and add `fake-indexeddb` as a dev dependency; verify the same contract suite passes against it
- [x] 2.3 Verify a rejecting store (open failure) rejects each call without leaving a half-open state, using a test with a failing backend

## 3. Saving and loading in the game

- [x] 3.1 Give `Game` a `SaveStore` (constructor argument), add `autosave()` (the one save), `savedGame()` and `load()` using the snapshot layer, with queued writes; verify with tests on `MemoryStore` (every save replaces the one save, meta shows the day)
- [x] 3.2 Autosave on the `newDay` event, serializing synchronously and writing asynchronously; verify a test that advancing a day leaves the one save holding the new day, and that a day later it is replaced
- [x] 3.3 Add `loadState(state)` that swaps the state, rebuilds `SimLoop`, `MapView` and farmer views, resets selection, tool, brush and notice, and pauses the clock; verify a test loads over a game with beds and jobs and the clock is paused at the saved speed
- [x] 3.4 Surface storage and load errors as player notices and keep the game running; verify with a failing store test that the sim still steps and the state is unchanged after a refused load

## 4. Menu and wiring

- [x] 4.1 Add a menu panel (New Game, Continue, error text), Continue disabled when there is no save, and no way to name or manage saves; verify by running the app: play, reload the tab, Continue restores the farm
- [x] 4.2 Wire `main.ts` to `IndexedDbStore`, open the menu on startup and from the toolbar; verify in the browser that the save appears after a day passes and survives a reload
- [x] 4.3 Update `docs/DESIGN.md` (save section, milestone 7) and note the storage interface for a future server backend; verify the doc matches the implemented layers

## 5. Autosave on actions

- [x] 5.1 Autosave after commands (debounced, with a maximum wait), on `pagehide` and when the tab is hidden, held while the startup menu is open, and report a broken store once; verify with fake-timer tests and a browser reload right after placing a bed
- [x] 5.2 Stash the autosave synchronously in `localStorage` when the page is hidden (browsers can cut off IndexedDB writes during unload) and recover it at startup; verify with tests and a browser reload less than a second after an action

## 6. One save per game

- [x] 6.1 Remove manual and named saves, the save list and delete: one save id (`GAME_SAVE_ID`), `SaveMeta` without kind or name, `Game.autosave()/savedGame()/load()`, and a menu with only New Game and Continue; verify tests pass and the menu shows no save management
