# Art style

The rules every sprite follows, so art made at different times (usually by Claude through the Aseprite MCP) looks like one game. How to make a sprite step by step is in the `make-sprite` skill (`.claude/skills/make-sprite/SKILL.md`). File layout and export settings are in [ASSETS.md](ASSETS.md).

Measurable rules are enforced by `pnpm test` (`src/render/artAssets.test.ts`); the rest is checked by eye.

## Palette: Endesga 32

`assets/palette/endesga-32.gpl` is the **only** source of sprite colour. Source: <https://lospec.com/palette-list/endesga-32> (by Endesga). Load it into every new sprite before drawing.

- Every opaque pixel is a palette colour. *(tested)*
- Pixels are fully opaque or fully transparent: no semi-transparency, no soft edges. *(tested)*
- Never invent a colour for one sprite. If a material really needs one, change this guide and the palette file first.

### Material ramps

Use these ramps first, so the same material looks the same everywhere. Each is **light / base / shadow** (sometimes a fourth, deeper step).

| Material | Light | Base | Shadow | Deep |
|---|---|---|---|---|
| Outline (everything) | | | | `#181425` |
| Skin | `#ead4aa` | `#e8b796` | `#c28569` | |
| Wood, leather, hay bales | `#e4a672` | `#b86f50` | `#733e39` | `#3e2731` |
| Dug soil | `#b86f50` | `#733e39` | `#3e2731` | |
| Grass, leaves, stems | `#63c74d` | `#3e8948` | `#265c42` | `#193c3e` |
| Wheat, straw, gold | `#fee761` | `#feae34` | `#f77622` | |
| Tomato, red paint | `#f6757a` | `#e43b44` | `#a22633` | |
| Brick, roof tiles | `#d77643` | `#be4a2f` | `#733e39` | |
| Cloth blue (work clothes) | `#0099db` | `#124e89` | `#262b44` | |
| Stone, metal | `#c0cbdc` | `#8b9bb4` | `#5a6988` | `#3a4466` |
| White feathers, eggs, cloth | `#ffffff` | `#c0cbdc` | `#8b9bb4` | |
| Water | `#2ce8f5` | `#0099db` | `#124e89` | |
| Purple (aubergine, plum) | `#b55088` | `#68386c` | `#3e2731` | |

`#ff0044` is reserved for UI warnings and is not used in sprites.

Materials that touch each other must differ in **lightness**, not only in hue (e.g. skin against a blue shirt, not against straw).

## Perspective and light

- **3/4 top-down.** You see the top and the front of things: a character's face and body, a building's roof and one front wall.
- **Light comes from the top-left** for every asset. Highlights go on the top and left, shadows on the right and bottom and under overhangs (chin, hat brim, arms, eaves).
- No pillow shading (a light centre with a dark ring around it).

## Scale and frames

- **1 sprite pixel = 1 world pixel.** Sprites are never scaled to fit; the camera zoom scales everything.
- A tile is 32 x 32. **Frames are whole tiles**: 32x32, 32x64, 64x64, ... *(tested)*
- All frames in one sheet are the same size.

## Proportions

| Kind | Size inside its frame | Notes |
|---|---|---|
| Adult human | ~12 w x 22 h px in a 32x32 frame, outline included (the farmer: 10 body columns, rows 9-30) | Head ~1/2 of the height with the hat (10 of 20 px). Chunky, so agents read at management zoom |
| Small animal (chicken) | ~10 x 10 px | |
| Crop | fits in one tile; ripe stage <= 20 px tall | Each growth stage is its own frame |
| Prop (crate, bag) | <= 24 x 24 px | Sits on the ground row, not floating |
| Building | whole tiles wide | Roof + one front wall face; may rise into the tiles above (see Buildings) |

Leave a 1-2 px margin inside the frame except where a part is meant to overlap a neighbouring tile.

## Line and shading

