# Spec Delta

## MODIFIED Requirements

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

### Requirement: Bed visuals
Untilled and dug beds SHALL each be drawn from their own soil art, distinct from grass, path and other structures, with a rim showing the bed's outer edge. Where art is missing they SHALL be drawn in flat colours with an outline.

#### Scenario: Digging changes the look
- **WHEN** a dig job on a bed completes
- **THEN** the bed is drawn in the dug-soil art

#### Scenario: Fallback colours
- **WHEN** the bed sheet fails to load
- **THEN** beds are drawn in their flat colours with an outline
