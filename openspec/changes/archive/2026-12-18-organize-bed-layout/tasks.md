# Tasks

## 1. Walkway rule

- [x] 1.1 Add `BED_GAP = 1` to `src/sim/tuning.ts` and extend `canPlaceBed` to reject a rectangle when any in-bounds tile within `BED_GAP` of it (sides and corners) belongs to another bed. Fence, gate, farmhouse and stand neighbours stay allowed. Verify with new `beds.test.ts` cases: side touch, corner-only touch and a 1-tile walkway are refused, refused and allowed; a bed against the fence or path is allowed.
- [x] 1.2 Check the starting layout and old saves against the rule. Verify that `generateStartingLayout` still places both beds, and that a `snapshot.test.ts` case loads a state holding two touching beds without error.

## 2. Remove bed in the sim

- [x] 2.1 Add `removeStructure(map, id)` to `src/sim/map.ts`. It clears the footprint in `structureId` and deletes the entry. Verify with a `map.test.ts` case: after removal `getStructureAt` returns null on every footprint tile and the tiles are walkable grass.
- [x] 2.2 Add `removeBed(state, bedId)` to `src/sim/beds.ts`. It removes every dig, plant, water, harvest and clear job targeting the bed through `removeJob`, then the structure. Non-bed ids are ignored. Verify in `beds.test.ts`: queued jobs leave the queue, an assigned farmer becomes idle, plant-job seed reservations are freed (`freeSeeds` back to the full stack), and the farmhouse is untouched when its id is given.
- [x] 2.3 Add the `removeBed` command to `src/sim/commands.ts` and handle it in `step.ts`, emitting `structuresChanged` and bumping `revision`. Verify with a `sim.test.ts` case that the command works while paused (tick unchanged) and that a new bed can then be placed on the freed tiles.

## 3. Placement feedback

- [x] 3.1 Add a pure `bedKeepOutTiles(map)` in `src/sim/beds.ts`: grass tiles with no structure next to any bed (8 neighbours). Verify with `beds.test.ts` that a lone 2×2 bed yields its 12 ring tiles, clipped at the map edge, and excludes path and yard tiles.
- [x] 3.2 Add `MapView.setKeepOut(tiles | null)`: one faint `Graphics` layer under the preview. In `game.ts` recompute only when the tool or `state.revision` changes, and pass null off the Bed tool. Verify in the running game (`pnpm dev`): choosing Bed shades the rings, placing a bed adds its ring, and Esc clears them.
- [x] 3.3 Add `Game.bedPreviewLabel()` (text `W×H` plus a screen position above the preview's top-right corner, and only while dragging) and a small HTML label component styled like the notice. Verify with a `game.test.ts` case for the label text during a simulated drag, and in the running game that the label follows the drag and reads correctly at several zoom levels.

## 4. Remove action in the tile panel

- [x] 4.1 Add `removeConfirm: number | null` to `Game`, cleared by `select`, `setTool` and `loadState`, plus a `pressRemoveBed(bedId)` method. It sends at once for untilled beds; for dug beds it arms the confirmation first and sends on the second press. Verify with `game.test.ts` cases: untilled is removed after one press, dug after two, and selecting another tile between presses removes nothing.
- [x] 4.2 Show the Remove / "Confirm remove" button in `src/ui/TilePanel.tsx`, with the loss text (N plants, dead plants included, or dug soil), and include the confirm state in `panelKey`. Verify in the running game: remove an untilled bed, then a planted dug bed. Markers for its orders vanish and the farmer moves on.

## 5. Docs and integration

- [x] 5.1 Update `README.md`: the Beds feature line and the Bed tool row mention the 1-tile walkway, the shaded keep-out ring, the size label and Remove in the tile panel. Verify that the README controls table matches the game's behaviour.
- [x] 5.2 Run `pnpm typecheck`, `pnpm lint` and `pnpm test`, and verify all pass.

## Workflow follow-up

- Sync the `beds` delta into `openspec/specs/beds/spec.md` and archive the change after review.
