# Design

## Context

The map (`src/sim/map.ts`) is a 40x30 grid with a `Terrain` byte per tile (grass, path) and
structures (`farmhouse`, `stand`, `bed`) with a footprint and a `solid` flag. `mapView.ts` draws terrain as one cached
Graphics texture and structures as flat rectangles; `layout.ts` builds the fixed starting farm
(house at 8,6 size 4x3, door tile (10,9), beds from x=13, stand on the bottom edge). Sprites are 32 px multiples, exported as
horizontal strips with JSON and loaded through `assets.ts`; views fall back to shapes if a sheet is missing. See proposal.md for the motivation.

## Goals / Non-Goals

**Goals:**
- Real art for the house, fence, yard, grass, path and beds, in the existing art style, with the existing fallback behaviour.
- Fence and yard are real map data, so walkability, bed placement and inspection follow the rules in the specs.

**Non-Goals:**
- Animation, a player-facing fence tool, new structure types beyond fence and gate.
- Changing pathfinding: solid structures already block it.

## Decisions

**1. Yard is a terrain, fence and gate are structures.**
Add `Terrain.Yard` (name "Yard"). Bed placement already demands `Terrain.Grass`, so yard is refused with no new rule. Fence pieces are 1x1 solid structures of kind `fence`; the gate is a 1x1 non-solid structure of kind `gate`. Walkability and pathfinding need no change. *Alternative*: a fence overlay drawn on terrain only. Rejected: the farmer would walk through it, and the gate would mean nothing.

**2. Fence and path shapes come from neighbours, not stored.**
A tile's fence piece (straight horizontal, vertical, corner, gate post) and a path tile's edges are computed from the four neighbours with a 4-bit mask when drawing. Nothing about the look is saved. This keeps saves small and means a changed neighbour redraws correctly. Beds use the same mask against "same bed". *Alternative*: store a variant per tile. Rejected: it can go stale.

**3. Variants come from a position hash.**
Grass variant and yard decoration are `hash(x, y) mod n`, a pure function, so they are stable across redraws, reloads and saves with no stored state. Yard uses a separate frame set of green-only decorations.

**4. Sheets.**
- `ground`: 32x32 frames: grass variants (4), yard variants (4 green tufts/ferns/bushes), path mask frames (16). No outline, tileable.
- `beds`: untilled mask frames (16) and dug mask frames (16, furrows included).
- `fence`: straight-h, straight-v, four corners, gate post left/right, gate (closed).
- `farmhouse`: one 128x96 frame (4x3 tiles); the roof may rise above, so the frame is 128x128 anchored at the footprint's bottom, drawn one tile row higher. The frame's bottom edge is the footprint's bottom edge (art-style "building" rule).
- `stand`: one 96x96 frame for the 3x2 stand, anchored the same way (the awning rises one row).
- `ground` also gets four **wild grass** variants for the border, darker and longer than farm grass. The road reuses the path mask frames.
All use the Endesga 32 palette and pass the existing conformance test. Frame order is recorded in the sheet's tags, and a small module maps names to frame indexes, as plants do.

**5. Drawing.**
Terrain stays one cached layer, now built from sprites (a Container of Sprites with nearest scaling) and rebuilt by `redrawTerrain`. Structures that are sprites are added to the structure layer; plants and the farmer stay above. If a sheet is missing, the current Graphics code is the fallback for that kind. Bed and path mask calculation is a pure function with unit tests.

**6. Layout.**
The fence runs on the outermost ring of the farm (x 0 and 39, y 0 and 29). The stand moves up one row to (24,27), 3x2, so it sits inside the fence. The path runs from the door tile (10,9) down to y=28 and across to (23,28), the tile left of the stand, and the gate is at (23,29) in the bottom fence row, where the path leaves for the road. The yard is the ring of tiles around the house (x 7..12, y 5..9) except the door tile, which is path; nothing fences it. The two beds stay at x=14 (one free column between yard and beds).

**7. Border and road are render-only.**
The sim map stays 40x30. The view draws `BORDER_TILES` (24, enough to fill a wide screen at minimum zoom) tiles of wild grass around it, with a two-row road along the bottom just outside the fence (y 30..31) that the gate's path tile joins. A terrain lookup for the extended area (`worldGround`) answers grass, yard, path inside the map, and wild or road outside, so path masks join across the map edge. Nothing outside the map can be clicked: picking stays clamped to the map. *Alternative*: make the border real map tiles. Rejected: bigger saves, and every sim rule would need to exclude them.

**8. Camera margin.**
`clampCamera` takes a margin in world pixels (`PAN_MARGIN_TILES`, 6 tiles): the view may go up to the margin past each farm edge. Minimum zoom still fits the farm, not the farm plus border. This lets the bottom row (stand, gate) scroll above the quick bar.

## Risks / Trade-offs

- [Old saves have the old layout] → they load unchanged and get the new ground, house and stand art, with no fence and no road gate; the player starts a new game to get the new layout.
- [Cached terrain texture with sprites costs memory] → 40x30 tiles at 32 px is small; keep the existing cache.
- [Art that doesn't read at management zoom] → check screenshots at minimum zoom before committing each sheet.
- [Mask art count: 16 frames per path and bed state is a lot of drawing] → build the frames by drawing one centre tile and edge strips once and compositing with Lua, not by hand per frame.

## Migration Plan

Additive. Terrain value `Yard` is a new number, existing values keep theirs. Roll back by reverting the layout and the view; saves made after the change load only if yard tiles are mapped to grass, so keep that fallback in the load path.

## Open Questions

- Whether the fence should later get a closed/open gate animation (out of scope here).
