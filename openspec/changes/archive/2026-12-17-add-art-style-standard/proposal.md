# Proposal

## Why

The art pipeline (layout, export, tag contract) is specified, but the art *style* is not: the only sprite, the farmer, was a proof of concept for the Aseprite MCP and its palette, proportions and shading were never chosen. Every new sprite made through the MCP would invent its own rules, and the render code's primitive colours (`src/render/colors.ts`) already form a second, unrelated palette. Fixing the rules now, before beds, crops, chickens and buildings get art, keeps the game looking like one game.

## What Changes

- Adopt a single master palette, **Endesga 32**, stored as a file under `assets/palette/` (the one source of colour for sprites).
- Write an art style guide, `docs/ART_STYLE.md`: 3/4 top-down perspective, 1:1 pixel scale on the 32 px tile, proportions per kind of asset, outline and light rules, 3-step shading ramps, facing directions (down / up / side, left = mirrored side), pivot, and animation timing conventions.
- Add a repeatable authoring recipe as a project skill (`.claude/skills/make-sprite`) that drives the Aseprite MCP through plan → silhouette → flats → shade → outline → lint → export → copy back into `assets/`.
- Add an automated conformance check (a test) that fails when an exported sheet uses a colour outside the palette or has a frame size that is not a whole number of tiles. Sprites made before the standard can be listed as exempt; the farmer starts exempt and is migrated in the follow-up change `refine-farmer-sprite`.
- No sprite is redrawn and no game code changes behaviour in this change.

## Capabilities

### New Capabilities
- `art-style`: the visual rules every sprite must follow (palette, perspective, scale, proportions, outline, light, directions, animation conventions) and the automated check that enforces the measurable ones.

### Modified Capabilities
- `art-assets`: the "Authoring workflow" requirement now requires new and edited sprites to follow the authoring recipe and pass the conformance check, not only to be copied back and re-exported.

## Impact

- New files: `assets/palette/endesga-32.gpl`, `docs/ART_STYLE.md`, `.claude/skills/make-sprite/SKILL.md`, a conformance test under `src/render/`.
- `docs/ASSETS.md` links to the style guide and the recipe.
- Possibly one dev dependency for decoding PNGs in tests (see design).
- Runtime code, the existing farmer sheet and `colors.ts` are unchanged here; `refine-farmer-sprite` handles them.
