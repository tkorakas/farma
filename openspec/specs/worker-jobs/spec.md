# worker-jobs Specification

## Purpose

Defines the farmer who carries out the player's orders, and the job queue that turns those orders
into work: how jobs are queued, picked, worked, finished and cancelled.

## Requirements

### Requirement: One farmer
A new game SHALL have exactly one farmer. On Day 1 at 06:00 the farmer stands on the tile outside the farmhouse door, with no job.

#### Scenario: Farmer at start
- **WHEN** a new game starts
- **THEN** there is exactly one farmer
- **AND** the farmer is on the farmhouse door tile and is idle

### Requirement: Farmer is drawn on the map
The farmer SHALL be drawn as a simple shape distinct from terrain and structures, moving smoothly between tiles instead of jumping. While at home off-shift the farmer is not drawn.

#### Scenario: Farmer visible while working
- **WHEN** the farmer is on shift
- **THEN** the farmer is drawn on the tile they occupy

### Requirement: Tile pathfinding
The farmer SHALL move between walkable tiles in the four cardinal directions, one tile per game minute, along a shortest path. The farmer never enters a tile that is not walkable.

#### Scenario: Walk around the farmhouse
- **WHEN** the farmer must reach a tile on the far side of the farmhouse
- **THEN** the farmer walks around the farmhouse footprint
- **AND** the number of minutes taken equals the shortest walkable path length

#### Scenario: Unreachable target
- **WHEN** no walkable path exists to a target
- **THEN** the farmer does not start walking toward it

### Requirement: Work hours
The farmer SHALL work from 06:00 to 20:00 game time. At 20:00 the farmer stops the current job (keeping its progress), walks to the farmhouse door and goes inside. At 06:00 the farmer comes out of the door tile and resumes work.

#### Scenario: End of shift
- **WHEN** the clock reaches 20:00 while the farmer is digging
- **THEN** the farmer stops working, walks to the farmhouse door and goes inside
- **AND** the job keeps its progress and stays assigned

#### Scenario: Start of shift
- **WHEN** the clock reaches 06:00 and a job is waiting
- **THEN** the farmer leaves the farmhouse and walks to that job

#### Scenario: No work off-shift
- **WHEN** the player orders a job at 22:00
- **THEN** the job is queued and nothing works on it until 06:00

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

### Requirement: Job assignment
When the farmer is on shift and has no job, the farmer SHALL take the oldest queued job whose target they can reach. That job becomes in progress. Jobs the farmer cannot reach stay queued and are skipped.

#### Scenario: Oldest job first
- **WHEN** the farmer is free and jobs A (older) and B (newer) are both reachable
- **THEN** the farmer takes A, even if B is closer

#### Scenario: Unreachable job skipped
- **WHEN** the oldest queued job cannot be reached and a newer one can
- **THEN** the farmer takes the newer one and the oldest stays queued

#### Scenario: Idle when nothing to do
- **WHEN** the farmer is on shift and there is no reachable queued job
- **THEN** the farmer stays where they are, idle

### Requirement: Work timing
A job SHALL need a set amount of work time, in game minutes, that only accumulates while the farmer is at the job's work spot and working. When the accumulated work reaches the required amount, the job's effect is applied and the job is done.

#### Scenario: Job completes
- **WHEN** the farmer has worked on a job for its full required time
- **THEN** the job's effect is applied to the map and the job leaves the queue
- **AND** the farmer becomes free and looks for the next job

#### Scenario: Walking is not work
- **WHEN** the farmer is still walking to a job
- **THEN** the job's progress does not increase

### Requirement: Cancel a job
The player SHALL be able to cancel any queued or in-progress job. A cancelled job leaves the queue immediately, its progress is lost and its effect is never applied. If the farmer was on it, the farmer becomes free.

#### Scenario: Cancel in progress
- **WHEN** the player cancels the job the farmer is working on
- **THEN** the job leaves the queue, the target is unchanged
- **AND** the farmer looks for the next job

#### Scenario: Cancel while paused
- **WHEN** the game is paused and the player cancels a queued job
- **THEN** the job disappears from the jobs panel without unpausing the game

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
