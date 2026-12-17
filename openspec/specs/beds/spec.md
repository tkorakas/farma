# beds Specification

## Purpose

Defines beds: rectangular plots of farm ground that the player marks out and the farmer prepares
by digging, so that later capabilities (crops) have soil to plant in.

## Requirements

### Requirement: Bed is a plot of tiles
A bed SHALL be a rectangle of 1×1 up to 6×6 tiles with a state, untilled or dug. A bed's tiles are walkable and hold no other structure.

#### Scenario: Bed is walkable
- **WHEN** a tile belongs to a bed
- **THEN** the tile is walkable

### Requirement: Place a new bed
The player SHALL be able to choose the Bed tool and drag a rectangle on the map to place a new untilled bed. Every tile in it must be in bounds, plain grass terrain (not path or yard) and free of structures, and the rectangle may be at most 6×6. Escape or right-click leaves the tool without placing.

#### Scenario: Valid placement
- **WHEN** the player drags a 3×2 rectangle over free grass with the Bed tool
- **THEN** a 3×2 untilled bed appears there

#### Scenario: Invalid placement
- **WHEN** the dragged rectangle covers a path tile, a yard tile, a structure or an existing bed
- **THEN** the preview is shown as invalid and releasing places nothing

#### Scenario: Size clamped
- **WHEN** the player drags further than 6 tiles in a direction
- **THEN** the preview stops growing at 6 tiles in that direction

### Requirement: Order Dig on a bed
When the player inspects an untilled bed with no dig job, the tile panel SHALL offer a Dig action that queues one dig job for the whole bed. A bed can have at most one dig job at a time, and dug beds offer no Dig action.

#### Scenario: Dig queued
- **WHEN** the player clicks an untilled bed and presses Dig
- **THEN** one dig job for that bed is added to the end of the job queue

#### Scenario: No duplicate job
- **WHEN** the bed already has a queued or in-progress dig job
- **THEN** the tile panel shows the job's status instead of the Dig action

#### Scenario: Ordering while paused
- **WHEN** the game is paused and the player orders Dig
- **THEN** the job appears in the queue without unpausing the game

### Requirement: Dig job
A dig job SHALL need 20 game minutes of work per bed tile. The farmer works it standing on any tile of the bed. When it completes, the bed becomes dug.

#### Scenario: Dig a 3×2 bed
- **WHEN** the farmer works a dig job on a 3×2 bed
- **THEN** the job completes after 120 minutes of work
- **AND** the bed's state changes from untilled to dug

### Requirement: Bed visuals
Untilled and dug beds SHALL each be drawn from their own soil art, distinct from grass, path and other structures, with a rim showing the bed's outer edge. Where art is missing they SHALL be drawn in flat colours with an outline.

#### Scenario: Digging changes the look
- **WHEN** a dig job on a bed completes
- **THEN** the bed is drawn in the dug-soil art

#### Scenario: Fallback colours
- **WHEN** the bed sheet fails to load
- **THEN** beds are drawn in their flat colours with an outline

### Requirement: Bed inspection
Clicking a bed tile SHALL show in the tile panel that the tile belongs to a bed, the bed's size and its state. For a dug bed it also shows the clicked tile's crop: empty, planting ordered (with the crop), or planted (with the crop).

#### Scenario: Inspect untilled bed
- **WHEN** the player clicks a tile of an untilled 4×3 bed
- **THEN** the tile panel shows "Bed", "4×3" and "Untilled"

#### Scenario: Inspect planted tile
- **WHEN** the player clicks a tile of a dug bed planted with wheat
- **THEN** the tile panel shows "Dug" and that the tile holds wheat

#### Scenario: Inspect empty dug tile
- **WHEN** the player clicks an empty tile of a dug bed
- **THEN** the tile panel shows "Dug" and that the tile is empty
