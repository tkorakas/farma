# Proposal

## Why

Everything on the map except the farmer, the crops and the order markers is still a flat coloured
rectangle: the farmhouse is a red box, the path a tan strip, the grass one green, the beds two
browns. The farm should look like a place. The farmhouse is the centre of the game, so it gets a
real picture, a fenced yard and a gate first, and the ground tiles around it get proper art.

## What Changes

- **Farmhouse sprite**: a 4x3-tile building in the art style (roof, one front wall, a visible front door), drawn on the farmhouse's footprint, replacing the red box. The door sits on the middle tile of the bottom edge, where the path starts.
- **Farm boundary fence and gate**: a wooden fence runs around the edge of the farm, with a **gate** where the dirt path leaves the farm for the road. Fence tiles are solid; the gate is walkable. Fence pieces join up (corners, straight runs, gate posts) from their neighbours. There is no fence around the house.
- **Yard of greens**: the ring of ground around the house is a new **yard** terrain: grass with small green plants (tufts, ferns, small bushes), walkable, and not allowed for beds. Only green plants, no flowers, no crops.
- **Roadside stand sprite**: the stand gets a picture (counter, awning, produce) instead of the orange box. It sits just inside the fence, by the gate.
- **Surroundings**: outside the farm the map continues as **wild grass** that looks different from farm grass, with a dirt **road** running past the gate. This border is scenery only (no tiles to click or build on), and the camera can scroll over it, so every edge of the farm can be brought clear of the UI panels.
- **Better ground tiles**: grass gets several variants so it stops reading as a flat colour; the dirt path is wide with smooth edges where it meets grass; beds get a rim and soil texture, with furrows on dug beds, and the edge of a bed is drawn only where it meets a non-bed tile, so a 4x3 bed reads as one plot.
- **Fallback kept**: if any new sheet fails to load, its view keeps today's flat-colour drawing and one error is logged.
- The starting layout gains the boundary fence, gate and yard, and the stand moves one row up to sit inside the fence. Existing saves keep their old layout (start a new game to get the new one) and show the new art for the farmhouse, stand, path, grass and beds.

Not in this change: other buildings (barn, coop), trees or rocks, flowers, seasons or weather looks, animation (smoke, swaying grass, opening gate), day and night, a fence tool for the player, traffic on the road, changes to the farmer or crop art.

## Capabilities

### New Capabilities
- `farmstead`: the farmhouse picture and door, the yard around it, the stand picture, and the fence and gate around the farm.
- `ground-art`: how grass, dirt path, beds and the wild border and road outside the farm are drawn from sprite sheets (variants, path edges, bed edges and furrows) with flat-colour fallback.

### Modified Capabilities
- `farm-map`: the starting layout includes the boundary fence, gate and yard; the "simple-shape visuals" requirement changes to sprite art with a fallback; camera panning may go past the farm edge over the wild border.
- `beds`: the "Bed visuals" requirement changes from two flat colours to sprite tiles; beds cannot be placed on yard tiles.

## Impact

- `src/sim`: `map.ts` (a `yard` terrain, `fence` and `gate` structure kinds), `layout.ts` (starting layout), bed placement check (already requires grass terrain, so yard is refused by that rule).
- `src/render`: `mapView.ts` (sprite drawing for terrain, structures and the border), `assets.ts` (new sheets), a tile-picking helper for variants and edges, `colors.ts` fallbacks, `camera.ts` (pan margin).
- `assets/sprites`: new `farmhouse`, `stand`, `fence`, `ground` (grass, yard, path, wild grass) and `beds` sets.
- `docs/ASSETS.md`, `docs/ART_STYLE.md` (building and tileset notes), README.
- Saves: terrain values are added, not changed, so old saves load; they keep their layout without the fence or yard.
