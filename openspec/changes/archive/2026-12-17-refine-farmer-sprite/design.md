# Design

## Context

The farmer is a 32x32 horizontal strip with four undirected tags (`REQUIRED_TAGS.farmer` in `src/render/sheet.ts`). `FarmerView` picks a clip from the activity and mirrors by the last horizontal step; the only facing it knows is left/right. The art standard (`docs/ART_STYLE.md`, `make-sprite` skill, `EXEMPT` in `src/render/artAssets.test.ts`) is already in place. Colours for shape-drawn views live in `src/render/colors.ts` as ad-hoc hex values.

## Goals / Non-Goals

**Goals:**
- A farmer that passes the conformance check with directional clips.
- Facing logic simple enough to unit test without Pixi.

**Non-Goals:**
- Recolouring terrain, structures or crops sprites (none exist yet); only the shared colour constants move to palette values.
- Diagonal poses, or a left pose drawn separately.
- Changing sim data. Facing is derived in the view.

## Decisions

**Facing is view state, derived from existing data.** A pure function `facingFor(dx, dy, previous)` returns `down|up|side`, with the larger axis winning and a tie going to `side`. While walking, the delta is the last step (`x - prevX`, `y - prevY`). While working, it is the vector from the farmer to the job's target tile (the bed's tile, or `details` tile for plant jobs). When both are zero it keeps the previous facing, so idle holds the last direction. Alternative: store `facing` on `Farmer` in the sim. Rejected: it is purely presentational, and would touch save data and sim tests.

**Mirroring stays in the view.** `side` clips are drawn facing right; the view flips `scale.x` when the horizontal sign is negative, as it does today. The horizontal sign is remembered separately from `down|up|side`, so a left-facing farmer who stops still faces left.

**Clip name is `<action>-<facing>`.** `REQUIRED_TAGS.farmer` is generated from the action and facing lists, so adding an action is one entry. A missing clip keeps the current behaviour of leaving the previous texture.

**Sheet layout.** One strip, 3 poses per action in the order idle, walk, dig, plant, each as down, up, side. Frame counts follow the guide (idle 2 ping-pong, walk 6, actions 4-5), about 3 x (2+6+5+5) = 54 frames. Frames, tags and durations are whatever the export gives; code reads the JSON.

**Drawing approach.** Draw down idle first as the master design, derive up and side from it using the `make-sprite` recipe, then animate pose to pose. Fix guide rules the drawing shows to be wrong in `docs/ART_STYLE.md` first, then the sprite (the guide's own rule).

**Palette colours.** `colors.ts` constants are replaced with Endesga 32 values chosen from the ramps in the guide. Where a constant has no good palette match, pick the nearest ramp step rather than adding a colour.

## Risks / Trade-offs

- [Tag rename breaks anything reading old tags] → Only `FarmerView` and `sheet.test.ts` use them; both change here. The sheet and the code ship in the same commit set so no commit has a mismatched pair.
- [54 frames is a lot of hand-drawn art through the MCP] → Work in passes and view each; derive up and side from the finished down frames; export and check conformance after each action, not only at the end.
- [A plant job's tile may be unavailable to the view] → The view looks the job up as `clipFor` already does; if no target tile resolves, keep the previous facing.
- [Palette recolouring shifts the map look] → Compare in the running game; tune within the ramps.
