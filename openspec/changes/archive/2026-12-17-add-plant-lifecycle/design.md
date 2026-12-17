# Design

## Context

See proposal.md for why. Current state that shapes the approach:

- `step()` is the one fixed loop and one step is one game minute. Systems are plain calls in it
  (`updateFarmers`). `SimLoop` runs up to 200 steps per frame and nights run 50× faster, so a
  per-step system must be cheap.
- A planted tile is `PlantedCrop { crop }` in `bed.crops[]` (index = tile in the bed). `Crop` is
  `'wheat' | 'tomato'` in `map.ts`, and `ItemInfo.seedCrop` maps seeds to it.
- Game state is plain JSON (`snapshot.ts`, `SAVE_VERSION`), compared by snapshot tests and
  rebuilt on load. Nothing in `sim/` may import rendering code.
- `Assets` loads sprite sheets once (`loadAssets`) and never throws. A failed sheet leaves the
  view on its primitive drawing.
- Balance numbers live in `tuning.ts`, moving into the balance config of
  `add-save-load-and-balance`.
- Per-frame overlay views already exist (`JobBarsView`, `pendingCropsView`).

## Goals / Non-Goals

**Goals:**
- A new species is one folder and one registry line. No other file changes.
- A new need (fertilizer) is one more entry in a species' needs plus an icon.
- Saves stay small plain data, and stages never go stale.
- One system for every plant.

**Non-Goals:**
- A shared base class for animals. The generic pieces are `Need` and urgency only.
- Caring for plants (`add-plant-care-orders`).

## Decisions

### Species are stateless definitions, plants are plain data
```ts
interface Plant {
  species: SpeciesId;       // was `crop`
  grown: number;            // game minutes of growth
  wateredAt: number;        // sim tick of last watering (planting counts)
  harvestsLeft: number;
  stalled: number;          // minutes spent overdue; drives wilting and death
  dead: boolean;
}

interface PlantSpecies {
  id: SpeciesId;
  name: string;
  seedItem: ItemType;
  stages: { id: string; from: number }[];        // growth minutes at which each stage starts; last = ripe
  needs(plant: Plant, now: number): NeedReport[]; // what it needs and how urgent
  advance(plant: Plant, now: number): void;       // one minute of life
  harvest: { item: ItemType; qty: number; regrowTo: number | null; harvests: number };
  art: SpeciesArt;                                // sheet url, json, stage -> frame/tag (no Pixi)
}
```
`PlantSpecies` objects are registered once (`PLANTS`) and looked up by id. The saved `Plant` has
no methods, so JSON saves, snapshot tests and determinism work as they do today.

*Alternative:* a class instance per plant. Rejected: instances do not survive `JSON.stringify`
and would have to be rebuilt on load.
*Alternative:* store the stage. Rejected: it can disagree with `grown` and breaks when growth
times are retuned. The stage is `stageAt(species, plant.grown)`.

### One folder per species
```
src/plants/
  index.ts            PLANTS (sim) and PLANT_ART (render) registries built from the folders
  wheat/   species.ts  art.ts  wheat.png  wheat.json
  tomato/  species.ts  art.ts  tomato.png tomato.json
src/sim/lifecycle.ts  Need types, the system, helpers (stageAt, plantNeeds)
```
`species.ts` is pure and unit-tested. `art.ts` exports the sheet url, parsed json and the stage →
tag mapping, and imports no Pixi. `assets.ts` loops over `PLANT_ART` and loads each sheet once
through the existing `loadCharacter`-style loader (generalised to `loadSheet`). Views read
`assets.plants[speciesId]` and fall back to a coloured marker if absent. The sim imports only
`species.ts` modules, so rendering stays out of it.

### One lifecycle system
`lifecycleSystem(state)` runs in `step()` after the farmer update:
```
for each bed, for each planted tile:
  species = PLANTS[plant.species]
  species.advance(plant, state.tick)
```
`advance` for a normal plant: if dead, return; compute needs; if no need is overdue, `grown++`
(capped at ripe unless there are harvests left to wait for), else `stalled++`; if `stalled`
exceeds the grace period, `dead = true`. Meeting the need again resets `stalled` to 0 and growth
resumes. Cost is one small function per planted tile per step. With a bed at most 6×6 and a
handful of beds this is far below the 200-step frame budget. If it ever matters, systems can run
every N steps, because `advance` already works from stored minutes, not from being called each
step.

*Alternative:* a loop or timer per plant. Rejected: more state, nothing gained.
*Alternative:* compute growth lazily from planting time. Rejected: stalls from missed needs
depend on history, so progress has to be accumulated.

### Needs are reports, not meters
```ts
type NeedKind = 'water';                 // later: 'fertilizer', and animal needs
interface NeedReport { kind: NeedKind; urgency: number; overdue: boolean; critical: boolean }
```
For water, the species gives `waterEvery` and `grace` (minutes). Urgency rises from 0 as
`now - wateredAt` approaches `waterEvery`, is `overdue` once past it, and `critical` while
wilting (overdue longer than a part of `grace`). Death comes when `stalled` reaches `grace`. The
hints, the tile panel and (later) the care orders read only `needs()`. Nothing outside the
species knows what water means.

### Starting numbers (all in the balance config, written in days)
| Species | Grows to ripe | Water every | Grace | Harvests | Regrow |
|---|---|---|---|---|---|
| Wheat | 6 days | 2 days | 1 day | 1 | none |
| Tomato | 3 days | 1 day | 0.5 day | 3 | 1.5 days |

Plants grow around the clock, including nights. These are playtest starting points only, and
the balance pass decides the final numbers.

### Harvest data lives now, orders later
`harvest` is on the species so the shape is settled, but nothing reads it until
`add-plant-care-orders`. `harvestsLeft` is initialised on planting.

### Hints
`PlantAlertsView` (a per-frame Pixi layer next to `JobBarsView`) iterates planted tiles, asks the
species for its needs and draws one icon per need above the tile. Icon by `NeedKind`
(a drop for water). Calm blue while approaching, red with a soft glow once `critical`. It is not
interactive (`eventMode = 'none'`), so clicks pass through to the map. Only tiles in view are
drawn.

### Saves
`SAVE_VERSION` goes up by one. The migration turns each `{ crop }` into a fresh `Plant`
(`grown: 0`, `wateredAt: <now>`, full `harvestsLeft`) so old planted tiles are not killed at
load. `ItemInfo.seedCrop` is renamed `seedSpecies` and `Crop` becomes `SpeciesId` (a string
union generated from the registry).

## Risks / Trade-offs

- [Growth is accumulated per minute per tile, which runs 50× at night] → Cheap per call; the
  system can be sampled every N steps without changing data.
- [A change to the plant model touches saves] → Version bump with a migration test from a
  fixture of the old shape.
- [Plants can die with no way to water them until the second change] → Ship both changes
  together; dev-only debug commands allow testing meanwhile.
- [Species and art in one folder may tempt Pixi imports into sim code] → `art.ts` has no Pixi
  import, and `artConformance`-style test guards `sim/` and `plants/*/species.ts` against it.
- [The shared `Need` shape may not fit animals] → Only the report type is shared. Extracting a
  base for animals waits until chickens exist.

## Migration Plan

Archive `add-planting` first (this change builds on its `planting` capability). Land the
`SAVE_VERSION` bump with its migration before anything reads the new fields. No rollback beyond
git: a save from the new version will not load in the old build, as with earlier bumps.
