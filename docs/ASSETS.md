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

## Farmstead and ground sheets

Five sheets draw the map itself. `loadAssets` loads each once into `assets.tiles`; a sheet that fails
logs one error and only its view falls back to flat colours. Frame indexes are mapped by name in
`src/render/tileArt.ts`, and a test checks them against the tags below.

| Sheet | Frames (32x32 unless noted) | Tags |
| --- | --- | --- |
| `ground` | 4 grass variants, 4 yard variants, 16 path frames, 4 wild grass variants | `grass` 0-3, `yard` 4-7, `path` 8-23, `wild` 24-27 |
| `beds` | 16 untilled frames, 16 dug frames (with furrows) | `untilled` 0-15, `dug` 16-31 |
| `fence` | one frame per piece | `h`, `v`, `corner-nw`, `corner-ne`, `corner-sw`, `corner-se`, `post-left`, `post-right`, `gate` (0-8, in that order) |
| `farmhouse` | one 128x128 frame: the 4x3 footprint plus one row of roof above | `house` 0 |
| `stand` | one 96x96 frame: the 3x2 footprint plus one row of awning above | `stand` 0 |

- **Variants** (grass, yard) are picked by a hash of the tile position (`tileVariant` in
  `src/render/tiling.ts`), so a tile always shows the same one.
- **Masks** (path, beds): frame = tag start + a 4-bit mask of the neighbours that join this tile,
  `N=1 E=2 S=4 W=8`. Path joins other path; a bed tile joins tiles of the same bed. An edge or rim is
  drawn on every side whose bit is clear, so frame `start + 15` has no edge and `start + 0` has four.
- **Fence pieces** come from the fence and gate neighbours (`fencePiece`). `post-left` stands left of
  the gate (gate to its east), `post-right` to its right. Junctions of three or four runs fall back to `h`.
- **Farmhouse and stand**: anchored at the footprint's bottom-left; the top 32 px rise into the tile row
  above. The farmhouse door is on the bottom middle tile (`doorTile`), where the path starts.
- **Border**: the view draws `BORDER_TILES` (24) tiles of scenery around the farm from `worldGround`
  in `src/render/tileArt.ts`: `wild` grass, and a two-row road along the bottom drawn with the path
  frames. Path and road join across the farm edge, so the gate's path runs into the road. The camera
  may pan `PAN_MARGIN_TILES` (6) past each farm edge.

The fence, ground and bed frames were generated by composing parts in a Lua script so the 16 mask
frames stay consistent; previews (`preview/fence-ring.png`, `preview/ground-tiled.png`,
`preview/beds-4x3.png`, `preview/beds-crops.png`, `preview/farmhouse.png`, `preview/stand.png`) show them assembled.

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
