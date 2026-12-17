# garden-vegetables Specification

## Purpose

Defines the basic garden vegetables the farm can grow beyond wheat and tomatoes: which species exist, how they differ in speed and thirst, and what each one must provide to count as a complete part of the game.

## Requirements

### Requirement: Vegetable species
The game SHALL provide these species besides wheat and tomato: carrot, potato, lettuce, radish, onion, cabbage, peas, cucumber, pumpkin and beetroot. Each SHALL be a normal plant species that is planted, watered, harvested and cleared like the existing ones, and SHALL need only water.

#### Scenario: Every vegetable can be planted and grown
- **GIVEN** a dug bed and seeds of a vegetable in the farmer's pack
- **WHEN** the player orders planting and the farmer keeps the plant watered
- **THEN** the plant passes through its stages and reaches ripe

#### Scenario: Harvest gives the vegetable
- **WHEN** the farmer harvests a ripe plant of a vegetable
- **THEN** the harvest item of that vegetable is added to the farmer's pack

#### Scenario: Old saves still load
- **GIVEN** a save made before the vegetables existed
- **WHEN** it is loaded
- **THEN** its wheat and tomato plants are unchanged

### Requirement: Distinct pace and thirst
The vegetables SHALL differ in how long they take to ripen, how often they need water and how many times they can be harvested, so that the choice of crop matters. Radish SHALL ripen faster than every other species, and pumpkin and potato SHALL take longer than tomato. Peas and cucumber SHALL be harvestable more than once; the other new vegetables once.

#### Scenario: Fast and slow crops
- **WHEN** a radish and a pumpkin are planted at the same time and kept watered
- **THEN** the radish is ripe long before the pumpkin

#### Scenario: Thirsty and patient crops
- **WHEN** the same time passes without watering for lettuce and for potato
- **THEN** lettuce becomes thirsty before potato

#### Scenario: Repeat harvests
- **WHEN** peas are harvested once
- **THEN** the plant regrows and can be harvested again, up to its number of harvests

### Requirement: Seeds and harvest items
Each vegetable SHALL have its own seed item and its own harvest item. Seeds SHALL be usable in the pack and quick bar and SHALL plant their own species. Harvest items SHALL be storable but not usable. All of them SHALL stack, with a limit per slot.

#### Scenario: Seeds plant their vegetable
- **WHEN** the active quick bar slot holds carrot seeds and the player paints a dug tile
- **THEN** a carrot plant order is queued

#### Scenario: Harvest items are not seeds
- **WHEN** the player tries to put harvested carrots in the quick bar
- **THEN** they are refused, as for tomatoes

### Requirement: Vegetable art and colour
Each vegetable SHALL have a sprite sheet in the project art style with a frame for every growth stage, a wilting frame and a dead frame, and its own crop marker colour. No two species SHALL share a marker colour.

#### Scenario: Frames resolve
- **WHEN** any stage, wilting or dead state of any vegetable is shown
- **THEN** it resolves to a frame of that vegetable's sheet

#### Scenario: Distinguishable on the bed
- **WHEN** two different vegetables are planted side by side
- **THEN** their markers have different colours

### Requirement: Vegetable knowledge entries
Each vegetable SHALL have a knowledge book entry with sourced real-world facts, so the book lists every vegetable in the game.

#### Scenario: Book lists the vegetables
- **WHEN** the player opens the knowledge book
- **THEN** it lists all twelve species, wheat and tomato included
- **AND** each new entry shows at least one source
