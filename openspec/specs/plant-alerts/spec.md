# plant-alerts Specification

## Purpose

Tells the player, on the map, when a plant needs something and how urgent it is, so the player
can order care before plants are lost.

## Requirements

### Requirement: Need hint above the plant
A plant with a current need SHALL show a hint icon for that need above its tile, the water need as a drop. A plant with no current need SHALL show none.

#### Scenario: Hint appears
- **WHEN** a plant becomes thirsty
- **THEN** a drop appears above its tile

#### Scenario: Hint clears
- **WHEN** the plant is watered
- **THEN** the drop disappears

### Requirement: Urgency shown by colour and glow
The hint SHALL grow more urgent as the need does: calm while the deadline is approaching, red with a glow once the plant is wilting.

#### Scenario: Becoming critical
- **WHEN** a thirsty plant starts wilting
- **THEN** its drop turns red and glows

#### Scenario: Gentle early warning
- **WHEN** a plant is approaching its watering deadline
- **THEN** its drop is shown without the red glow

### Requirement: Hints work for every species and need
Hints SHALL come only from the needs each plant reports, so a new species or need needs no hint-specific rules, only an icon for a new kind of need.

#### Scenario: New species
- **WHEN** a species is added with a water need
- **THEN** its plants show hints with no change to hint behaviour

### Requirement: Hints stay readable and cheap
Hints SHALL be drawn over the map and follow the camera, and SHALL not block clicks on the map beneath them.

#### Scenario: Click through
- **WHEN** the player clicks on a tile whose hint is showing
- **THEN** the tile is selected as usual

#### Scenario: Pan and zoom
- **WHEN** the player pans or zooms the map
- **THEN** hints stay above their plants
