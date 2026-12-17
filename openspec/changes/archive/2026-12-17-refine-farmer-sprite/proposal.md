# Proposal

## Why

The farmer sheet was a proof of concept for the Aseprite MCP. It ignores the art style that `add-art-style-standard` sets up: wrong palette, no light direction, 2-step ramps, side view only. It is also exempt from the conformance check. Redrawing it with the new recipe gives the game a proper first character, and it is the first real test of the style guide.

## What Changes

- Redraw the farmer with the `make-sprite` recipe on Endesga 32, in 3/4 top-down view lit from the top-left, with down, up and side poses for `idle`, `walk`, `dig` and `plant`.
- **BREAKING** (sheet format): the farmer's tags become directional, e.g. `idle-down`, `idle-up`, `idle-side`, … `plant-side`. The tag contract and the farmer view change to match.
- The farmer view picks the down / up / side clip from the direction of movement (or the job's facing) and mirrors the side clip for left. Horizontal mirroring already exists today.
- Remove the farmer's exemption from the conformance check, so the sheet has to pass it.
- Move `src/render/colors.ts` onto palette colours, so the primitive fallbacks and the remaining shape-drawn views match the sprites.
- Feed anything the redraw shows about the rules (proportions, timing, outline) back into `docs/ART_STYLE.md`.

## Capabilities

### New Capabilities
- None.

### Modified Capabilities
- `art-assets`: "Character tag contract" changes to directional tags for the farmer (and the naming pattern for future characters).
- `art-style`: the farmer leaves the exempt list. Any rule the redraw shows to be wrong is amended.

## Impact

- `assets/sprites/farmer.{aseprite,png,json}` and `preview/*.gif` replaced.
- `src/render/sheet.ts` (`REQUIRED_TAGS`), `src/render/farmerView.ts` (direction → clip selection), `src/render/colors.ts`, the conformance test's exemption list, and their tests.
- `docs/ART_STYLE.md`, `docs/ASSETS.md` (tag table).
- Depends on `add-art-style-standard` being applied first. Specs, design and tasks for this change are written once that change is done.
