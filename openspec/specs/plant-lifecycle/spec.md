# plant-lifecycle Specification

## Purpose

Defines how planted crops live: each kind of plant is a species with its own stages, durations
and needs, and every plant in the world is advanced by the same rules, so a new species or a new
need can be added without changing the others.

## Requirements

### Requirement: Plant species
Each kind of plant SHALL be a species that defines its stages and how long growth takes to reach each one, its needs, its harvest rules and its art. A planted tile SHALL record only which species it holds and the plant's own progress, so changing a species definition changes every plant of that species, including saved ones.

#### Scenario: Two species behave differently
- **WHEN** a wheat plant and a tomato plant are planted at the same time and are both kept watered
- **THEN** each reaches its ripe stage after its own growth time

#### Scenario: Retuned growth time
- **GIVEN** a saved game with a half-grown tomato plant
- **WHEN** the tomato growth time is changed in the balance config and the game is loaded
- **THEN** the plant's stage follows the new growth time with no other change

### Requirement: Growth stages
A plant SHALL be in exactly one stage, determined by how long it has grown. Stages run in order from freshly planted to ripe. Only the ripe stage can be harvested.

#### Scenario: Stage follows growth
- **WHEN** a plant's growth reaches the threshold of its next stage
- **THEN** the plant is in that stage

#### Scenario: Planted at zero
- **WHEN** a seed is planted
- **THEN** the plant is in its first stage with no growth

### Requirement: Plants grow only while their needs are met
A plant SHALL add growth each game minute only while none of its needs is overdue. Growth is counted across day and night.

#### Scenario: Watered plant grows
- **WHEN** a watered plant lives 100 game minutes with its water need met throughout
- **THEN** it has grown 100 minutes

#### Scenario: Thirsty plant stalls
- **WHEN** a plant's water is overdue for 30 game minutes
- **THEN** it has not grown during those 30 minutes

### Requirement: Water need
Each species SHALL say how often it must be watered and how long it survives after that. A plant is thirsty from the moment its watering interval has elapsed since it was last watered or planted. A freshly planted plant counts as watered when planted.

#### Scenario: Interval elapses
- **GIVEN** a species that needs water every 1 day
- **WHEN** a day has passed since the plant was last watered
- **THEN** the plant is thirsty and stops growing

#### Scenario: Patient and thirsty species
- **WHEN** the same time passes without watering for wheat and for tomato
- **THEN** tomato becomes thirsty before wheat

### Requirement: Wilting and death
A thirsty plant SHALL start wilting when its need has been overdue for part of the species' grace period, and SHALL die when the grace period ends. Watering a thirsty or wilting plant before it dies SHALL satisfy the need and let it grow again, and growth already made is kept. A dead plant stays on its tile until cleared and never grows again.

#### Scenario: Wilting recovers
- **GIVEN** a plant that has been thirsty long enough to wilt
- **WHEN** it is watered before its grace period ends
- **THEN** it is no longer wilting and resumes growing

#### Scenario: Neglect kills
- **WHEN** a plant stays thirsty for its whole grace period
- **THEN** the plant is dead

#### Scenario: Dead plants stay
- **WHEN** a plant has died
- **THEN** its tile still holds the dead plant and cannot be planted

### Requirement: Needs reported by the plant
For any plant, the species SHALL report each current need with an urgency from none to critical, derived from the plant and the current time. Anything that shows or reacts to a need SHALL use this report and not species-specific rules.

#### Scenario: Urgency rises
- **WHEN** a plant's watering deadline is approaching and then passes
- **THEN** its reported water urgency rises, and is critical while it is wilting

#### Scenario: Nothing needed
- **WHEN** a plant has just been watered
- **THEN** it reports no current need

### Requirement: Stage visuals from the species
Each tile with a plant SHALL be drawn from its species' own sprite sheet with the frame for its stage, and a dead or wilting plant SHALL look different from a healthy one. A species' sheet is loaded once. A species whose sheet fails to load falls back to a coloured marker and play continues.

#### Scenario: Growth is visible
- **WHEN** a plant moves from one stage to the next
- **THEN** its tile shows the new stage's sprite

#### Scenario: Missing art
- **WHEN** a species' sprite sheet fails to load
- **THEN** its plants show a coloured marker and the game keeps running

### Requirement: Plant inspection
Clicking a bed tile with a plant SHALL show its species, stage, growth progress toward ripe, and any current need, in the tile panel.

#### Scenario: Inspect a growing plant
- **WHEN** the player clicks a tile holding a growing tomato plant that is due for water
- **THEN** the panel shows tomato, its stage and progress, and that it needs water

### Requirement: Existing saves keep planted tiles
A save made before plants had growth SHALL load with each planted tile as a freshly planted plant of the same species.

#### Scenario: Old save
- **WHEN** a save with wheat planted on three tiles from before this change is loaded
- **THEN** those tiles hold wheat plants in the first stage and the game loads normally
