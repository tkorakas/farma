# order-markers Specification
## Purpose

Shows the player, on the map, which tiles already have a care order waiting or under way and what kind it is, so they can tell at a glance where they have already pressed water, harvest or clear.

## Requirements

### Requirement: Marker on every ordered tile
A tile with a queued or in-progress water, harvest or clear order SHALL show an order marker on that tile. A tile with no such order SHALL show none.

#### Scenario: Order placed
- **WHEN** the player orders a plant watered
- **THEN** a marker appears on that plant's tile immediately, before the farmer moves

#### Scenario: Order finished
- **WHEN** the farmer completes the order
- **THEN** the marker disappears

#### Scenario: Order cancelled
- **WHEN** the order is cancelled or becomes invalid
- **THEN** the marker disappears

### Requirement: Icon shows the kind of order
The marker SHALL use a different icon for each kind of order: water, harvest and clear.

#### Scenario: Different orders
- **WHEN** one tile has a water order and another has a harvest order
- **THEN** the two markers show different icons

### Requirement: Queued and active orders look different
A queued order SHALL be drawn dimmed, and an order the farmer has started SHALL be drawn at full strength.

#### Scenario: Farmer starts the order
- **WHEN** the farmer begins working on a queued order
- **THEN** its marker changes from dimmed to full strength

### Requirement: Marker is distinct from the need hint
The marker SHALL be drawn apart from the plant's need hint and SHALL NOT replace or hide it. The need hint continues to follow its own rules.

#### Scenario: Thirsty plant with a water order
- **WHEN** a thirsty plant has a queued water order
- **THEN** the tile shows both the need hint and the order marker

### Requirement: Markers stay readable and cheap
Markers SHALL be drawn over the map, follow the camera, and not block clicks on the map beneath them.

#### Scenario: Click through
- **WHEN** the player clicks a tile whose marker is showing
- **THEN** the tile is selected as usual

#### Scenario: Pan and zoom
- **WHEN** the player pans or zooms the map
- **THEN** markers stay on their tiles

### Requirement: Missing art degrades gracefully
If the marker art cannot be loaded, the game SHALL keep running and SHALL still show a simple fallback marker for each ordered tile.

#### Scenario: Sheet fails to load
- **WHEN** the order marker sheet is missing or invalid
- **THEN** an error is logged once
- **AND** ordered tiles still show a plain marker
