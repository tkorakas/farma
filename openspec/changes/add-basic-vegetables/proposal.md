# Proposal

## Why

The farm grows only wheat and tomatoes, so a garden bed has nothing to choose between and the
player has no reason to plan what goes where. A garden farm is built on a handful of familiar
vegetables with different speeds and thirst. Adding them gives the beds real choices, and the
species system and the knowledge book are already built to take new plants.

## What Changes

- Ten new plant species join wheat and tomato: **carrot, potato, lettuce, radish, onion, cabbage, peas, cucumber, pumpkin and beetroot**. Each is a normal species: its stages, growth time, watering interval and grace period, harvest item and amount, number of harvests, and its art.
- Each species has a **seed item** and a **harvest item**, so the farmhouse, pack, quick bar and debug give command handle them like the existing seeds and crops.
- The vegetables differ on purpose. Radish and lettuce are fast and thirsty; potato, cabbage and pumpkin are slow and patient; peas and cucumber give several harvests; the rest sit in between. All use the existing water need only.
- Every species gets a **sprite sheet** (six frames, like tomato: four stages, wilting, dead) in the project art style, and a **crop colour** for its bed marker, all from the Endesga 32 palette.
- Every species gets a **knowledge book entry** with sourced real-world facts, as the knowledge book requires.
- A fresh game's **debug give command** and the README list the new seeds so they can be tried. How the player gets seeds in normal play is not changed here.

Not in this change: new kinds of need (fertilizer, pests, weather, seasons); shops or seed buying; selling prices or contracts; fruit bushes and trees; herbs and flowers; new tile or bed behaviour; per-crop planting rules (spacing, companions in the sim). The companion note in the book stays text only.

## Capabilities

### New Capabilities
- `garden-vegetables`: which vegetable species exist, what each one needs and yields, and that each is complete (seed item, harvest item, art, colour, knowledge entry).

### Modified Capabilities
- `planting`: the rule that "wheat seeds plant wheat and tomato seeds plant tomatoes", and that wheat and tomatoes have different marker colours, become general: every seed item plants its own species and every species has its own marker colour.

## Impact

- `src/plants`: ten new folders (`species.ts`, `art.ts`, `knowledge.ts`), registered in `index.ts`, `art.ts` and `knowledge.ts`.
- `src/sim`: `tuning.ts` (stack limits, plant balance), `items.ts` (seed and harvest items).
- `src/render/colors.ts`: a crop colour per species.
- `assets/sprites`: ten new `.aseprite`, `.png` and `.json` sets.
- Tests that loop over all species (knowledge, plant art, lifecycle) cover the new ones with no change; new tests check the balance relationships and item wiring.
- Saves: existing saves hold only wheat and tomato, so they keep loading unchanged.
