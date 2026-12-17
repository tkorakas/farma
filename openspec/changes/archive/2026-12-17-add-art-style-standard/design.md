# Design

## Context

- `TILE_SIZE` is 32 and sprites are rendered with nearest-neighbour sampling (`art-assets` spec).
- The one existing sheet, `assets/sprites/farmer.*`, is a proof of concept: 32x32 frames, side view facing right only, 10 ad-hoc colours with 2-step ramps, outline `#1A110A`, no light direction.
- `src/render/colors.ts` holds primitive-drawing colours chosen separately from the farmer.
- Art is made by Claude through the Aseprite MCP (diivi/aseprite-mcp). Its files land in `~/.local/share/aseprite-mcp/` and must be copied back (`docs/ASSETS.md`).
- Sheets are exported as horizontal strips with array JSON metadata, parsed by `src/render/sheet.ts`.

## Goals / Non-Goals

**Goals:**
- Concrete rules, so two sprites made weeks apart by different sessions match.
- Measurable rules are enforced by a test, and judgement rules live in the guide and the recipe.
- The recipe is something the agent actually runs, not a document someone has to remember.

**Non-Goals:**
- Redrawing the farmer, directional tags in the tag contract, renderer flipping, and moving `colors.ts` onto the palette. All of these belong to `refine-farmer-sprite`.
- Tiles, buildings and UI icons. The guide gives their proportions, but drawing them is future work.
- Checking proportions, outline or shading automatically. Those stay a matter of review.

## Decisions

### 3/4 top-down, lit from the top-left
This matches the existing top-down tile map, and a right-facing side pose fits it directly. Characters get down, up and side poses, and left is the side pose mirrored, which saves a quarter of the character art.
*Alternatives:* true top-down (one rotatable sprite, cheapest, but crops, animals and people read poorly from straight above); side view (doesn't fit a tile map).

### Endesga 32 as the master palette
It is a widely used, already balanced palette with enough greens, browns, yellows and skin tones for a farm, and 32 colours is short enough to keep track of.
*Alternatives:* Resurrect 64 (too many colours to keep consistent), a custom ~28-colour palette (we would have to design the ramps, with no outside check on how well they fit), 16-colour palettes (too few for many crops).

The palette is stored as `assets/palette/endesga-32.gpl` (GIMP palette format, which Aseprite loads natively and which is a few lines to parse in a test). The hex values are taken from the Lospec source when this change is applied, not typed from memory, and the guide records where they came from.

### Style rules (the content of `docs/ART_STYLE.md`)
| Area | Rule |
|---|---|
| Scale | 1 sprite px = 1 world px; frames are whole tiles (32, 64, ...) |
| Character | ~12 w x 22 h px inside a 32x32 frame, head ~1/3 of height (chunky, so it reads at management zoom) |
| Small animal | ~10 x 10 px (chicken) |
| Crop | fits in one tile, ripe stage <= 20 px tall |
| Building | whole tiles wide; roof + one front wall face; may overhang the tile above |
| Outline | 1 px, the palette's darkest colour, on characters and props; none on ground tiles |
| Light | top-left; shadow on the far side and under overhangs |
| Shading | 3 steps per material (shadow / base / light); no dithering or anti-aliasing under 32 px; ~10 colours max per character |
| Facing | down, up, side (right); left = mirrored side |
| Pivot | bottom centre, on the feet/base row |
| Timing | idle 2 frames ping-pong ~450 ms; walk 6 frames ~110 ms; actions 4-5 frames with a held key pose; tuned in game, durations live in the sheet |

These are starting values. `refine-farmer-sprite` is the first real test of them, and the guide gets updated with whatever doesn't work.

### Recipe as a project skill
`.claude/skills/make-sprite/SKILL.md` describes the passes as MCP calls: plan the pixel boxes → load the palette (`set_palette` from the `.gpl`) → flat silhouette → flat colours → shading from the top-left → outline → `view_sprite` / `get_color_stats` / `lint_sprite` after every pass → tag the animations → export the sheet + JSON + preview GIFs with absolute paths into `assets/sprites/` → copy the `.aseprite` back → run the conformance test. Making it a skill means the agent loads it whenever a sprite is requested, so the process doesn't depend on anyone remembering `docs/`.
*Alternative:* a checklist only in `docs/ASSETS.md`. It's cheaper to write, but it relies on the agent finding and following the doc.

### Conformance check as a vitest test
One test file (for example `src/render/artConformance.test.ts`) finds every `assets/sprites/*.png` with a matching `.json`. For each sheet it reads the frame sizes from the JSON, decodes the PNG, and checks every pixel's alpha (0 or 255) and its colour against the parsed `.gpl`. It reports at most a few offending pixels per colour, so a failure stays readable. Running inside `pnpm test` means it runs with no extra command.

To decode the PNG, add `pngjs` as a dev dependency. It's small, pure JS and well established.
*Alternative:* a hand-written decoder on `node:zlib` (no dependency, but filters, interlacing and bit depths are bug-prone code to own for one test).

### Exemptions are explicit and visible
An `EXEMPT` map in the test (`{ farmer: 'refine-farmer-sprite' }`) skips the colour and alpha checks for a listed sheet. The exemption is reported as a skipped test, `farmer is EXEMPT from palette checks until refine-farmer-sprite`, so it shows in every run's summary. Vitest hides console output from passing tests, so logging it would leave it invisible. The size check still applies to exempt sheets (the farmer already passes it). `refine-farmer-sprite` removes the entry.

## Risks / Trade-offs

- [Endesga 32 doesn't suit a material well, e.g. a crop that needs a colour it lacks] → Change the guide first: either pick the closest ramp or, deliberately, extend the palette file. Never let one sprite drift on its own.
- [Rules made up before any real sprite tests them] → `refine-farmer-sprite` is scheduled right after this change to try them out, and it is expected to edit the guide.
- [Exemptions quietly becoming permanent] → Each exemption names the change that removes it, and the test prints exempt sheets on every run.
- [Exported PNGs can contain blended pixels if Aseprite export settings change] → The alpha check catches this. The recipe pins the export settings.

## Migration Plan

Nothing to migrate in this change. The farmer is exempt until `refine-farmer-sprite`. To roll back, delete the test, the skill, the palette and the guide; no runtime code depends on them.
