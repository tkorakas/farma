# Tasks

## 1. Species model and saves

- [x] 1.1 Add the `Plant` data shape and `SpeciesId`, replace `PlantedCrop` and `Crop`, rename `seedCrop` to `seedSpecies`, and bump `SAVE_VERSION` with a migration that turns each old `{ crop }` into a fresh plant. Verify with a unit test that loads a fixture of the old save shape and checks wheat tiles become first-stage plants, plus a round-trip test of the new shape through `JSON.stringify`/`parse`
- [x] 1.2 Add `src/sim/lifecycle.ts` with `NeedReport`, `stageAt` and `plantNeeds`, and the `PlantSpecies` interface. Verify with unit tests that stage follows growth at each threshold and that a plant just watered reports no need
- [x] 1.3 Add the species registry `src/plants/index.ts` and the `wheat` and `tomato` species (`species.ts`: stages, water interval, grace, harvest data) with their values written in days in the balance config (`tuning.ts`). Verify with unit tests: each species reaches ripe after its own growth time when kept watered, and tomato gets thirsty before wheat

## 2. Lifecycle system

- [x] 2.1 Implement `advance` for the water need (grow while met, stall and count while overdue, wilt, die at the end of grace, recover on water) and call `lifecycleSystem` from `step()`. Verify with unit tests: 100 watered minutes grow 100; 30 overdue minutes grow 0; wilting recovers if watered in time and keeps growth; neglect for the whole grace period kills; a dead plant never grows
- [x] 2.2 Make planting create a full `Plant` (zero growth, watered now, species harvests), so planted tiles join the system. Verify by extending the planting sim test: plant a tile, step a day with no watering and check it stalled, step two and check it died
- [x] 2.3 Add the dev-only `debugWaterAll` and `debugGrowDay` commands and their debug panel buttons. Verify with a unit test that `debugGrowDay` adds 1440 minutes to a watered plant and that neither command applies when `import.meta.env.DEV` is false
- [x] 2.4 Extend the determinism test with a bed of both species over several in-game days at two frame rates, and verify identical state

## 3. Species art in the loader

- [x] 3.1 Generalise the sheet loader in `assets.ts` to load each `PLANT_ART` entry once into `Assets.plants[speciesId]`, keeping the never-throws behaviour. Verify with a unit test that a bad sheet leaves that species undefined and the others loaded
- [x] 3.2 Draw the wheat and tomato sheets with the `make-sprite` skill (one frame per stage, plus a wilting look and a dead look each) and add each species' `art.ts` stage → frame mapping. Verify with the existing art conformance tests and a test that every stage of every species resolves to a frame
- [x] 3.3 Draw stage sprites in `MapView` from the species sheet, falling back to the coloured marker. Verify manually: a planted tile changes sprite through the stages with `debugGrowDay`, wilting and dead plants look different, and a species with a broken sheet still shows a marker

## 4. Hints and inspection

- [x] 4.1 Add `PlantAlertsView`, a non-interactive per-frame layer drawing a drop per reported need above its tile (calm while approaching, red with glow when critical), only for tiles in view. Verify with a unit test of the pure urgency → style mapping, and manually: drop appears when thirsty, turns red when wilting, disappears on `debugWaterAll`, and clicks pass through it
- [x] 4.2 Show species, stage, growth progress and needs in `TilePanel` for tiles with plants. Verify with a unit test of the panel text helper for growing, thirsty, wilting, ripe and dead plants, and manually in the panel

## 5. Docs and balance check

- [x] 5.1 Update `docs/DESIGN.md` (crops section and the lifecycle), `docs/ASSETS.md` (per-species art) and the `README.md` debug section. Verify by reading that each documented command or step works as written
- [x] 5.2 Run the whole suite, lint and a manual 3-day playthrough of both species with the debug commands, and verify nothing regresses in planting, saving and loading

## Workflow follow-up

- Archive `add-planting` before starting this change, since the `planting` capability is its base.
- Archive this change after `add-plant-care-orders` is also done and reviewed.
