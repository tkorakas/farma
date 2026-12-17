# Tasks

## 1. Tag contract and facing logic

- [x] 1.1 Change `REQUIRED_TAGS.farmer` in `src/render/sheet.ts` to the twelve `<action>-<down|up|side>` tags; update `src/render/sheet.test.ts` (valid sheet, missing `dig-up` names that tag, old undirected tags rejected). Verify with `pnpm test sheet`.
- [x] 1.2 Add a pure facing function (larger axis wins, tie goes to side, zero delta keeps the previous facing) with unit tests for each scenario in the art-assets spec. Verify with `pnpm test`.
- [x] 1.3 Make `FarmerView` play `<action>-<facing>`: facing from the last step while walking and from the job target while working, `side` mirrored for left, clip restart on action or facing change. Verify by unit tests where possible and by `pnpm typecheck`.
- [x] 1.4 Update the tag table and "adding a role" steps in `docs/ASSETS.md` and the directional tag note in `docs/ART_STYLE.md`. Verify the docs match `REQUIRED_TAGS`.

## 2. Palette colours for shape-drawn views

- [x] 2.1 Replace the hex values in `src/render/colors.ts` with Endesga 32 values from the guide's ramps. Add a test that every colour constant is in `assets/palette/endesga-32.gpl`. Verify with `pnpm test`.

## 3. Redraw the farmer

- [x] 3.1 Read the `make-sprite` skill and load the palette. Draw `idle-down` (2 frames) as the master design: 3/4 view, light top-left, outline `#181425`, at most 10 colours, feet on the bottom row anchor. Verify with `view_sprite`, `get_color_stats` and `lint_sprite`.
- [x] 3.2 Draw `idle-up` and `idle-side` from it. Verify the same checks and that the side pose faces right.
- [x] 3.3 Draw `walk-down`, `walk-up` and `walk-side` (6 frames each, feet on one ground line). Verify with `audit_animation` and an exported GIF per direction.
- [x] 3.4 Draw `dig-*` and `plant-*` (4-5 frames each, key pose held longest, raised tool overlapping the tile above without moving the feet). Verify with `audit_animation` and GIFs.
- [x] 3.5 Tag all twelve clips, copy the `.aseprite` into `assets/sprites/`, re-export `.png` and `.json`, replace the previews in `assets/sprites/preview/`. Verify the sheet passes `parseSheet` and the tile-size check.

## 4. Conformance and guide

- [x] 4.1 Remove `farmer` from `EXEMPT` in `src/render/artAssets.test.ts` and the Exemptions table row in `docs/ART_STYLE.md`. Verify `pnpm test` passes with the exempt list empty.
- [x] 4.2 Write what the redraw showed (proportions, timings, outline, colour count) back into `docs/ART_STYLE.md`, and the `make-sprite` skill if its recipe needs a step changed. Verify each changed rule matches the shipped sheet.
- [ ] 4.3 Run the game and watch the farmer walk in all four directions, dig and plant, and idle after each. Verify visually, plus the fallback by temporarily hiding the sheet. Run `pnpm test` and `pnpm typecheck` clean.
