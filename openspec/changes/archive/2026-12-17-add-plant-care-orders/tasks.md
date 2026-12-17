# Tasks

## 1. Brush refactor

- [x] 1.1 Generalise the seed brush into a `CareBrush` taking a per-tile function that returns a command or a refusal, and make seeds the first instance. Verify that every existing planting and stroke test passes unchanged, and add a test that a second brush function gets the same visited-once and first-refusal behaviour

## 2. Water

- [x] 2.1 Add `waterRefusal`, the `water` job (tile detail, `WATER_MINUTES` in the balance config, `isValid` re-checks, `complete` sets the plant's watered time), `careJobFor` and the `orderWater` command. Verify with unit tests: each refusal (nothing planted, dead, already ordered), completing clears the need, a plant that dies mid-queue drops the job, two orders in one step queue one job
- [ ] 2.2 Add the Water tool to the toolbar and wire it to the brush, with the first-refusal notice. Verify manually: dragging queues one job per planted tile, an empty bed gives the "nothing planted" notice, clicking grass inspects, and the drop hint disappears after the farmer waters the tile

## 3. Harvest

- [x] 3.1 Add `harvestRefusal`, pack-room reservation derived from queued harvest jobs, the `harvest` job and `orderHarvest`. On completion add the yield to the pack, then regrow to `regrowTo` with one fewer harvest or become spent. Verify with unit tests: ripe only, pack-full refusal counting queued harvests, regrow keeps growing with 2 of 3 left, last harvest makes the plant spent, all-or-nothing when the pack changes before completion
- [ ] 3.2 Add the Harvest tool and notices, and show the yield in the jobs panel text. Verify manually: harvest a ripe tomato three times, then the plant is spent, and a full pack shows the notice

## 4. Clear

- [x] 4.1 Add `clearRefusal`, the `clear` job and `orderClear`, which empties the tile on completion. Verify with unit tests: only spent or dead plants, living plants refused, the tile can be planted again after clearing
- [ ] 4.2 Add the Clear tool and notice text. Verify manually: a dead plant is cleared and replanted

## 5. Care from hints and panels

- [ ] 5.1 Add `careActions(state, tile)` returning the one action for the plant's state, and render it as a button in notices and `TilePanel`. Verify with unit tests for thirsty, ripe, spent and dead plants, and manually that each button queues the right job
- [ ] 5.2 Add job panel text for water, harvest and clear, with progress bars on tiles (reusing the tile job bars). Verify with a unit test of the job text, and manually in the panel

## 6. Whole loop

- [x] 6.1 Add a sim test of the full loop: fetch seeds, dig, plant, water on schedule, step to ripe, harvest, regrow, harvest again, let a plant die, clear it and replant. Verify it passes and that two runs with the same seed at different frame rates match
- [ ] 6.2 Update `docs/DESIGN.md` and the `README.md` with the three tools and how to care for plants, and verify the documented steps work as written. Run the full suite and lint

## Workflow follow-up

- Archive this change together with `add-plant-lifecycle` once both are reviewed.
