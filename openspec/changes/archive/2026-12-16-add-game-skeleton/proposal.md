# Proposal

## Why

Nothing exists yet. Every later system (farmer, crops, animals, economy, travel) needs a running
game: a tile map to look at, a camera to move around it, and a simulation clock that the player
can pause and speed up. This is milestone 1 of the MVP in `docs/DESIGN.md`.

## What Changes

- Create the TypeScript + Vite + PixiJS project with a strict split between simulation, rendering and UI.
- A fixed-timestep simulation clock that runs independently of frame rate, with in-game days and hours.
- Pause / 1× / 2× / 4× speed controls (buttons and keyboard), with nights fast-forwarded.
- A ~40×30 tile farm map rendered with simple shapes (grass, dirt path, farmhouse, roadside stand).
- Camera pan (drag / WASD / edge) and zoom (wheel), clamped to the map.
- Hovering/clicking a tile shows its info in a side panel.
- Top bar with the current day and time and the speed controls.

## Capabilities

### New Capabilities
- `game-clock`: in-game time, day/night cycle, pause and speed control.
- `farm-map`: the tile grid of the farm, its fixed starting structures, camera navigation and tile inspection.

### Modified Capabilities
- None.

## Impact

- New codebase: `package.json`, Vite config, `src/sim`, `src/render`, `src/ui`.
- Dependencies: `pixi.js`, `vite`, `typescript`, `vitest`.
- Establishes the architecture every later change builds on.
