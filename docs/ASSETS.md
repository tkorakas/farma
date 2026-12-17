# Art assets

How sprites *look* (palette, perspective, sizes, shading, animation) is in [ART_STYLE.md](ART_STYLE.md). How to make one step by step is the `make-sprite` skill ([.claude/skills/make-sprite/SKILL.md](../.claude/skills/make-sprite/SKILL.md)). This file covers where art lives and how it gets into the game.

## Layout

Art lives under `assets/`. Each sprite keeps three files side by side under one base name:

```
assets/sprites/farmer.aseprite   editable source
assets/sprites/farmer.png        exported spritesheet
assets/sprites/farmer.json       exported metadata
assets/sprites/preview/*.gif     previews; never loaded by the game
assets/palette/endesga-32.gpl    master palette; the only source of sprite colour
```

Vite imports the `.png` (`?url`) and `.json` straight from `assets/`, so a missing or renamed file fails the build.

## Export settings

Export from the `.aseprite` with:

- Sheet type: **horizontal strip**, equal-size frames, no trimming
- **Tags listed** in the metadata (`meta.frameTags`)
- JSON data format: **array** (`frames` is an array)

Frame durations and tag names/directions come from the JSON; nothing is hard-coded in game code. Directions `forward`, `reverse` and `pingpong` are supported (ping-pong does not repeat the end frames).

## Tag contract

A sheet must provide the tags its role requires (`REQUIRED_TAGS` in `src/render/sheet.ts`):

| Role   | Required tags                                                                  |
| ------ | ------------------------------------------------------------------------------ |
| farmer | `<action>-<facing>` for `idle`, `walk`, `dig`, `plant` x `down`, `up`, `side` (12 tags) |

Character tags are named `<action>-<down|up|side>`. `side` faces right; the view mirrors it for left. `FarmerView` picks the clip from the activity and the facing (last step while walking, the job's target while working, otherwise the last facing).

An invalid sheet (missing tag, tag range outside the frames or reversed, unequal frame sizes, bad JSON) is rejected. The game still starts, logs one `console.error` naming the sheet and the problem, and the view keeps its primitive drawing.

## Plant sheets

Each plant species has `assets/sprites/<species>.{aseprite,png,json}`: 32x32 frames in a horizontal strip,
one per growth stage (`seed`, `sprout`, `growing`, `ripe`) followed by `wilting` and `dead`, each also a
one-frame tag. The species' `src/plants/<species>/art.ts` maps stage ids to frame indexes and names the
wilting and dead frames; `src/plants/art.ts` lists every species. `loadAssets` loads each sheet once into
`assets.plants[species]`. A sheet that fails to load logs one error and that species is drawn as a
coloured marker. To add a species, add its sheet, its `art.ts` and one line in `src/plants/art.ts`.

## Adding a sheet for a new role

1. Create `assets/sprites/<role>.aseprite`, tag its animations, export `.png` + `.json` as above.
2. Add `<role>: directionalTags([...actions])` to `REQUIRED_TAGS` in `src/render/sheet.ts` (or a plain tag list for a non-directional asset).
3. Import the files and call `loadCharacter('<role>', url, json)` in `src/render/assets.ts`; add the field to `Assets`.
4. Pass the clips to the view; keep the primitive drawing when they are `undefined`.

## Aseprite MCP workflow

The MCP tools save under `~/.local/share/aseprite-mcp/`, not the project. After every edit:

1. Copy the `.aseprite` into `assets/sprites/`.
2. Re-export the `.png` and `.json` (and previews) from that copy, using absolute paths into `assets/`.

Otherwise the committed sheet drifts from its source.

New and edited sprites follow the `make-sprite` skill, which runs these steps for you.

## Conformance test

`pnpm test` runs `src/render/artAssets.test.ts` over every `assets/sprites/*.png` that has a `.json` beside it. A sheet fails when:

- a frame is not a whole number of 32 px tiles,
- a pixel is semi-transparent (alpha other than 0 or 255), or
- an opaque pixel's colour is not in `assets/palette/endesga-32.gpl`.

Failures name the sheet, the colour and the frame and pixel where it occurs. The checks themselves are in `src/render/artConformance.ts`.

### Exemptions

Sheets made before the style guide can be listed in `EXEMPT` in the test, each with the change that will migrate it. They still get the frame-size check, skip the palette and alpha checks, and show up as **skipped** in every test run (`farmer is EXEMPT ... until refine-farmer-sprite`). Never exempt new art.