- **1 px outline in `#181425`** around characters, animals, crops and props. Ground tiles have no outline, because outlined tiles turn into a grid.
- Outlines are never lighter than the fill next to them.
- **3 steps per material** (light / base / shadow) taken from the ramps above.
- No dithering or anti-aliasing on anything smaller than 32 px.
- At most **~10 colours per character**, outline included, plus up to 3 more for a held tool (the farmer's hoe uses 2 metal steps and a light wood handle).
- Clean lines: equal steps on straight diagonals, gradual steps on curves, no stray single pixels, no double-thick corners on 1 px lines.

## Buildings

- A building's frame is its footprint in whole tiles, plus extra tile rows on top when the roof rises above it. **The frame's bottom edge is the footprint's bottom edge.**
- Show the roof and one front wall. The door sits on the bottom edge, on the tile the path or door tile meets.
- Roofs use the brick ramp; rows nearest the ridge take the light step, the eave a wood fascia and a shadow line on the wall below.
- Buildings get the 1 px `#181425` outline like props.

## Tilesets (ground, path, beds, fences)

- **Ground tiles have no outline** and must tile without seams: anything near a tile edge must match the same edge of every tile that can sit next to it. Keep decorations (tufts, plants) 2 px off the edge.
- **Variants** of one ground type share the same base colour and differ only in small details, so mixed variants read as one surface.
- **Edges come from neighbours.** Path edges and bed rims are drawn only on sides facing a different tile (16 mask frames per set). Edge shapes along a side are the same in every frame, so a straight run lines up across tiles.
- The yard is decorated with greens only (grass ramp): no flowers, crops or other hues.
- **Wild grass** outside the farm sits one step darker (`#265c42` base) with long `#3e8948` blades and `#63c74d` tips, so the farm edge reads at a glance.
- **Path edges** are shallow (1-3 px of grass) and change by at most 1 px between neighbouring columns, so the path reads as a smooth strip, not a scalloped one.
- Dug soil furrows run across the bed in a fixed 8 px period with 1 px dark grooves, so crop outlines stay readable on top.
- Fences are props: outlined, but drawn as one joined scene and cut into pieces so the outline never appears where two pieces meet.

## Facing and pivot

- A character has **down** (facing the camera), **up** (back to the camera) and **side** (facing right) poses for every action.
- **Left is the side pose mirrored** by the renderer. Never draw a separate left pose.
- **Pivot is the bottom centre** of the frame, where the feet or base touch the ground. Feet stay on the same row in every frame of a grounded animation.
- Parts that go above the frame's tile (a raised hoe, a tall tree, a roof) overlap the tile above. They never shift the pivot.

## Farmer look

- **Straw hat**, not a helmet: a low crown with a red band and a brim wider than the body (12 px against 10), with the brim's underside shaded. A round, solid orange cap reads as a hard hat.
- **Hoe**, not a spade: long light handle with a flat blade across the end. Dig is a swing, not a straight stab: wind up behind the shoulder, hold, chop forward and down, drag the soil back.

## Animation

| Kind | Frames | Timing | Direction |
|---|---|---|---|
| Idle | 2 | ~450 ms each | ping-pong |
| Walk | 6 | ~110 ms each | forward |
| Action (dig, plant, ...) | 4 (up to 5) | 110-220 ms, hold the key pose longest | forward |

- Animate pose to pose: redraw each key pose with the whole body moving, rather than sliding parts around.
- Durations live in the exported sheet, never in game code. These are starting values; tune them in game.
- Tags are lower-case. Directional tags are named `<action>-<down|up|side>`; the view mirrors `side` for left.

## Exemptions

Sheets made before this guide may be exempt from the palette checks while they wait to be migrated. They are listed in `EXEMPT` in `src/render/artAssets.test.ts`, each with the change that will migrate it, and every test run shows them as skipped. Never add an exemption for new art.

| Sheet | Migrated by |
|---|---|
| *(none: the farmer was migrated by `refine-farmer-sprite`)* | |

## Changing a rule

When a sprite can't meet a rule, or a rule produces bad results:

1. Change this guide first, with the new rule and one line on why.
2. If the palette changes, edit `assets/palette/endesga-32.gpl` (and its name if it is no longer Endesga 32), then check every existing sheet still passes `pnpm test`.
3. Then make the sprite.

Never let a single sprite quietly break a rule.
