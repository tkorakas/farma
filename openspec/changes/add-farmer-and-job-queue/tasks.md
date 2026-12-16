# Tasks

## 1. Beds in the sim

- [x] 1.1 Add `sim/tuning.ts` (work hours, dig minutes per tile, max bed size) and the `bed` structure kind with a bed state (`untilled`/`dug`), non-solid, and verify with a unit test that bed tiles are walkable and show as occupied
- [x] 1.2 Implement `canPlaceBed` (in bounds, grass, free of structures, 1×1–6×6) and the `placeBed` command, and verify with unit tests for valid, path-overlap, structure-overlap, bed-overlap and over-size cases
- [x] 1.3 Add two untilled starting beds near the farmhouse to the layout generator, and verify with tests that exactly two untilled beds exist and both are reachable on foot from the door tile (using a BFS helper in the test until 2.1 lands)

## 2. Pathfinding and the farmer

- [x] 2.1 Implement deterministic 4-neighbour A* to the nearest of a set of goal tiles over `isWalkable`, and verify with unit tests: path around the farmhouse equals the shortest length, unreachable goal returns null, same inputs give the same path
- [x] 2.2 Add the farmer to `GameState` (on the door tile, idle, at game start) with movement of one tile per step and `prevX/prevY` for interpolation, and verify with a unit test that a given path is walked in exactly its length in steps
- [x] 2.3 Implement work hours: at 20:00 the farmer keeps the job and its progress, walks to the door and goes home; at 06:00 they come out and resume. Verify with unit tests stepping across 20:00 and 06:00, including "job ordered at 22:00 isn't worked until 06:00"

## 3. Job queue

- [x] 3.1 Implement the job data model, `nextJobId`, the per-type handler table and the dig handler (work spots = bed tiles, 20 min × tiles, completion sets bed to dug), and verify with unit tests of the handler on a 3×2 bed (120 minutes)
- [x] 3.2 Implement the `orderDig` command (only on an untilled bed with no dig job) and the `cancelJob` command (removes the job, loses progress, frees the farmer), and verify with unit tests for duplicate orders, dug beds, cancelling queued and in-progress jobs, and both commands applying while paused
- [x] 3.3 Implement assignment (oldest reachable queued job), walk → work → complete in the step, the idle re-scan throttle, dropping invalid jobs, and `isJobReachable`, and verify with unit tests: FIFO beats distance, unreachable skipped and stays queued, walking adds no progress, completion frees the farmer for the next job
- [x] 3.4 Emit a `structuresChanged` sim event on bed placement and dig completion, and extend the determinism test to order and dig beds at two frame rates and reach identical state

## 4. Rendering

- [x] 4.1 Draw beds on the structure layer with distinct untilled/dug colours and outline, redrawn on `structuresChanged`, and verify in the browser that digging changes the bed's colour
- [x] 4.2 Add the farmer view (circle, interpolated with `loop.alpha`, hidden at home), and verify in the browser that the farmer moves smoothly at 1× and 4× and disappears at night
- [x] 4.3 Draw job progress bars over targets of in-progress jobs with progress, and verify in the browser that the bar fills during digging and disappears on completion or cancel

## 5. Input and UI

- [x] 5.1 Add the bottom toolbar with a Bed tool and the `select`/`bed` tool mode in `Game`; in bed mode left-drag draws a valid/invalid preview clamped to 6×6 and sends `placeBed` on release, middle-drag and keys still pan, Escape/right-click exits. Verify manually: valid, invalid and over-size drags, and that panning still works
- [x] 5.2 Extend the tile panel with the bed section (Bed, size, state) and a Dig button, or the dig job's status when one exists, and verify manually including ordering while paused
- [x] 5.3 Build the jobs panel (toggle button and key J) listing jobs oldest first with type, target, status incl. "Waiting: unreachable", progress % and cancel, and verify manually plus a unit test for the `J` key mapping
- [x] 5.4 Update `README.md` controls (Bed tool, Dig, Jobs panel, J) and verify the documented controls work as written

## 6. Integration check

- [x] 6.1 Play-through: start a game, place a new bed, order Dig on it and on a starting bed, watch the farmer dig both in order, cancel one mid-way, let the shift end at 20:00 and resume at 06:00; confirm `pnpm test`, `pnpm run lint` and `pnpm run typecheck` pass with no console errors

## Workflow follow-up

- Archive this change after review, so `worker-jobs` and `beds` become main specs for `add-crops` and `add-chickens-and-storage` to modify.
- Create `add-crops` (planting, watering, growth, harvest, storage, seeds) and update `add-chickens-and-storage` to depend on it instead of the removed `add-farmer-jobs-and-crops`.
