# Spec Delta

## MODIFIED Requirements

### Requirement: Starting layout
A new game SHALL start with a fence around the farm with a gate in its bottom row, a farmhouse surrounded by yard, a roadside stand just inside the fence next to the gate, a dirt path connecting the farmhouse door to the gate, and two untilled beds near the farmhouse, each reachable on foot from the farmhouse door.

#### Scenario: Starting structures present
- **WHEN** a new game starts
- **THEN** the map contains exactly one farmhouse, one roadside stand and one gate
- **AND** a continuous dirt path leads from the farmhouse door to the gate, passing next to the stand

#### Scenario: Starting beds present
- **WHEN** a new game starts
- **THEN** the map contains exactly two beds, both untilled
- **AND** each bed can be reached on foot from the farmhouse door tile

#### Scenario: Farm enclosed
- **WHEN** a new game starts
- **THEN** every tile of the outermost ring is fence, except the gate

### Requirement: Tile walkability
Each tile SHALL report whether it is walkable. Grass, yard and path are walkable, a gate is walkable, and tiles covered by a solid structure's footprint (the farmhouse, fence pieces) are not.

#### Scenario: Farmhouse blocks movement
- **WHEN** a tile is covered by the farmhouse footprint
- **THEN** that tile is not walkable

#### Scenario: Fence blocks and gate allows
- **WHEN** the farmer needs to cross the fence line
- **THEN** a fence tile is not walkable and the gate tile is walkable

### Requirement: Simple-shape visuals
Terrain and structures SHALL be drawn from sprite art where it exists, with a distinct look per terrain type and per structure, and a subtle grid on the farm. Where a sheet is missing or invalid they SHALL be drawn as flat palette-coloured shapes, each terrain type and structure in its own colour.

#### Scenario: Terrain is distinguishable
- **WHEN** the map is displayed
- **THEN** grass, yard, path, farmhouse, fence and stand tiles each look distinct

#### Scenario: Fallback shapes
- **WHEN** the farmhouse sheet fails to load
- **THEN** the farmhouse is drawn as a flat coloured box and the game still runs

### Requirement: Camera panning
The player SHALL be able to pan the camera by dragging with the mouse and with WASD or arrow keys. The camera may go past each farm edge by a margin, showing the wild border, so any farm tile can be brought clear of the screen's edges and panels; it can never go further than that margin.

#### Scenario: Pan with keys
- **WHEN** the player holds D
- **THEN** the view scrolls to the right until the margin past the map's right edge is reached

#### Scenario: Clamped at edges
- **WHEN** the player drags the view past the map's top-left corner
- **THEN** the view shows wild border beyond the corner and stops at the margin

#### Scenario: Bottom row reachable
- **WHEN** the player pans to the bottom of the farm at any zoom
- **THEN** the stand and the gate can be scrolled above the quick bar

## ADDED Requirements

### Requirement: Surroundings
Outside the farm the view SHALL draw a border of wild grass, distinct from farm grass, with a dirt road along the bottom just outside the fence that the gate's path joins. The border is scenery: its tiles cannot be hovered, inspected or built on.

#### Scenario: Border drawn
- **WHEN** the player pans past the farm edge
- **THEN** wild grass is shown there, not the background colour

#### Scenario: Road at the gate
- **WHEN** the map is displayed
- **THEN** the path through the gate joins the road outside without an edge between them

#### Scenario: Border is not a tile
- **WHEN** the player clicks the wild border
- **THEN** no tile outside the farm is selected
