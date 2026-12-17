# Tasks

## 1. Marker art

- [x] 1.1 Draw `assets/sprites/order-markers.aseprite` with three 12x12 frames (water, harvest, clear) in the project palette using the make-sprite skill, and verify with view_sprite and lint_sprite that each icon reads at 1x and zoomed
- [x] 1.2 Export `order-markers.png` and `order-markers.json` as a horizontal strip with the existing export settings, and verify the art-assets tests accept the sheet

## 2. Marker logic

- [x] 2.1 Add a pure function mapping `state.jobs` to marker entries (tile, kind, active) covering care jobs only, with unit tests for queued versus in-progress, each kind, and ignoring plant and other job types
- [x] 2.2 Add the order-marker sheet to asset loading with graceful failure, and verify with a test that a failing sheet leaves the entry undefined and logs once

## 3. Marker view

- [x] 3.1 Add `OrderMarkersView` that draws one sprite per entry at the tile's bottom-left, dimmed when queued and full strength when active, with a primitive fallback when art is missing, and verify with a test of the fallback path
- [x] 3.2 Wire the view into the overlay in `game.ts` above the plant layer, non-interactive, updated each frame, and verify in the running game that clicks pass through and markers follow pan and zoom
- [ ] 3.3 Run the game, order water, harvest and clear on several tiles including a thirsty plant, and verify markers appear, change at work start, and vanish on completion and cancellation; run the full test suite
