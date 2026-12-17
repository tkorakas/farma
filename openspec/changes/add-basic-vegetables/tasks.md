# Tasks

## 1. Items, tuning and wiring

- [x] 1.1 Add the ten seed and ten harvest items to `STACK_LIMITS` in `src/sim/tuning.ts` and to `ITEMS` in `src/sim/items.ts`; verify `pnpm typecheck` passes and an items test sees seeds usable with the right `seedSpecies` and harvests not usable.
- [x] 1.2 Add the ten rows of the design's balance table to `PLANT_TUNING`; verify with a test that radish is fastest, potato and pumpkin outlast tomato, lettuce is thirstier than potato, and only peas and cucumber have more than one harvest.
- [x] 1.3 Add `CROP_COLORS` entries from the Endesga 32 palette for the ten species; verify a test that all twelve colours are distinct.

## 2. Species definitions

- [x] 2.1 Add `src/plants/<id>/species.ts` for radish, lettuce, peas, carrot, cucumber, beetroot, onion, cabbage, potato and pumpkin, built like tomato's, and register them in `src/plants/index.ts`; verify a test grows each to ripe with watering and harvests the right item.
- [x] 2.2 Add a stand-in `art.ts` per species pointing at a copy of an existing sheet and register in `src/plants/art.ts`; verify `plantArt.test.ts` passes for all twelve.

## 3. Sprites

- [x] 3.1 Draw radish, lettuce and peas sheets (six 32x32 frames each) with the `make-sprite` skill; export `.aseprite`, `.png` and `.json` to `assets/sprites` and verify each in the running game at every stage, wilting and dead.
- [x] 3.2 Draw carrot, cucumber and beetroot sheets and verify the same way.
- [x] 3.3 Draw onion, cabbage, potato and pumpkin sheets and verify the same way.
- [x] 3.4 Replace the stand-in mappings in each `art.ts` with the real frame mapping; verify `plantArt.test.ts` and that no two sheets are byte-identical.

## 4. Knowledge entries

- [x] 4.1 Write `knowledge.ts` for radish, lettuce, peas, carrot and cucumber per `docs/KNOWLEDGE.md`, and register them; verify `knowledge.test.ts` passes.
- [x] 4.2 Write entries for beetroot, onion, cabbage, potato and pumpkin and register them; verify the same.

## 5. Planting spec and integration

- [x] 5.1 Add a planting test that seeds of several vegetables plant their own species on one bed; verify it passes.
- [x] 5.2 Update the README seed list and the debug give hint in `src/main.ts` for the new seeds.
- [ ] 5.3 Run `pnpm lint`, `pnpm typecheck`, `pnpm test` and a production build; then play briefly: give seeds, plant all twelve, and confirm the markers differ, the book lists twelve entries and a save made before still loads.

## Workflow follow-up

- Archive this change once reviewed and sync the `planting` and `garden-vegetables` specs; `add-knowledge-book` should be archived first.
