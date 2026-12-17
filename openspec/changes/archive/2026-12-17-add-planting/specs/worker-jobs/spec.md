# Spec Delta

## MODIFIED Requirements

### Requirement: FIFO job queue
The game SHALL keep one global queue of jobs ordered by creation time. A job has a type, a target and a status: queued, in progress, done or cancelled. The target is a structure, or one tile of a structure. A job may also carry details its type needs, such as an item, a quantity and inventory slots. Done and cancelled jobs leave the queue.

#### Scenario: Order kept
- **WHEN** the player orders job A and then job B
- **THEN** the queue lists A before B, both with status queued

#### Scenario: Job keeps its details
- **WHEN** the player orders a fetch of 20 wheat seeds
- **THEN** the queued job records the item, the quantity and the farmhouse and pack slots involved

#### Scenario: Job targets one tile
- **WHEN** the player orders planting on one tile of a bed
- **THEN** the queued job records the bed and which of its tiles to plant

### Requirement: Jobs panel
The player SHALL be able to open a jobs panel listing every job in the queue in FIFO order, showing its type, target, status (queued, in progress, or waiting because it cannot be reached) and progress, with a cancel button for each job. Jobs that move items also show the item and quantity. Plant jobs show the crop and the tile.

#### Scenario: Panel reflects queue
- **WHEN** the player opens the jobs panel with two queued jobs
- **THEN** both are listed oldest first with status and a cancel button

#### Scenario: Progress shown
- **WHEN** the farmer is halfway through a job
- **THEN** the jobs panel shows that job as in progress at about 50%

#### Scenario: Transfer job described
- **WHEN** a fetch of 20 wheat seeds is queued
- **THEN** the jobs panel lists it as a fetch of 20 wheat seeds at the farmhouse

#### Scenario: Plant job described
- **WHEN** a plant job for wheat on a bed tile is queued
- **THEN** the jobs panel lists it as planting wheat at that bed tile

### Requirement: Job progress on the map
While a job is in progress and has any progress, the game SHALL draw a progress bar over the job's target on the map. For a job that targets one tile, the bar is drawn over that tile.

#### Scenario: Progress bar visible
- **WHEN** the farmer is working on a dig job
- **THEN** a progress bar over the bed fills as work accumulates
- **AND** it disappears when the job is done or cancelled

#### Scenario: Progress over a tile
- **WHEN** the farmer is working on a plant job
- **THEN** the progress bar is drawn over the tile being planted
