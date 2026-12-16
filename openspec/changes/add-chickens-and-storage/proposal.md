# Proposal

## Why

You start the game with chickens, and animals are the "living" side of the farm. Ignoring them
should cost you. Eggs are also the first perishable product, which brings in spoilage and makes
timing matter. Milestone 3 in `docs/DESIGN.md`.

## What Changes

- Place a chicken coop (blueprint → built by the farmer), with feed and water troughs.
- Chickens wander inside the coop area, get hungry and thirsty over time, and eat or drink from the troughs.
- Chickens that are fed and watered lay about one egg per day in the nests. Neglect stops laying, then makes them sick, then kills them.
- New farmer jobs: fill the feed trough (using wheat from storage), fill the water trough, collect eggs. Unmet animal needs become urgent jobs.
- Items have an age. Perishables (eggs, tomatoes) spoil after their shelf life and are thrown away. Wheat never spoils.
- The game starts with a coop and a few chickens.
- Chicken info panel and an animal-needs overlay.

## Capabilities

### New Capabilities
- `livestock`: chickens, their needs, health, egg laying, death, and the coop/trough structures that support them.

### Modified Capabilities
- `inventory`: items gain an age and a shelf life; perishables spoil.
- `worker-jobs`: adds animal-care jobs, and unmet animal needs get urgent priority.
- `farm-map`: adds placing the coop and troughs.

## Impact

- `src/sim`: livestock module, spoilage in inventory, new job types plus tests.
- `src/render` / `src/ui`: chicken views, coop placement tool, needs overlay.
- Depends on `add-farmer-jobs-and-crops`.
