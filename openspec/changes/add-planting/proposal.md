# Proposal

## Why

Beds can be dug, and seeds can be fetched into the farmer's pack, but nothing connects the two.
The quick bar's active brush slot exists and does nothing. This change lets the player put seeds
into dug soil, the next step of the plow → plant → grow → harvest lifecycle in `docs/DESIGN.md`.
Growth and harvest are left for a later change.

The game also has no way to tell the player why an order did nothing. Planting on soil that has
not been dug is the first place this hurts, so this change adds a small, reusable notice.

## What Changes

- **Per-tile crops**: each tile of a bed can hold its own planted crop, so one bed can mix wheat
  and tomatoes. Digging stays per bed: a tile can be planted only once its whole bed is dug.
- **Seed brush**: when the active quick bar slot holds seeds, left-drag on the map paints seeds
  onto bed tiles. Each tile the stroke enters is ordered once per stroke. A click without a drag
  works the same way on a single tile. Clicks that start off a bed still inspect the tile.
- **Plant job**: one job per tile. The farmer walks to the tile, works for a short time and plants
  the seed. The order reserves 1 seed from the pack slot it was painted from, and the seed is
  used up when the job completes.
- **Refusals**: a tile is skipped when its bed is not dug, it is already planted or ordered, or the
  slot has no free seeds left. After a stroke, one notice explains the first reason.
- **Notices**: short messages shown on the map next to where they apply, which fade on their own.
  A notice may carry one action button. "Dig this bed first" offers **Dig**, which orders the dig
  for that bed in one click.
- **Visuals**: a tile with a queued plant job shows a pending marker. A planted tile shows a marker
  coloured for its crop.
- The active brush slot now has an effect (the inventory spec said it had none).

## Capabilities

### New Capabilities
- `planting`: per-tile crops on beds, the seed brush and stroke rules, the plant job, seed
  reservation and use, and planted-tile visuals and inspection.
- `notices`: transient on-map messages that explain refused orders, with an optional single
  action.

### Modified Capabilities
- `inventory`: the active brush slot is no longer inert. Seeds in a pack slot can be reserved by
  plant jobs, and a store order is refused for a slot while plant jobs reserve seeds from it.
- `worker-jobs`: a job can target one tile of a structure, and the plant job is a new job type
  listed in the jobs panel.
- `beds`: the tile panel shows a bed tile's crop, and a bed that is not dug cannot be planted.

## Non-goals (later changes)

- Crop growth, watering, harvesting, dying and the soil water level.
- Clearing or replacing a planted tile.
- Fertilizer or any other usable item as a brush. Only seeds paint for now.
- Grouping many plant jobs into one row in the jobs panel.
- Notices for every other refused order (fetch, store, bed placement). The notice feature is
  general, but only planting uses it here.

## Impact

- `src/sim`: crop data on beds, `orderPlant` command and validation, plant job handler, seed
  reservations next to the existing fetch and store reservations, tuning values, tests.
- `src/render`: planted and pending crop markers on bed tiles.
- `src/game.ts`, `src/ui`: brush drag tool on the map, stroke bookkeeping, notice state and a
  notice component with an action button, tile panel crop line, jobs panel text.
- `add-economy-and-bankruptcy` lists a *plant a field* grant. It can now count planted tiles.
