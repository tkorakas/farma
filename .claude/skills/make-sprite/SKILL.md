---
name: make-sprite
description: Create, refine or redraw any sprite for the farm game (characters, animals, crops, props, tiles, buildings) with the Aseprite MCP, following the project art style. Use whenever the user asks for new art, a new sprite or animation, or changes to an existing .aseprite file in assets/.
---

# Make a sprite

The recipe for every sprite in this project. It keeps art made in different sessions consistent. The rules themselves are in `docs/ART_STYLE.md`; read it before step 1 every time, since it may have changed. Files and export are described in `docs/ASSETS.md`.

Paths used below:

```
PROJECT = /Users/thanoskorakas/Projects/strategy-game     (the repo root)
WORK    = ~/.local/share/aseprite-mcp/<name>.aseprite     (where the MCP saves)
PALETTE = $PROJECT/assets/palette/endesga-32.gpl
OUT     = $PROJECT/assets/sprites/<name>.{aseprite,png,json}
```

`<name>` is the lower-case role or object name (`farmer`, `chicken`, `wheat`). One sheet per name.

## 0. Agree the brief

Before drawing, settle with the user (or from the request):
- what it is and which kind in the proportions table of the guide (character, animal, crop, prop, building)
- the frame size (whole tiles: 32x32 unless the guide says more)
- the animations and their tags. Characters need `down`, `up` and `side` poses for each action, and no left pose.
- which material ramps from the guide it uses

When refining an existing sprite, copy it from the project into the MCP folder first, so you edit the committed version:
`cp $OUT.aseprite ~/.local/share/aseprite-mcp/<name>.aseprite`

## 1. Canvas and palette

- `create_canvas(width, height, filename="<name>.aseprite")` (skip when refining).
- Load the master palette. Never type colours in by hand:
  ```lua
  -- run_lua_script(filename="<name>.aseprite")
  local spr = app.activeSprite
  spr:setPalette(Palette{ fromFile = "<PALETTE absolute path>" })
  spr:saveAs(spr.filename)
  print(#spr.palettes[1])   -- expect 32
  ```
- Use separate layers for parts that move independently (e.g. `Body`, `Tool`).

## 2. Plan

Write down the pixel box of each part (head, torso, legs, tool) for the first frame, in sprite coordinates, so they fit the guide's proportions. Put the feet or base on the bottom rows with the pivot at the bottom centre, and leave a 1-2 px margin.

Plan the boxes **1 px inside** their final size. `outline_cel` adds the outline *outside* the shape, so a body drawn down to row 28 ends at row 29 once outlined. Measure the proportions with the outline included.

## 3. Passes

Do one pass at a time, and **review after every pass** (step 4) before starting the next.

1. **Silhouette** in one flat colour. Use `draw_rows` for anything under ~12 px (faces, hands, animals), and shape tools only for large forms.
2. **Flat colours**: the *base* step of each material's ramp from the guide.
3. **Shading** from the top-left: the *light* step on the top and left, the *shadow* step on the right, the bottom and under overhangs. No pillow shading, dithering or anti-aliasing.
4. **Outline**: `outline_cel(color="#181425")` on each character, animal, crop and prop layer. Not on ground tiles.

## 4. Review (after every pass)

- `view_sprite` (use `region` to zoom into details) and check it against the guide.
- `get_color_stats`: every colour must be from the palette, and a character uses at most ~10.
- `lint_sprite`: fix detached parts and stray pixels. Leave deliberate single pixels such as eye glints.
- If it doesn't read at 1x, change the shape, not the details.

## 5. Animate

- Call `animation_workflow_guide` first.
- Work pose to pose: `copy_frame`, then erase and redraw the part that moves. Tween only rigid objects.
- Feet stay on the same row in grounded animations.
- Set durations from the guide's timing table with `set_frame_duration`.
- Tag with `set_tag`, lower case. Directional tags are `<action>-<down|up|side>`.
- `export_tag` a preview GIF of each animation and look at it before going on.

## 6. Export into the project

Always use these settings and absolute paths:

```
export_spritesheet(
  filename="<name>.aseprite",
  output_filename="$PROJECT/assets/sprites/<name>.png",
  data_filename="$PROJECT/assets/sprites/<name>.json",
  sheet_type="horizontal", data_format="json-array",
  list_tags=True, scale=1, padding=0)
```

Export previews as `$PROJECT/assets/sprites/preview/<name>-<tag>.gif` (scaled up is fine; the game never loads them).

Then copy the source back:
`cp ~/.local/share/aseprite-mcp/<name>.aseprite $PROJECT/assets/sprites/<name>.aseprite`

## 7. Verify

- Run `pnpm test`. `src/render/artAssets.test.ts` checks the new sheet's frame size, palette and alpha. Fix the art if it fails; never add an exemption for new art.
- For a new character role, also follow "Adding a sheet for a new role" in `docs/ASSETS.md` (required tags, loading).
- If a rule in the guide got in the way, update `docs/ART_STYLE.md` (the rule plus one line on why) in the same change, rather than bending it silently.
