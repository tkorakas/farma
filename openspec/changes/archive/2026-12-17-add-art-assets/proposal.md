# Proposal

## Why

The game draws everything with Pixi `Graphics` primitives, and the farmer is a blue circle. A
first farmer sprite now exists (`assets/sprites/farmer.*`, made with the Aseprite MCP), but
nothing defines where art lives, how it is authored and exported, or how the renderer loads it.
Without that, each new sprite will invent its own layout and the renderer will break the first
time a file is missing or renamed. This change fixes the conventions and the loader once, so
later changes (starting with farmer animation) only have to use them.

## What Changes

- **Layout**: art lives under `assets/`. Each asset keeps its editable `.aseprite` source next to
  its exported spritesheet (`.png`) and metadata (`.json`). Preview GIFs go in a `preview/` folder
  and are not loaded by the game.
- **Export contract**: sheets are horizontal strips of equal-size frames, exported with
  tag metadata. Frame timings and animation names come from the `.json`, never hard-coded.
- **Character tag contract**: a character sheet names its clips by tag. The farmer sheet must
  provide `idle`, `walk`, `dig` and `plant`. A sheet is valid only if its required tags exist.
- **Loader**: the renderer loads a sheet and its metadata once at startup and exposes named
  animation clips (frames and per-frame durations) to views.
- **Fallback**: if a sheet fails to load or lacks a required tag, the game still starts and the
  affected view falls back to its current primitive drawing. The failure is logged once.
- **Authoring workflow**: the Aseprite MCP workflow is recorded, including that it saves outside the
  project and that finished files must be copied into `assets/` and re-exported.

Out of scope: animating the farmer in the game, facing and flipping, other directions, and tying
clips to jobs. Those belong to a follow-up change that uses this one.

## Capabilities

### New Capabilities
- `art-assets`: where art is stored, the export and tag contract for sprite sheets, how the
  renderer loads sheets into named clips, and the fallback when assets are missing or invalid.

### Modified Capabilities

## Impact

- New: `src/render/` asset loader and its unit tests (metadata parsing and validation are pure).
- Startup in `src/game.ts` awaits the asset load before the first render.
- `assets/sprites/` already holds the farmer files; no files move.
- Vite imports sheets from `assets/` directly (root is the project root); no `public/` folder.
- No sim, save format or UI changes.
