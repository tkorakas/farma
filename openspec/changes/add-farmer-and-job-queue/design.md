# Design

## Context

Builds on the skeleton (archived `add-game-skeleton`): a deterministic `sim` with one step per game
minute, player actions as queued command objects, a flat typed-array map with structures by id,
Pixi rendering of a cached terrain layer plus a structure layer, and Preact panels that read state
and send commands. `sim` may not import `render` or `ui`. See proposal.md for scope and the specs
for required behaviour.

## Goals / Non-Goals

**Goals:**
- A job system that later job types (plant, water, harvest, feed, collect eggs) slot into without
  changing the queue, assignment or UI code.
- Agent and job state kept as plain serializable data in `GameState`, so saving (milestone 7)
  needs no rework.

**Non-Goals:**
- More than one worker. The data model allows a list of agents, but assignment logic is written
  for one farmer and not tuned for several.
- Path caching or flow fields. The 40×30 map is small enough for plain A*.

## Decisions

### 1. Beds are non-solid structures
A bed is a structure with `kind: 'bed'`, `solid: false` and an extra `bed` field holding its
state (`'untilled' | 'dug'`). This reuses the existing footprint, overlap check, `structureId`
lookup, walkability and tile panel, and the starting layout just calls `placeStructure` twice.
- *Alternative:* a separate per-tile soil layer. That's closer to what crops will eventually need
  (per-tile water, per-tile plants), but it duplicates the footprint logic now. Crops can add a
  per-tile layer under a bed when they need it, so this choice doesn't block them.
- Bed placement validation (in bounds, grass, free, ≤ 6×6) is a pure `sim` function, `canPlaceBed`,
  used both by the `placeBed` command and by the render-side preview, so the preview never
  disagrees with the result.

### 2. Jobs as data, with a per-type handler table
```ts
type JobStatus = 'queued' | 'inProgress';            // done/cancelled jobs are removed
interface Job { id: number; type: JobType; target: number /* structure id */;
                status: JobStatus; workDone: number; createdTick: number }
interface JobType handlers {
  workRequired(state, job): number;                  // dig: 20 × bed tiles
  workSpots(state, job): TilePos[];                  // dig: every tile of the bed
  isValid(state, job): boolean;                      // dig: bed exists and is untilled
  complete(state, job): void;                        // dig: bed.state = 'dug'
}
```
`state.jobs` is an array in creation order (ids from `state.nextJobId`), so FIFO is array order.
Adding a job type later means adding one entry to the handler table.
- *Alternative:* classes with methods per job. These don't serialize cleanly, so they'd fight
  the save system.
- Jobs whose `isValid` turns false (for example, the target disappears) are dropped at the start of
  the next step. Nothing triggers this yet, but demolish will.

### 3. Farmer as a small state machine
```ts
interface Farmer { x: number; y: number; prevX: number; prevY: number;
                   path: TilePos[]; jobId: number | null;
                   activity: 'idle' | 'walking' | 'working' | 'goingHome' | 'home' }
```
Each step, after commands are applied and the clock is advanced:
1. **Shift check.** If `minute ≥ 20:00` or `< 06:00` and not home: drop the current path, keep
   `jobId` and the job's `workDone`, and path to the door tile, then `home` on arrival. At 06:00
   when `home`, place the farmer on the door tile as `idle`, or resume the kept job.
2. **Assignment.** If `idle` on shift: scan `state.jobs` in order, and for the first `queued`
   job with a reachable work spot, set it `inProgress`, assign it, store the path and set
   `walking`. When no job is reachable, stay `idle`.
3. **Walk.** One tile per step. On reaching the end of the path, switch to `working`.
4. **Work.** `workDone += 1`. When `workDone ≥ workRequired`, call `complete`, remove the job and
   set `idle`. Assignment runs again on the next step.

Unreachable jobs are reported to the UI by a pure query `isJobReachable(state, job)` and are not
stored, so nothing goes stale.

### 4. Pathfinding: A* on 4-neighbour grid, multi-goal
A* with Manhattan heuristic over `isWalkable`. It takes a set of goal tiles (all work spots) and
returns the shortest path to the nearest one. Ties are broken in a fixed neighbour order, so
results are deterministic. Assignment checks reachability with the same call, which is cheap at
40×30 = 1,200 tiles. If several jobs get skipped as unreachable this repeats A* each step while
idle; to avoid that, idle re-scans only when the queue or map changed, or once per 10 steps.
- *Alternative:* BFS. On a 4-neighbour uniform grid it's equally correct and simpler. We use A*
  because later terrain costs (paths faster than grass) are a likely balance lever.

### 5. Commands
New commands added to `Command`: `placeBed {x, y, w, h}`, `orderDig {bedId}`,
`cancelJob {jobId}`. Like the existing ones, they are applied at the start of the next step, and
also while paused, because `SimLoop.frame` already calls `applyCommands` when paused. Each
command validates again in `sim` and ignores invalid input (for example, `orderDig` on a bed that
already has a job or is dug).

### 6. Rendering
- `FarmerView`: a circle in its own layer above structures, interpolated between
  `(prevX, prevY)` and `(x, y)` using `loop.alpha`. Hidden when `home`.
- Beds are drawn on the structure layer with colors per bed state. `MapView.redrawStructures` is
  called on `placeBed` and on dig completion through a new `SimEvent` (`structuresChanged`), so
  the layer isn't redrawn every frame.
- Job progress bars: a small layer redrawn each frame for `inProgress` jobs with `workDone > 0`,
  drawn over the target's top edge.
- Bed tool preview: a translucent rectangle colored valid or invalid from `canPlaceBed`.

### 7. Input modes
`Game` gets a `tool: 'select' | 'bed'`. In `bed` mode, left-drag draws the bed rectangle instead
of panning the camera, while middle-drag and WASD still pan. Escape or right-click returns to
`select`. `CameraController` gets a hook so a tool can claim left-drag.

### 8. UI
- Bottom toolbar with a Bed button (active state shown).
- `TilePanel` gains a bed section (size and state) and either a Dig button or the dig job's
  status.
- `JobsPanel`: toggled by a toolbar button (key J), listing `state.jobs` with type, target name
  and position, status (`Queued`, `In progress`, or `Waiting: unreachable` from
  `isJobReachable`), a progress % and a cancel button.

### 9. Tunables
`WORK_START = 06:00`, `WORK_END = 20:00`, `DIG_MINUTES_PER_TILE = 20` and `BED_MAX_SIZE = 6`
live in one `sim/tuning.ts`, ready for the balance pass in milestone 7.

## Risks / Trade-offs

- [The farmer keeps the job overnight, so a newer order placed in the evening can't be done before
  the old one] → This is what FIFO means. Priorities are a stated non-goal, and the farmer resumes
  first thing at 06:00.
- [Beds as structures may fit poorly once crops need per-tile data] → Crops can add a per-tile
  layer keyed by tile index. The bed structure stays as the owner and footprint.
- [20:00–22:00 runs at day speed, so walking home is visible but slow] → Intended: the player
  sees the shift end. The night fast-forward starts at 22:00, as before.
- [Left-drag means pan in select mode but place in bed mode] → The active tool is visible in the
  toolbar and a cursor change, and Escape always returns to select.

## Open Questions

- Exact colours for untilled and dug beds, the farmer and progress bars. These can be tuned at
  any time.
- Where the two starting beds sit. Any spot near the farmhouse on grass that the spec's
  reachability scenario accepts is fine.
