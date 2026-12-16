# Proposal

## Why

The core of the game is "orders from above": the player gives orders and the farmer carries them
out. This change adds the first agent and the job system, with one sample job (digging a bed), so
the order → queue → work loop exists and is tested before crops and animals build on it. First
part of milestone 2 in `docs/DESIGN.md`.

## What Changes

- **The farmer**: one agent who walks the map with tile pathfinding and carries out jobs. The
  farmer works fixed hours (06:00–20:00 game time). Outside those hours they take no jobs and stay
  in the farmhouse.
- **Job queue**: one global FIFO queue. When free and on shift, the farmer takes the oldest job
  they can reach. A job is queued, in progress, done or cancelled, and takes a set amount of work
  time once the farmer is at the target.
- **Beds**: the starting map has pre-placed beds of untilled ground. The player can mark out new
  beds with a Bed tool. Every bed starts untilled.
- **Sample job, Dig**: the player selects an untilled bed and orders "Dig", which queues a dig
  job. When the farmer finishes it, the bed becomes dug soil (later changes allow planting in it).
- **Cancel**: the player can cancel a queued or in-progress job. Cancelling drops the job and any
  progress it had made.
- **UI**: a Bed tool, a Dig action in the tile panel, a jobs panel (list with status and cancel),
  and a progress bar on the map while a job is being worked on.

## Capabilities

### New Capabilities
- `worker-jobs`: the farmer agent, pathfinding and movement, work hours, the FIFO job queue, job
  lifecycle, work timing, cancelling and the jobs panel.
- `beds`: bed placement, bed states (untilled → dug), the Dig job, and how beds are shown and
  inspected.

### Modified Capabilities
- `farm-map`: the starting layout also contains pre-placed beds.

## Non-goals (later changes)

- Crops: planting, watering, growth and harvest (a separate `add-crops` change).
- Farmhouse storage, inventory and seeds.
- Job priorities set by the player, and farmer energy or sleep.
- Farmer info panel, removing or demolishing beds.

## Impact

- `src/sim`: farmer agent, pathfinding, job queue, beds, new commands, plus tests.
- `src/render`: farmer view, bed rendering, job progress bars, bed placement preview.
- `src/ui`: build toolbar (Bed), Dig action on the tile panel, jobs panel.
- Builds on `add-game-skeleton` (archived 2026-12-16): the `farm-map` and `game-clock` specs.
- `add-chickens-and-storage` currently names `add-farmer-jobs-and-crops` as a dependency, and it
  needs updating once `add-crops` exists.
