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
A new game SHALL start with a farmhouse, a roadside stand next to the road at the map edge, a dirt path connecting them, and two untilled beds near the farmhouse, each reachable on foot from the farmhouse door.

#### Scenario: Starting structures present
- **WHEN** a new game starts
- **THEN** the map contains exactly one farmhouse and one roadside stand
- **AND** a continuous dirt path leads from the farmhouse to the stand

#### Scenario: Starting beds present
- **WHEN** a new game starts
- **THEN** the map contains exactly two beds, both untilled
- **AND** each bed can be reached on foot from the farmhouse door tile

### Requirement: Tile walkability
Each tile SHALL report whether it is walkable. Grass and path are walkable, and tiles covered by a structure's solid footprint are not.

#### Scenario: Farmhouse blocks movement
- **WHEN** a tile is covered by the farmhouse footprint
- **THEN** that tile is not walkable

### Requirement: Simple-shape visuals
The map SHALL be drawn with flat colored shapes, with a distinct color per terrain type and per structure, and a subtle grid.

#### Scenario: Terrain is distinguishable
- **WHEN** the map is displayed
- **THEN** grass, path, farmhouse and stand tiles each have a distinct color

### Requirement: Camera panning
The player SHALL be able to pan the camera by dragging with the mouse and with WASD or arrow keys. The camera can never move so far that the map leaves the screen.

#### Scenario: Pan with keys
- **WHEN** the player holds D
- **THEN** the view scrolls to the right until the map's right edge is reached

#### Scenario: Clamped at edges
- **WHEN** the player drags the view past the map's top-left corner
- **THEN** the view stops at the map edge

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
