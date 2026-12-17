# plant-care Specification

## Purpose

Lets the player care for plants by order: water thirsty plants, harvest ripe ones and clear
spent or dead ones. Nothing is done unless the player orders it.

## Requirements

### Requirement: Care tools
The toolbar SHALL offer Water, Harvest and Clear tools. With one active, a left press that starts on a bed tile begins a stroke that orders that care on every bed tile the cursor passes over, the same way the seed brush does. A press that starts off a bed inspects the tile as usual.

#### Scenario: Drag to water
- **WHEN** Water is active and the player drags over 4 planted tiles that can be watered
- **THEN** 4 water jobs are queued, one per tile

#### Scenario: Each tile once per stroke
- **WHEN** a stroke passes over the same tile three times
- **THEN** at most one job is queued for it

#### Scenario: Press off a bed
- **WHEN** a care tool is active and the player clicks a grass tile
- **THEN** no job is queued and the tile is inspected

### Requirement: Water job
A water job SHALL target one planted tile and be worked by the farmer standing on it for a short time. Completing it sets the plant's last-watered time to now. A tile can be watered only when it holds a living plant that is not already queued for watering. Watering a plant that is not yet due is allowed and restarts its interval.

#### Scenario: Water completes
- **WHEN** the farmer finishes a water job on a thirsty plant
- **THEN** the plant is no longer thirsty and its hint disappears

#### Scenario: Plant died first
- **WHEN** a plant dies while its water job is queued
- **THEN** the job leaves the queue without effect

### Requirement: Harvest job
A harvest job SHALL target one ripe plant. When it completes, the species' yield is added to the farmer's pack. A plant that regrows returns to its growing stage with one fewer harvest left, and a plant with no harvests left becomes spent.

#### Scenario: Harvest a regrowing plant
- **GIVEN** a ripe tomato plant with 3 harvests left
- **WHEN** the farmer completes a harvest job on it
- **THEN** the yield is in the pack and the plant is growing again with 2 harvests left

#### Scenario: Last harvest
- **WHEN** a plant's final harvest completes
- **THEN** the yield is in the pack and the plant is spent

#### Scenario: Not ripe
- **WHEN** the player orders harvest on a plant that is not ripe
- **THEN** no job is queued

### Requirement: Pack capacity for harvests
A harvest SHALL be refused when the farmer's pack cannot hold its yield, counting yields already reserved by queued harvest jobs.

#### Scenario: Pack full
- **WHEN** the pack has no room for another tomato yield and the player orders a harvest
- **THEN** no job is queued and a notice says the pack is full

### Requirement: Clear job
A clear job SHALL target one spent or dead plant. When it completes, the tile is empty and can be planted.

#### Scenario: Clear a dead plant
- **WHEN** the farmer finishes a clear job on a dead plant
- **THEN** the tile is empty and can be planted again

#### Scenario: Living plants are not cleared
- **WHEN** the player orders clear on a growing plant
- **THEN** no job is queued

### Requirement: Care refusals
When a stroke skips a bed tile, one notice SHALL explain the first skip when the stroke ends: nothing planted, not thirsty-or-living, not ripe, not spent or dead, already ordered, or pack full.

#### Scenario: Nothing planted
- **WHEN** the player drags Water over an empty dug bed
- **THEN** no jobs are queued and a notice says nothing is planted there

### Requirement: Care from a hint
A notice or the tile panel for a plant with a need SHALL offer the matching action in one click: Water for a thirsty plant, Harvest for a ripe one, Clear for a spent or dead one.

#### Scenario: Water from the tile panel
- **WHEN** the player selects a thirsty plant and presses Water
- **THEN** one water job for that tile is queued

### Requirement: Care jobs in the queue
Care jobs SHALL appear in the jobs panel like other jobs ("Water tomato", "Harvest wheat", "Clear tile"), show progress on their tile while worked, and be cancellable.

#### Scenario: Cancel
- **WHEN** the player cancels a queued harvest job
- **THEN** the job leaves the queue and the plant stays ripe
