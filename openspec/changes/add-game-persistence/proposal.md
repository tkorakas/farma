# Proposal

## Why

The whole game lives in memory, so closing or reloading the tab loses everything. A management game that
spans many in-game days has to survive that. It also has to be able to move to a server later without
rewriting the game, so storage must sit behind a backend-agnostic interface from the start.

## What Changes

- Serialize the full `GameState` to a versioned, JSON-safe snapshot and back (including the map terrain and RNG, so a loaded game continues exactly where it left off).
- Add an async `SaveStore` interface (list, get, put, delete) that the game depends on, with an in-memory implementation for tests and an IndexedDB implementation as the first real backend.
- Each game has exactly one save, kept up to date automatically: at the start of each in-game day, shortly after the player's commands, and when the page is hidden or closed. There are no manual or named saves.
- Let the player start a new game or continue the saved game through a small game menu. Loading replaces the running game's state and leaves it paused.
- Stamp every save with a format version; a save the game cannot read (newer or unknown version, or corrupt) is refused with a clear message and never crashes the game or overwrites the running game.
- Storage failures (e.g. IndexedDB unavailable) are reported to the player and never interrupt play.

Not in this change: a server backend, accounts, cloud sync or conflict handling, the balance config and headless sim runner (those stay in `add-save-load-and-balance`).

## Capabilities

### New Capabilities
- `persistence`: saving, autosaving and loading the game state through a pluggable storage backend, save versioning, and the menu to start or continue.

### Modified Capabilities

None.

## Impact

- `src/sim`: snapshot serializer/deserializer and save format version (pure, no I/O).
- `src/persistence` (new): `SaveStore` interface, memory and IndexedDB implementations.
- `src/game.ts`: takes a `SaveStore`, saves itself (new day, after commands, on page hide), can replace its state and rebuild views.
- `src/ui`: game menu (new, continue).
- `src/main.ts`: picks the IndexedDB store.
- Dev dependency: `fake-indexeddb` for testing the IndexedDB implementation.
- Overlaps `add-save-load-and-balance`, whose save/load/menu parts move here.
