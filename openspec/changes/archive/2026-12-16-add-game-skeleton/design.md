# Design

## Context

Greenfield project. The bar is a Prison Architect–style management sim in the browser, built in
TypeScript by a developer who knows the language. The architecture set here is the one every
later change builds on, so this design is mostly about structure.

## Goals / Non-Goals

**Goals:**
- A deterministic simulation that can run without any rendering (for tests and the headless balance runner in milestone 7).
- Rendering that scales to hundreds of moving agents and a few thousand tiles at 60 FPS.
- UI panels that are quick to build and easy to read.

**Non-Goals:**
- Art, animation, sound.
- Mobile/touch support.
- Desktop packaging (Tauri/Electron comes later).

## Decisions

### 1. Stack: TypeScript + Vite + PixiJS v8 + Preact for UI
- **Pixi** renders the map with WebGL and handles many sprites cheaply. *Alternative:* plain Canvas 2D. It's simpler, but it gets slow once we draw many agents and overlays. *Alternative:* Phaser, which brings a whole game framework (scenes, physics) we don't need.
- **Preact** for the HTML overlay UI (top bar, panels, ledger, market screens). It's small (~4 KB) and works with components and JSX. *Alternative:* vanilla DOM. That's fine for a top bar, but it gets painful for the ledger, market and contract screens coming in later milestones.
- **Vitest** for tests.

### 2. Three layers with one-way dependencies
```
src/
  sim/      pure game state + rules. No DOM, no Pixi, no Date.now/Math.random.
  render/   Pixi views; read sim state, never mutate it.
  ui/       Preact components; read sim state, send commands.
  game.ts   wires the loop: input → commands → sim.step → render/ui
```
- `sim` may not import from `render` or `ui`. This is enforced with ESLint `no-restricted-imports`.
- Player actions are **command objects** (`{ type: 'setSpeed', speed: 2 }`) queued and applied at the start of the next sim step. This gives determinism, makes replays and saves possible, and stops the UI from changing state directly.
- Randomness goes through a seeded RNG that's stored in the state.

### 3. Fixed-step loop
- One sim step is **1 in-game minute**. At 1×, daytime runs 16 h in 240 s, so there are **4 steps per real second**. 2× and 4× scale that, and at night the step rate is multiplied by ~50.
- The loop keeps an accumulator of real time × speed and runs whole steps, capped at a maximum number of steps per frame. Anything over the cap is dropped (Spec: slow frames catch up within a limit).
- Rendering interpolates between the previous and current state using the accumulator remainder, so agents move smoothly even with only 4 steps a second. This matters from milestone 2 on, when the farmer starts walking.
- *Alternative:* variable timestep. It's simpler, but it isn't deterministic and makes balancing and tests flaky.

### 4. Map data
- The map is stored as flat typed arrays (`terrain: Uint8Array`, `structureId: Int32Array`) indexed `y * width + x`, with structures in a separate record by id. This is compact, quick for pathfinding, and easy to serialize.
- The starting layout comes from a small hard-coded generator function, which is enough for the MVP.

### 5. Rendering
- The static terrain layer is drawn once into a container and cached as a texture. It's redrawn only when the terrain changes.
- Structures, hover highlight and later agents and overlays each get their own layer.
- The camera is a Pixi container transform. Zooming toward the cursor works by keeping the cursor's world point fixed, and the camera is clamped after every change.

## Risks / Trade-offs

- [4 steps per second feels choppy] → Render interpolation (Decision 3). If systems later need finer timing, steps can be made smaller without changing the specs.
- [Preact plus Pixi means two rendering systems] → They have clearly separate jobs: Pixi for the world, DOM for UI. Pointer events reach the canvas only when they aren't over the UI.

## Open Questions

- Exact colours and tile size in pixels. These can be tuned at any time.
