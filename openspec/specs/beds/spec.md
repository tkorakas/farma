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
The player SHALL be able to choose the Bed tool and drag a rectangle on the map to place a new untilled bed. Every tile in it must be in bounds, plain grass terrain (not path or yard) and free of structures, and the rectangle may be at most 6×6. No tile of another bed may lie in the ring of tiles around the rectangle, sides and corners included. Escape or right-click leaves the tool without placing.

#### Scenario: Valid placement
- **WHEN** the player drags a 3×2 rectangle over free grass with the Bed tool
- **THEN** a 3×2 untilled bed appears there

#### Scenario: Invalid placement
- **WHEN** the dragged rectangle covers a path tile, a yard tile, a structure or an existing bed
- **THEN** the preview is shown as invalid and releasing places nothing

#### Scenario: Size clamped
- **WHEN** the player drags further than 6 tiles in a direction
- **THEN** the preview stops growing at 6 tiles in that direction

#### Scenario: Touching another bed's side
- **WHEN** the dragged rectangle shares an edge with an existing bed
- **THEN** the preview is shown as invalid and releasing places nothing

#### Scenario: Touching another bed's corner
- **WHEN** the dragged rectangle touches an existing bed only diagonally, corner to corner
- **THEN** the preview is shown as invalid and releasing places nothing

#### Scenario: One-tile walkway
- **WHEN** exactly one tile of grass separates the dragged rectangle from every existing bed
- **THEN** the bed is placed

#### Scenario: Next to path, yard or fence
- **WHEN** the dragged rectangle is on grass and directly beside a path tile, a yard tile or the fence
- **THEN** the bed is placed

#### Scenario: Older beds that touch
- **WHEN** a loaded game holds two beds that touch each other
- **THEN** both beds stay as they are and keep working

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

### Requirement: Keep-out ring while placing
While the Bed tool is active, the game SHALL faintly shade every grass tile that is next to an existing bed (sides or corners) and not part of a bed, to show where a new bed may not go. The shading SHALL disappear when the player leaves the Bed tool.

#### Scenario: Bed tool chosen
- **WHEN** the player chooses the Bed tool
- **THEN** the tiles around each existing bed are shaded

#### Scenario: Bed tool left
- **WHEN** the player presses Escape or picks another tool
- **THEN** the shading is gone

#### Scenario: New bed placed
- **WHEN** the player places a bed while the Bed tool stays active
- **THEN** the tiles around the new bed are shaded as well

### Requirement: Size shown while dragging
While the player drags a bed rectangle, the preview SHALL show its size as width × height in tiles, for valid and invalid previews alike.

#### Scenario: Dragging a 4×3 rectangle
- **WHEN** the player drags a 4×3 rectangle with the Bed tool
- **THEN** the preview shows "4×3"

### Requirement: Remove a bed
When the player inspects a bed, the tile panel SHALL offer a Remove action. Removing a bed turns its tiles back into plain grass at once, loses any plants in it and cancels every queued or in-progress job that targets the bed. It works while paused.

#### Scenario: Remove an untilled bed
- **WHEN** the player clicks an untilled bed and presses Remove
- **THEN** the bed is gone and its tiles are grass

#### Scenario: Jobs on the bed are cancelled
- **WHEN** a bed with a queued dig job, or queued plant or care orders, is removed
- **THEN** those jobs leave the job queue and their order markers disappear
- **AND** a farmer working one of them stops and becomes free

#### Scenario: Removing while paused
- **WHEN** the game is paused and the player removes a bed
- **THEN** the bed is gone without unpausing the game

#### Scenario: Space can be reused
- **WHEN** a bed has been removed
- **THEN** a new bed may be placed on its tiles, subject to the usual placement rules

### Requirement: Confirm removing a dug bed
Removing a dug bed SHALL need a second press. The first press turns the action into a confirm step in the tile panel. It says how many plants will be lost, or that the dug soil will be lost if there are none. The confirm step SHALL be cancelled when the player selects another tile or closes the panel. No browser dialog is used.

#### Scenario: Dug bed with plants
- **WHEN** the player presses Remove on a dug bed holding 5 plants
- **THEN** the bed stays, and the panel asks for confirmation mentioning 5 plants
- **AND** pressing confirm removes the bed

#### Scenario: Confirmation abandoned
- **WHEN** the panel asks for confirmation and the player selects another tile
- **THEN** nothing is removed, and the bed shows the plain Remove action next time it is inspected

#### Scenario: Untilled bed needs no confirmation
- **WHEN** the player presses Remove on an untilled bed
- **THEN** the bed is removed on that first press
