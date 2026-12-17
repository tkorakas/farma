# Art assets

## Layout

Art lives under `assets/`. Each sprite keeps three files side by side under one base name:

```
assets/sprites/farmer.aseprite   editable source
assets/sprites/farmer.png        exported spritesheet
assets/sprites/farmer.json       exported metadata
assets/sprites/preview/*.gif     previews; never loaded by the game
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

| Role   | Required tags                 |
| ------ | ----------------------------- |
| farmer | `idle`, `walk`, `dig`, `plant` |

An invalid sheet (missing tag, tag range outside the frames or reversed, unequal frame sizes, bad JSON) is rejected. The game still starts, logs one `console.error` naming the sheet and the problem, and the view keeps its primitive drawing.

## Adding a sheet for a new role

1. Create `assets/sprites/<role>.aseprite`, tag its animations, export `.png` + `.json` as above.
2. Add `<role>: [...tags]` to `REQUIRED_TAGS` in `src/render/sheet.ts`.
3. Import the files and call `loadCharacter('<role>', url, json)` in `src/render/assets.ts`; add the field to `Assets`.
4. Pass the clips to the view; keep the primitive drawing when they are `undefined`.

## Aseprite MCP workflow

The MCP tools save under `~/.local/share/aseprite-mcp/`, not the project. After every edit:

1. Copy the `.aseprite` into `assets/sprites/`.
2. Re-export the `.png` and `.json` (and previews) from that copy, using absolute paths into `assets/`.

Otherwise the committed sheet drifts from its source.
