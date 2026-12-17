# Tasks

## 1. Map data: yard, fence, gate

- [x] 1.1 Add `Terrain.Yard` ("Yard"), and `fence` and `gate` structure kinds (fence solid, gate walkable) with names and fallback colours; verify unit tests for walkability and for bed placement refused on yard
- [x] 1.2 Build the starting layout in `layout.ts`: fence on the outermost ring with the gate at (23,29), the stand moved to (24,27), the path from the door to the gate past the stand, the unfenced yard ring around the house, beds at x=14; verify layout tests: one house, one stand, one gate, path continuous from door to gate, ring fenced except the gate, yard around the house, both beds reachable from the door
- [x] 1.3 Make save loading accept old saves (no yard) and map an unknown terrain value to grass; verify a persistence test loads an old-layout save
- [x] 1.4 Add pure helpers for the 4-neighbour mask (path edges, bed rim, fence piece) and the position hash for variants; verify unit tests for the straight, corner, end and junction cases and for hash stability

## 2. Art: farmhouse, fence and stand

- [x] 2.1 Read `docs/ART_STYLE.md` and the `make-sprite` skill; draw `farmhouse` (roof, front wall, door on the bottom middle tile) with the Aseprite MCP; verify `pnpm test` conformance and a zoomed preview
- [x] 2.2 Draw `fence` (straight, corners, gate posts, gate); verify conformance and that pieces join at a corner and at the gate in a preview
- [x] 2.3 Draw `stand` (96x96: counter, striped awning, produce crates; bottom edge on the footprint's bottom edge); verify conformance and a zoomed preview

## 3. Art: ground

- [x] 3.1 Draw `ground`: four grass variants, four green-only yard variants, 16 path mask frames, tiling without seams; verify conformance and a 6x6 tiled preview
- [x] 3.2 Draw `beds`: 16 untilled mask frames and 16 dug mask frames with furrows; verify conformance and a 4x3 preview of both states
- [x] 3.3 Redraw the path frames wider with smooth edges, and add four wild grass variants (darker, longer than farm grass) to `ground`; verify conformance, a tiled preview of a path bend and of farm grass against wild grass

## 4. Rendering

- [x] 4.1 Load the new sheets in `assets.ts` with frame-name maps; verify a failed sheet logs one error and leaves the others loaded
- [x] 4.2 Draw terrain from the ground sheet and keep the flat-colour fallback; verify a unit test for variant and edge choice and a manual check at min and max zoom
- [x] 4.3 Draw the farmhouse, fence, gate and beds from sprites with fallbacks; verify the crops, markers and farmer still draw above and stay readable on dug beds
- [x] 4.4 Draw the stand from its sprite with the flat-box fallback; verify the fallback when the sheet is missing
- [x] 4.5 Draw the wild border (`BORDER_TILES` around the map, camera margin `PAN_MARGIN_TILES`) and the road below the gate from a world terrain lookup, so path masks join the road across the map edge; verify unit tests for the lookup and the gate tile's mask
- [x] 4.6 Let the camera pan up to the border margin past each farm edge, with minimum zoom still fitting the farm; picking stays on the map; verify camera unit tests for the margin clamp
- [x] 4.7 Run a new game: check the farmer walks door to beds and to the gate, a bed cannot be placed on yard tiles, the tile panel shows "Yard", "Fence" and "Gate", the stand and gate scroll clear of the quick bar, and clicking the border selects nothing

## 5. Docs

- [x] 5.1 Update `docs/ASSETS.md` (new sheets and tags), `docs/ART_STYLE.md` (building and tileset notes) and the README; verify the documented frame names match the sheets
- [x] 5.2 Run `pnpm test` and `pnpm build`; verify both pass
