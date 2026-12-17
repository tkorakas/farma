# Design

## Context

See proposal.md for why. This change builds on `add-plant-lifecycle` and `add-planting`:

- Planting already has a brush `DragTool`, pure stroke helpers (Bresenham line, `strokeStep`),
  a first-refusal notice with an optional action, and a per-tile job (`PlantDetails`, `tile`
  detail, tile job bars).
- Plants report needs through `species.needs()`, and the species owns the `harvest` data.
- Reservations are derived from the job queue, never stored.

## Goals / Non-Goals

**Goals:**
- Water, harvest and clear reuse the planting stroke and job machinery with no new concepts.
- Each order has one pure `…Refusal` check used by both the UI and the sim.
- The same actions are reachable from a hint with one click.

**Non-Goals:**
- Any automatic care.
- A cost or supply for water.

## Decisions

### One tile-job shape for all three
```ts
interface CareDetails { tile: number }
```
`water`, `harvest` and `clear` are job types whose `target` is the bed id and `details.tile` is
the tile index, like `plant`. Each has a handler (`workSpots` = the tile, `workRequired` from the
balance config, `isValid` re-checks the plant's state, `complete` applies the effect). Jobs are
found by `careJobFor(state, type, bedId, tile)`, generalising `plantJobFor`.

### Pure refusal checks
`waterRefusal`, `harvestRefusal`, `clearRefusal` return a reason or null from the state alone.
They read the plant through the species (`needs`, stage, dead, harvests), so none of them knows
about wheat or tomatoes. The sim uses them to drop stale orders. The UI uses them, plus the
stroke's own count, to choose tiles and the notice text.

### Brush generalised, not copied
The seed brush becomes a `CareBrush` that takes a function `(tile) => Command | Refusal`. Seeds,
water, harvest and clear are four instances. Stroke state (visited, first refusal) and the notice
at the end of a stroke are shared. The toolbar adds Water, Harvest and Clear tools next to the
existing ones, and `Game.tool` selects which function the brush uses.

### Harvest effects
`complete` on harvest adds `species.harvest.qty` of its item to the farmer's pack with the
existing inventory functions, all or nothing. Pack room is reserved by queued harvest jobs the
same way seeds are, derived from the queue: a harvest is refused when
`free room < yield` counting queued harvests. After a harvest, if `harvestsLeft - 1 > 0` the plant
returns to `regrowTo` growth minutes (so it is growing, not ripe) and `harvestsLeft` drops, else
it becomes spent.

### Clear
`complete` sets the tile back to `null`. Spent plants are also cleared this way. A dead or
spent plant gives nothing.

### Hint actions
Notices and the tile panel get a `careActions(state, tile)` helper: for the tile's plant it
returns the one action the plant's state calls for (Water, Harvest or Clear) and its command.
Both surfaces render it as a button, so the hint, the notice and the panel can never disagree.

## Risks / Trade-offs

- [Many care jobs for large beds] → Same as planting: one job per tile, grouping is a later
  concern.
- [The pack fills and harvests stall] → The refusal notice says so, and the existing store order
  empties the pack.
- [Watering an already-watered plant wastes the farmer's time] → Allowed on purpose (it restarts
  the interval); the player decides.
- [Refactoring the seed brush risks regressions] → Existing planting tests stay and are extended
  before the refactor, then re-run after.
