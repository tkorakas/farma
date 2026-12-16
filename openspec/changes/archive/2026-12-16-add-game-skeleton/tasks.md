# Tasks

## 1. Project setup

- [x] 1.1 Scaffold a Vite + TypeScript (strict) project with `pixi.js`, `preact` and `vitest`, and verify `pnpm run dev` serves a blank page and `pnpm test` runs
- [x] 1.2 Create the `src/sim`, `src/render`, `src/ui` folders and an ESLint rule that blocks `sim` from importing `render`/`ui`, and verify `pnpm run lint` fails on a deliberate bad import
- [x] 1.3 Add `.gitignore`, a `README.md` with the run/test commands, and verify the commands work as written

## 2. Simulation core and clock

- [x] 2.1 Implement the game state, the command queue and a seeded RNG in `sim`, and verify with unit tests that commands are applied in order on the next step
- [x] 2.2 Implement the clock (day, minute-of-day, speed, paused) with a new game starting paused on Day 1 06:00, and verify with a unit test
- [x] 2.3 Implement the step function with the new-day signal at 06:00, and verify with a test that stepping across midnight raises exactly one new-day signal
- [x] 2.4 Implement the fixed-step accumulator loop with speed multipliers, night fast-forward and a max-steps-per-frame cap, and verify with tests for day length (16 h ≈ 240 s at 1×), night length (≤ 10 s) and the cap
- [x] 2.5 Add a determinism test: the same commands run at two different simulated frame rates reach identical state

## 3. Farm map

- [x] 3.1 Implement the 40×30 tile grid with terrain, structures and walkability, and verify with unit tests
- [x] 3.2 Implement the starting-layout generator (farmhouse, roadside stand at the road edge, connecting path), and verify with tests that each exists once and the path is continuous

## 4. Rendering and camera

- [x] 4.1 Set up the Pixi application full-window with resize handling, and verify the canvas fills the window after resizing
- [x] 4.2 Render the cached terrain layer, the structure layer and grid lines with distinct flat colors, and verify visually in the browser
- [x] 4.3 Implement camera pan (drag, WASD/arrows) and zoom-to-cursor with clamping, with the camera math covered by unit tests, and verify manually that edges and zoom limits hold
- [x] 4.4 Implement tile hover highlight and screen-to-tile picking, and verify with a unit test for picking at several zoom levels

## 5. UI

- [x] 5.1 Build the Preact top bar with "Day N, HH:MM" and pause/1×/2×/4× buttons showing the active speed, and verify the time updates while running
- [x] 5.2 Add keyboard shortcuts (Space, 1/2/3) through the command queue, including "picking a speed while paused resumes", and verify manually and with a command-level unit test
- [x] 5.3 Build the tile info panel (coordinates, terrain, structure) that opens on click and closes on Escape, works while paused and doesn't pass clicks through to the map, and verify manually

## 6. Integration check

- [x] 6.1 Play-through check: start a game, pan, zoom, inspect the farmhouse, run a full day at 4× and confirm the day counter advances, with no console errors

## Workflow follow-up

- Archive this change after review, so `game-clock` and `farm-map` become main specs that `add-farmer-jobs-and-crops` can modify.
