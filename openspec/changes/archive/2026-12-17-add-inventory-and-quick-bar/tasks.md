# Tasks

## 1. Items and inventories in the sim

- [x] 1.1 Add `sim/items.ts` with `ItemType` and the `ITEMS` catalog (wheat seeds, tomato seeds, fertilizer usable; eggs not usable) and stack limits plus inventory capacities (farmhouse 30, pack 10) and `TRANSFER_MINUTES` (5) in `tuning.ts`, and verify with a unit test that the usable flags match the spec
- [x] 1.2 Implement `sim/inventory.ts` (`Inventory`, `Stack`, create, used/free slot counts, how much fits, add with merge-then-empty-slots, remove from a slot), all or nothing, and verify with unit tests: stack limit respected, merge before empty slots, adding that doesn't fit leaves the inventory unchanged, removing to zero empties the slot
- [x] 1.3 Give the farmhouse an `inventory` (on `Structure`, created in `generateStartingLayout`) and the farmer a `pack`, and verify with tests that a new game has 30 empty farmhouse slots and 10 empty pack slots, and that the state still round-trips through `JSON.stringify`/`parse` (no class instances)

## 2. Transfer jobs and reservations

- [x] 2.1 Add optional typed `details` to `Job` and extend `createJob` to accept them, keeping dig jobs unchanged, and verify that the existing dig tests still pass
- [x] 2.2 Implement the reservation queries derived from `state.jobs` (available quantity per farmhouse slot, pending pack slots, storage room after queued jobs), and verify with unit tests for one and several queued fetches and stores
- [x] 2.3 Add `fetch` and `store` handlers (target = farmhouse, work spot = door tile, `TRANSFER_MINUTES` of work, `isValid` re-checks the source, `complete` applies all or nothing), and verify with unit tests: fetch and store move the right amounts, and a transfer whose source is gone moves nothing and leaves the queue
- [x] 2.4 Add the `orderFetch { fromSlot }` and `orderStore { packSlot }` commands with the refusal rules from the spec, and verify with unit tests: goods that aren't usable are refused, a full pack is refused, already-reserved stock is refused, storage full is refused, cancel releases reservations, and orders apply while paused
- [x] 2.5 Add a sim test that seeds the farmhouse, orders a fetch, steps until the farmer walks to the door and finishes, then orders a store and steps again, ending with the items back in storage. Extend the determinism test to include a fetch at two frame rates

## 3. Storage window and jobs panel

- [x] 3.1 Move the build toolbar to the bottom left (`style.css`), and verify in the browser that it no longer sits at the bottom centre and still works
- [x] 3.2 Build `StorageWindow` (shown while the selected tile's structure has an inventory): slot grid with item, quantity and reserved amount, "N / 30" in use, usable stacks clickable to send `orderFetch`, goods that aren't usable dimmed, close button and Escape deselect. Verify manually with items seeded through the dev hook in 3.4
- [x] 3.3 Show item and quantity for fetch and store jobs in the jobs panel (`jobInfo.ts`), and verify with a unit test of the description text and manually in the panel
- [x] 3.4 Add the dev-only `game.debugGive(item, qty)` console hook (only when `import.meta.env.DEV`, puts items into the farmhouse through a dev command), and verify that it is absent from `pnpm run build` output and works in `pnpm dev`

## 4. Quick bar

- [x] 4.1 Add `activeSlot` and `setActiveSlot()` to `Game` (UI state, cleared when shown on an empty slot), and verify with a unit test of the selection logic as a pure helper (select, toggle off, ignored when empty)
- [x] 4.2 Build `QuickBar` at the bottom centre: 10 slots that mirror the pack with item, quantity, pending marker and active highlight; left-click toggles the active slot; right-click sends `orderStore` and prevents the browser menu. Verify manually: fetch fills a slot after the farmer's trip, pending shows while queued, right-click stores, and selection highlights and clears
- [x] 4.3 Update `README.md` with the storage window, quick bar controls (click and right-click) and the `debugGive` dev hook, and verify that the documented controls work as written

## 5. Integration check

- [x] 5.1 Play-through in `pnpm dev`: seed the farmhouse with `debugGive`, open the storage window, fetch two stacks, cancel one from the jobs panel and check that the stock and pack slot are released, watch the farmer load the other at the door, select it on the bar, store it back with right-click. Confirm that `pnpm test`, `pnpm run lint` and `pnpm run typecheck` pass with no console errors

## Workflow follow-up

- Update `add-chickens-and-storage` so it adds item age and spoilage on top of the `inventory` capability this change creates.
- Archive the change after implementation and review.
