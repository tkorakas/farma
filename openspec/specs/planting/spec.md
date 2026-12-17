# planting Specification

## Purpose

Defines how the player puts seeds into prepared soil: per-tile crops on beds, the seed brush that
orders planting, and the plant job the farmer carries out. Crop growth comes in a later change.

## Requirements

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

### Requirement: Plantable tile
A bed tile SHALL be plantable only when its bed is dug, the tile is empty and no plant job is queued or in progress for it.

#### Scenario: Untilled bed
- **WHEN** the bed is untilled
- **THEN** none of its tiles is plantable

#### Scenario: Already ordered
- **WHEN** a plant job is queued for a tile
- **THEN** that tile is not plantable until the job leaves the queue without planting it

### Requirement: Seed brush
When the active quick bar slot holds seeds and the select tool is in use, a left press that starts on a bed tile SHALL begin a planting stroke. The stroke lasts until the button is released and orders planting on every bed tile the cursor passes over.

#### Scenario: Drag across a bed
- **WHEN** wheat seeds are the active slot and the player drags across 4 plantable tiles of a dug bed
- **THEN** 4 plant jobs for wheat are queued, one per tile

#### Scenario: Single click
- **WHEN** wheat seeds are the active slot and the player clicks one plantable bed tile
- **THEN** one plant job for that tile is queued

#### Scenario: Fast drag does not skip tiles
- **WHEN** the cursor moves several tiles between two pointer updates
- **THEN** every tile on the line between the two positions is treated as passed over

#### Scenario: Press off a bed
- **WHEN** wheat seeds are the active slot and the player clicks a grass tile
- **THEN** no job is queued and the tile is inspected as usual

#### Scenario: Other items do not paint
- **WHEN** the active slot holds fertilizer and the player clicks a dug bed tile
- **THEN** no job is queued and the tile is inspected as usual

### Requirement: One order per tile per stroke
During a stroke, each tile SHALL be considered once, the first time the cursor enters it. Tiles that are not plantable are skipped.

#### Scenario: Drag back and forth
- **WHEN** the player drags over the same tile three times in one stroke
- **THEN** at most one plant job for that tile is queued

### Requirement: Seed supply for a stroke
Each plant order SHALL need one seed from the active pack slot that is not already reserved. When the slot has no free seeds left, the rest of the stroke queues nothing.

#### Scenario: Running out mid-stroke
- **WHEN** the active slot has 3 free wheat seeds and the player drags across 5 plantable tiles
- **THEN** plant jobs are queued for the first 3 tiles entered
- **AND** the other 2 tiles are skipped

### Requirement: Refusal notice after a stroke
When a stroke skips at least one bed tile, the game SHALL show one notice when the stroke ends, giving the reason for the first skipped tile: the bed is not dug, the tile is already planted or ordered, or the slot is out of seeds.

#### Scenario: Planting on undug soil
- **WHEN** the player paints wheat seeds onto an untilled bed
- **THEN** no plant job is queued
- **AND** a notice says the bed must be dug first

#### Scenario: Out of seeds
- **WHEN** a stroke runs out of free wheat seeds
- **THEN** a notice says the farmer has no more wheat seeds

#### Scenario: Nothing skipped
- **WHEN** every tile a stroke passes over is planted or ordered successfully
- **THEN** no notice is shown

### Requirement: Dig offered from the notice
The notice for a bed that is not dug SHALL offer a Dig action when the bed has no dig job. Pressing it orders Dig for that bed and closes the notice. If the bed already has a dig job, the notice says the bed is waiting to be dug and offers no action.

#### Scenario: Dig from the notice
- **WHEN** the "dig this bed first" notice is shown for an untilled bed and the player presses Dig
- **THEN** one dig job for that bed is added to the end of the job queue
- **AND** the notice closes

#### Scenario: Dig already ordered
- **WHEN** the player paints seeds onto an untilled bed that already has a queued dig job
- **THEN** the notice says the bed is waiting to be dug and has no Dig action

### Requirement: Plant job
A plant job SHALL target one bed tile and record the seed type and pack slot. The farmer works it standing on that tile for 10 game minutes. When it completes, one seed is removed from the pack slot and the tile is planted with the matching crop.

#### Scenario: Plant completes
- **WHEN** the farmer finishes a plant job for wheat on a tile, using pack slot 1 holding 20 wheat seeds
- **THEN** the tile is planted with wheat
- **AND** pack slot 1 holds 19 wheat seeds

#### Scenario: Seeds gone before planting
- **WHEN** a plant job's pack slot no longer holds its seed type
- **THEN** the job leaves the queue and the tile stays empty

#### Scenario: Ordering while paused
- **WHEN** the game is paused and the player paints seeds onto a dug bed
- **THEN** the plant jobs appear in the queue without unpausing the game

### Requirement: Plant order is checked by the game
A plant order SHALL be refused, changing nothing, if the tile is not plantable, the pack slot does not hold seeds, the slot has a pending store, or the slot has no unreserved seeds.

#### Scenario: Stale order refused
- **WHEN** two plant orders for the same tile arrive in one step
- **THEN** only the first queues a job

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
