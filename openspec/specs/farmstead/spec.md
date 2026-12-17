# farmstead Specification

## Purpose

Defines the farmstead: the farmhouse picture with its door, the yard of greens around it, the roadside stand picture, and the fence and gate around the farm.

## Requirements

### Requirement: Farmhouse picture
The farmhouse SHALL be drawn as a building picture over its whole footprint, showing a roof, one front wall and a front door on the middle tile of its bottom edge. The picture follows the art style and may rise above its footprint into the tiles above.

#### Scenario: Door on the path
- **WHEN** the map is displayed at the start of a new game
- **THEN** the farmhouse picture shows its door on the tile above the first path tile

#### Scenario: Inspection unchanged
- **WHEN** the player clicks a farmhouse tile
- **THEN** the info panel and storage window open as before

### Requirement: Stand picture
The roadside stand SHALL be drawn as a picture over its footprint (a wooden counter under an awning, with produce on it), in the art style, replacing the flat box. The picture may rise above its footprint into the tiles above. Where the sheet is missing it is drawn as a flat coloured box.

#### Scenario: Stand drawn
- **WHEN** the map is displayed
- **THEN** the stand is drawn from its picture, not as a flat box

### Requirement: Fence around the farm
The starting farm SHALL have a wooden fence on the outermost ring of tiles, enclosing the whole farm. Fence tiles SHALL be solid. Fence pieces SHALL be drawn to join their neighbours: straight runs, corners and the posts either side of the gate. There is no fence around the farmhouse.

#### Scenario: Fence blocks movement
- **WHEN** a tile holds a fence piece
- **THEN** that tile is not walkable

#### Scenario: Corner drawn
- **WHEN** two fence runs meet at a corner
- **THEN** the corner tile is drawn with a corner piece, not a straight piece

### Requirement: Gate to the road
The farm fence SHALL have a one-tile gate in the bottom fence row, where the dirt path leaves the farm toward the road, next to the stand. The gate tile SHALL be walkable and the path SHALL pass through it.

#### Scenario: Path leaves through the gate
- **WHEN** a new game starts
- **THEN** a continuous dirt path leads from the farmhouse door past the stand to the gate tile

#### Scenario: Beds stay reachable
- **WHEN** a new game starts
- **THEN** each bed can be reached on foot from the farmhouse door tile

### Requirement: Yard of greens
The ring of ground around the farmhouse, except the door tile, SHALL be yard terrain: walkable grass decorated with small green plants only (tufts, ferns, small bushes), with no flowers, crops or other colours of plant. The yard is not fenced. The yard SHALL be named "Yard" in the tile info panel. Beds cannot be placed on yard tiles.

#### Scenario: Yard is walkable
- **WHEN** the farmer walks across a yard tile
- **THEN** the move is allowed

#### Scenario: Bed refused in the yard
- **WHEN** the player drags a bed rectangle that covers a yard tile
- **THEN** the preview is shown as invalid and releasing places nothing

#### Scenario: Inspect the yard
- **WHEN** the player clicks a yard tile
- **THEN** the tile panel shows the terrain "Yard"

### Requirement: Yard art is stable
The choice of which green decoration sits on a yard tile SHALL depend only on the tile's position, so it never changes between frames, reloads or saves.

#### Scenario: Reload keeps the look
- **WHEN** a game is saved and loaded
- **THEN** every yard tile shows the same decoration as before
