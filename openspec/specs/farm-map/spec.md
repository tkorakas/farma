# farm-map Specification

## Purpose

Defines the farm as a grid of tiles with terrain and structures, and how the player looks at it:
moving the camera, zooming and inspecting tiles. Later capabilities place fields and buildings on this grid.

## Requirements

### Requirement: Farm is a tile grid
The farm SHALL be a rectangular grid of 40×30 square tiles. Each tile has a terrain type (grass or dirt path) and can be occupied by at most one structure.

#### Scenario: Grid dimensions
- **WHEN** a new game starts
- **THEN** the farm has 40 columns and 30 rows of tiles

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

### Requirement: Camera zoom
The player SHALL be able to zoom with the mouse wheel, centred on the cursor, between a minimum zoom (whole farm visible) and a maximum zoom (a few tiles fill the screen).

#### Scenario: Zoom toward cursor
- **WHEN** the player scrolls up with the cursor over a tile
- **THEN** the view zooms in and that tile stays under the cursor

#### Scenario: Zoom limits
- **WHEN** the player keeps scrolling out
- **THEN** zoom stops when the whole farm fits on screen

### Requirement: Tile hover and inspection
Hovering a tile SHALL highlight it. Clicking a tile SHALL open an info panel with its coordinates, terrain and structure (if any). Clicking a tile of a structure that stores items also opens that structure's storage window. Escape or clicking empty UI closes the panel.

#### Scenario: Inspect the farmhouse
- **WHEN** the player clicks a farmhouse tile
- **THEN** the info panel shows the tile's coordinates, "Grass" or the terrain beneath, and "Farmhouse"
- **AND** the farmhouse storage window opens

#### Scenario: Close the panel
- **WHEN** the info panel is open and the player presses Escape
- **THEN** the panel closes

### Requirement: Resizable viewport
The game SHALL fill the browser window and adapt when the window is resized, without distorting the map.

#### Scenario: Window resize
- **WHEN** the player resizes the browser window
- **THEN** the map view fills the new size and the camera stays clamped to the map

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
