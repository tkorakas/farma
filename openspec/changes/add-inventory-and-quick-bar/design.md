# Design

## Context

See proposal.md for why. Current state that shapes the approach:

- The sim (`src/sim`) is plain, serializable data advanced by `step()`. The player changes it only
  through `Command`s, which are applied at the start of a step, while paused too.
- `Job` is `{ id, type, target, status, workDone, createdTick }`, where `target` is a structure id.
  Behaviour per type lives in `JOB_HANDLERS` (`workRequired`, `workSpots`, `isValid`, `complete`).
  `updateFarmers` drops invalid jobs each step, and `removeJob` handles both done and cancelled jobs.
- `Structure` already carries optional kind-specific data (`bed?: BedState`).
- The farmhouse is solid. The farmer reaches it at `doorTile(house)`, the tile below its centre.
- UI is Preact. Components read through `useGame(game, selector)` and write through
  `game.send(command)`. Clicking the canvas calls `game.select(tile)`, and `TilePanel` renders from
  `game.selected`. The build toolbar sits at the bottom centre.

## Goals / Non-Goals

**Goals:**
- One inventory data type, used for both storage and the pack, so later storage buildings,
  troughs and the stand reuse it.
- Reservations that can't drift out of sync with the job queue.
- UI that reads sim state and sends commands only, with the brush kept outside the sim.

**Non-Goals:**
- Exposing a general "move item from inventory A to B" job. Fetch and store are the two
  farmhouse-to-pack transfers. A general hauling job comes with more storage buildings.
- Rendering carried items on the farmer sprite.

## Decisions

### Item catalog as static data
`src/sim/items.ts` exports `ItemType` (a string union) and `ITEMS: Record<ItemType, { name,
stackLimit, usable }>`. Initial entries: wheat seeds, tomato seeds and fertilizer (usable), and
eggs (stored only, so the "usable only" rule has something to apply to). Stack limits go in
`tuning.ts`.
*Alternative:* items as structures or entities with ids. Rejected: stacks of identical goods don't
need identity, and plain counts serialize cheaply.

### Inventory = fixed array of nullable stacks
```ts
type Stack = { item: ItemType; qty: number };
interface Inventory { slots: (Stack | null)[] }   // length = capacity
```
Pure helpers in `src/sim/inventory.ts` cover free slots, how much fits, adding (merging into
existing stacks of the same item, then filling empty slots), and removing from a slot. Each
returns whether it succeeded, and none partially applies when it fails.
*Alternative:* a count map `{ item: qty }` with a unit capacity. Rejected: the agreed model is
slot-based ("18 / 30 slots"), and the quick bar is inherently slots.

### Where inventories live
- The farmhouse gets `inventory?: Inventory` on `Structure`, following the `bed?` pattern. It is
  created in `generateStartingLayout` with the capacity from a per-kind table in `tuning.ts`
  (farmhouse 30). Finding storage means looking up structures that have an inventory, so a later
  barn needs no special case.
- The farmer gets `pack: Inventory` (10 slots).

### Jobs carry a details payload
`Job` gains an optional `details` field, a union keyed by job type:
```ts
fetch: { item: ItemType; qty: number; fromSlot: number; toSlot: number }
store: { fromSlot: number }
```
`target` stays the farmhouse's structure id, so `workSpots` returns `[doorTile(house)]` and the
existing reachability and progress-bar code works unchanged. Dig jobs have no details.
*Alternative:* encode the details in separate job types per item. Rejected, because it multiplies
job types.

### Reservations are derived, not stored
Nothing stores "reserved" counts. They are computed from `state.jobs`:
- available in a storage slot = `qty` minus the sum of `qty` over fetch jobs with that `fromSlot`
- a pack slot is pending if a fetch has it as `toSlot`, or a store has it as `fromSlot`
- storage room for a store = what fits after the queued fetches into the pack and other queued
  stores are counted

Because cancelling or completing a job removes it from the queue, its reservations disappear
with it. No release step can be forgotten.
*Alternative:* explicit reserved counters on stacks. Rejected: they need careful release on
cancel, invalidation and completion, and cause drift bugs.

### Order validation at command time, re-check at completion
- `orderFetch { fromSlot }` is accepted when the storage slot holds a usable item with available
  quantity greater than 0 and the pack has a free, non-pending slot. qty = min(available,
  stackLimit), and toSlot = the first free, non-pending pack slot.
- `orderStore { packSlot }` is accepted when the slot holds a stack, is not pending, and storage
  can take the whole stack after reservations.
- `isValid` re-checks the source still has the items. `complete` applies the transfer all or
  nothing. If it can't be applied, it does nothing and the job is removed, so items stay where they
  were. Invalid jobs are already dropped by `updateFarmers`.
- Work time: a short fixed load or unload (`TRANSFER_MINUTES`, about 5) once at the door.

### Fetch never merges into an existing pack stack
A fetch always fills an empty pack slot. This keeps "one order = one bar slot", so the pending
indicator has a clear place to show.
*Trade-off:* two half-stacks of wheat seeds can take two pack slots. That's acceptable for now.

### Selection: keep tile selection
`game.selected` stays a tile. `StorageWindow` renders when the structure under the selected tile
has an inventory, so any farmhouse tile opens it, and Escape or close deselects as today. The tile
panel still shows next to it. This avoids refactoring selection for one building type.

### Brush is UI state on `Game`
`game.activeSlot: number | null`, plus `setActiveSlot()` and `notify()`, like `tool` and `jobsOpen`.
It isn't sim state: it affects nothing until a later change turns brush clicks into commands. If
the selected pack slot becomes empty, the bar shows no active slot. The value is kept, but is
ignored while the slot is empty.

### Layout
The quick bar takes the bottom centre (10 square slots with an item label, quantity and pending
marker). The build toolbar moves to the bottom left. The storage window is a centred panel with a
slot grid. Clicking a usable stack orders a fetch. Stored-only goods are shown dimmed and do
nothing. Right-clicking a pack slot orders a store, and left-clicking selects it as the brush.

## Risks / Trade-offs

- [No item source yet, so the feature is empty in normal play] → Sim tests seed inventories
  directly, and a dev-only console hook (`game.debugGive(item, qty)` in dev builds) puts items in
  the farmhouse for manual testing. It is not shipped as game behaviour.
- [Slot indexes in jobs can go stale if slots are ever compacted or sorted] → Never reorder slots
  in this change. Any later sort feature must cancel or remap pending jobs.
- [The farmer leaves current work to fetch, because the queue is FIFO] → Accepted. Same rule as
  every other job, and priorities are a later change.
- [Right-click on bar slots conflicts with right-click to cancel a tool on the canvas] → The bar
  is HTML, so canvas handlers never see these events. Call `preventDefault` to suppress the
  browser menu.
