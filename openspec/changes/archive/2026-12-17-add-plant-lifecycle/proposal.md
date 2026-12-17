# Proposal

## Why

Planting puts a crop marker on a tile and nothing more happens. The next step of the plow → plant →
grow → harvest lifecycle in `docs/DESIGN.md` is for plants to live: grow through stages, need
water, wilt and die when neglected. Chickens, fertilizer and other living things are coming, so
the model must make "a new kind of plant" cheap and leave room for other needs and, later,
animals, without a second loop or a growth rule hard-coded in the sim.

## What Changes

- **Plant species**: each kind of plant is one definition that owns its growth stages and their
  durations, its needs and how urgent they are, its harvest rules and its own sprite sheet. Wheat
  and tomato are the first two. A species is stateless. A planted tile stores only a few numbers
  (how long it has grown, when it was last watered, harvests taken, whether it is dead).
- **One lifecycle system**: a single pass per sim step advances every plant. A plant grows only
  while all its needs are met. A missed need first stalls it, then wilts it, then kills it. Watering
  while it is wilting recovers it.
- **Water need**: each species says how often it must be watered and how much grace it has. Wheat
  is patient, tomato is thirsty.
- **Stages and visuals**: a plant's stage is derived from its growth, and each species draws each
  stage from its own sprite sheet, loaded once. The flat colour marker is replaced.
- **Hints**: a plant that needs something shows a drop above its tile, turning red and glowing
  as it gets urgent. The same hint mechanism is used for any future need.
- **Inspection**: the tile panel shows the plant's stage, growth and needs.
- **Saves**: existing saves with planted crops load as freshly planted ones.
- **Debug**: dev-only commands to water every plant and to age plants by a day, since watering
  orders arrive in `add-plant-care-orders`.

Until `add-plant-care-orders` lands, plants can grow but cannot be watered or harvested by the
farmer, so the two changes should ship back to back.

## Capabilities

### New Capabilities
- `plant-lifecycle`: species definitions, growth, stages, needs, wilting, death, and plant
  inspection.
- `plant-alerts`: on-map hints that show what a plant needs and how urgent it is.

### Modified Capabilities
- `debug-tools`: dev-only commands to water all plants and advance plant growth.

## Non-goals (later changes)

- Orders to water, harvest or clear (`add-plant-care-orders`).
- Fertilizer as a need, soil water levels, sprinklers, seasons, weather, pests, crop quality.
- A shared base for animals. The `Need` types are kept generic so chickens can reuse them, but
  nothing is extracted until a second kind of living thing exists.

## Impact

- `src/plants/<species>/`: new folder per species (rules, art, sheet).
- `src/sim`: lifecycle system in `step`, plant data replacing `PlantedCrop`, balance values in
  `tuning.ts`, save version bump and migration in `snapshot.ts`, debug commands.
- `src/render`: per-species sheets in `assets.ts`, stage sprites in `MapView`, a hints view.
- `src/ui`: tile panel plant section.
- Depends on `add-planting` being archived (its `planting` capability is the base) and on the
  balance config from `add-save-load-and-balance`.
- Docs: `docs/DESIGN.md` crops section, `docs/ASSETS.md` for per-species art.
