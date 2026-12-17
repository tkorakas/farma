# Spec Delta

## MODIFIED Requirements

### Requirement: Crop per bed tile
Each tile of a bed SHALL be either empty or planted with one crop. Each kind of seed plants its own species: wheat seeds plant wheat, tomato seeds plant tomatoes, carrot seeds plant carrots, and so on for every species in the game. Tiles of the same bed can hold different crops. A new bed has every tile empty.

#### Scenario: Mixed bed
- **WHEN** the farmer plants wheat on one tile of a dug bed and tomatoes on another
- **THEN** each tile keeps its own crop

#### Scenario: New bed is empty
- **WHEN** the player places a new bed
- **THEN** none of its tiles is planted

#### Scenario: Seed picks the species
- **WHEN** the farmer plants carrot seeds and then pumpkin seeds on two tiles
- **THEN** one tile holds a carrot plant and the other a pumpkin plant

### Requirement: Crop visuals
A tile with a queued or in-progress plant job SHALL show a faint marker. A planted tile SHALL show a marker in its crop's colour over the dug-soil colour, and every species SHALL have a different colour.

#### Scenario: Pending then planted
- **WHEN** a plant job for wheat is queued and later completes
- **THEN** the tile shows the faint pending marker while queued
- **AND** the wheat marker once planted

#### Scenario: Cancelled order
- **WHEN** the player cancels a queued plant job
- **THEN** the tile's pending marker disappears and the reserved seed is free again

#### Scenario: Colours differ
- **WHEN** any two species are planted
- **THEN** their markers are different colours
