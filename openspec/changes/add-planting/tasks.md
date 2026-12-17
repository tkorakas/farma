# Tasks

## 1. Crop data in the sim

- [x] 1.1 Add `Crop`, `PlantedCrop` and `crops?: (PlantedCrop | null)[]` on bed structures, fill it with `null` in `placeBed`, add `bedTileIndex` (both directions, matching `footprintTiles` order) and `seedCrop` on `ItemInfo` (wheat seeds → wheat, tomato seeds → tomato), and verify with unit tests: a new bed has every tile empty, the index round-trips for every tile of a 3×2 bed, only seeds have a crop, and state still round-trips through `JSON.stringify`/`parse`

## 2. Plant job, reservations and order

- [x] 2.1 Add `reservedInPackSlot` and free-seed helpers derived from plant jobs, and make `orderStore` refuse a slot with plant reservations. Verify with unit tests: free count with 0, 1 and several plant jobs; store refused while reserved and allowed after cancelling them
- [x] 2.2 Add the pure `plantRefusal(state, bedId, tile, packSlot)` covering not dug, dig ordered, already planted, already ordered, no seeds, slot not holding seeds, and pending store. Verify with one unit test per reason, plus a test that a plantable tile returns null
- [x] 2.3 Add `PlantDetails`, the `plant` job handler (work spot = the tile, `PLANT_MINUTES` = 10 in `tuning.ts`, `isValid` re-checks, `complete` removes one seed and sets the crop all or nothing) and `plantJobFor`. Verify with unit tests: completing plants the crop and leaves 19 of 20 seeds; a job whose seeds are gone leaves the queue with the tile empty
- [x] 2.4 Add the `orderPlant { bedId, tile, packSlot }` command using `plantRefusal`, and verify with unit tests: two orders for the same tile in one step queue one job; an order while paused queues without unpausing; cancelling frees the seed
- [x] 2.5 Add a sim test: fetch wheat seeds, dig a 2×1 bed, plant both tiles with different seed types, step until done. Check both crops and the pack counts. Extend the determinism test with a plant job at two frame rates

## 3. Notices

- [x] 3.1 Add `Game.notice`, `showNotice()` and `clearNotice()`, with Escape clearing a notice before it leaves a tool or deselects. Verify with a unit test of the Escape priority as a pure helper
- [x] 3.2 Build `NoticeView`, positioned next to its tile from the camera each frame: fades after `NOTICE_MS` real time, hover pauses the countdown, clicking the text closes it, and the optional action button sends its command and closes it. Verify the timing logic with a unit test of a pure timer helper, and verify manually while paused, panning and zooming

## 4. Seed brush

- [x] 4.1 Add the pure stroke helpers: tiles on the line between two tiles (Bresenham), and `strokeStep`, which takes the stroke state and a tile and returns whether to order it or the refusal to record, counting the seeds the stroke already used. Verify with unit tests: diagonal and long jumps visit every tile; a revisited tile is ignored; running out after 3 of 5 tiles; non-bed tiles ignored; first refusal kept
- [x] 4.2 Install the brush `DragTool` in `Game` while the tool is select and the active slot holds seeds, and remove it when that stops being true (slot cleared, emptied or switched to fertilizer). The tool sends `orderPlant` per tile, falls back to `select(tile)` on a click that is not on a bed, and raises the notice for the first refusal at the end of the stroke (Dig action only when the bed has no dig job). Verify manually: dragging plants, clicking grass inspects, fertilizer doesn't paint, and middle-drag still pans
- [x] 4.3 Show free seeds on quick bar slots that plant jobs reserve from, and verify manually that a slot of 20 with 6 queued shows 14 free

## 5. Visuals and panels

- [x] 5.1 Draw planted markers (wheat and tomato colours in `colors.ts`) in `MapView`, and pending markers in a per-frame layer. Make `JobBarsView` draw a tile-sized bar for tile jobs. Verify manually: pending marker, progress bar over the tile, then the crop marker; cancelling removes the pending marker
- [x] 5.2 Show the tile's crop in `TilePanel` for dug beds (empty, planting ordered, planted) and describe plant jobs in `jobInfo.ts` ("Plant wheat" at the bed tile). Verify with a unit test of the job text, and manually in both panels
- [x] 5.3 Update `README.md` with how to plant (select seeds, drag on a dug bed) and the notice's Dig button, and verify that the documented steps work as written

## 6. Integration check

- [x] 6.1 Play-through in `pnpm dev`:
  - Give seeds with the debug panel, fetch wheat and tomato seeds, and place an untilled bed.
  - Paint wheat on it and check that the notice offers Dig, then press Dig.
  - After digging, paint a row of wheat and a row of tomatoes, run out of seeds mid-stroke and check the notice.
  - Cancel one plant job and check that its seed is free again.
  - Watch the farmer plant the rest.

  Confirm that `pnpm test`, `pnpm run lint` and `pnpm run typecheck` pass, with no console errors.

## Workflow follow-up

- Archive the change after implementation and review, syncing `planting`, `notices`, `inventory`,
  `worker-jobs` and `beds` into the main specs.
- `add-economy-and-bankruptcy`'s "plant a field" grant can count planted tiles from this change.
