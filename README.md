# Farma

A top-down, real-time farm management sim in the browser. You don't walk around: you give
orders, and your farmer carries them out on a living tile map. Grow, sell, reinvest, and keep
the farm out of bankruptcy.

Built with TypeScript, [PixiJS](https://pixijs.com/) (map rendering) and
[Preact](https://preactjs.com/) (HTML UI), bundled with Vite and tested with Vitest.

- Game design: [`docs/DESIGN.md`](docs/DESIGN.md)
- Art assets and export contract: [`docs/ASSETS.md`](docs/ASSETS.md)
- Knowledge book entries (how to write one): [`docs/KNOWLEDGE.md`](docs/KNOWLEDGE.md)
- Specs and planned changes: [`openspec/`](openspec/) (see [Workflow](#workflow))

## Status

Early development. What works today:

- A 40×30 tile farm inside a wooden fence, with a farmhouse and its yard, a roadside stand by the
  gate, and a dirt path from the door out through the gate to the road; pan and zoom camera, which
  can scroll a little past the farm edge over the wild grass around it. The farmhouse, stand, fence,
  grass, yard, path and beds are drawn from sprite sheets, with flat colours as a fallback.
- A game clock (Day N, HH:MM) with pause and 1×/2×/4× speed; nights are fast-forwarded.
- **The farmer**, who walks the map with A* pathfinding and works 06:00–20:00.
- **A job queue**: orders are queued first-in, first-out; the farmer takes the oldest job they
  can reach. Jobs can be cancelled, and the jobs panel shows status and progress.
- **Beds**: mark out plots of up to 6×6 tiles and order the farmer to dig them. New beds keep a
  1-tile walkway from every other bed (sides and corners); fence, path and yard may sit right next to
  them. A bed can be removed from its tile panel.
- **Inventory**: a 30-slot farmhouse storage and the farmer's 10-slot pack (quick bar). The farmer
  fetches and stores goods at the farmhouse door on your orders.
- **Planting**: paint seeds from the quick bar onto dug beds; the farmer plants one tile at a time.
  Each tile of a bed holds its own crop.

- **Plant lifecycle**: planted crops grow through stages, need water, wilt and die when neglected.
  A drop above a tile shows a plant that needs water.

- **Plant care**: the **Water**, **Harvest** and **Clear** tools in the toolbar are drag brushes over
  bed tiles, one job per tile. Water thirsty plants (the drop hint), harvest ripe ones into the pack
  (tomatoes regrow up to three times), and clear spent or dead plants so the tile can be planted
  again. The tile panel and notices offer the same action as a button. Esc or right-click leaves a tool.

Next up: chickens and storage.

## Requirements

- Node.js 22+
- pnpm 10+

## Getting started

```sh
pnpm install
pnpm run dev      # then open http://localhost:5173
```

## Commands

Run these from the project root:

```sh
pnpm install      # install dependencies
pnpm run dev      # start the dev server (http://localhost:5173)
pnpm test         # run unit tests once (pnpm run test:watch to watch)
pnpm run lint     # ESLint, including the sim → render/ui import ban
pnpm run typecheck
pnpm run build    # typecheck + production build into dist/
```

## Controls

| Input | Action |
| --- | --- |
| Drag / WASD / arrow keys | Pan the camera (middle-drag also pans while a tool is active) |
| Mouse wheel | Zoom toward the cursor |
| Click a tile | Inspect it (Esc closes) |
| Space | Pause / resume |
| 1 / 2 / 3 | 1× / 2× / 4× speed (also unpauses) |
| **Bed** button (bottom toolbar) | Bed tool: left-drag on free grass (not path or yard) to mark out a bed, up to 6×6 (green preview = valid, red = invalid). A new bed must leave a 1-tile walkway to every other bed; the tiles around existing beds are shaded faintly while the tool is active. The preview shows its size (e.g. `4×3`) while dragging. Esc or right-click leaves the tool |
| **Dig** (tile panel, on an untilled bed) | Queue a dig job for that bed; works while paused |
| **Remove bed** (tile panel, on a bed) | Turn the bed back into grass at once and cancel every order on it; works while paused. An untilled bed goes on the first press; a dug bed asks for a second press, saying how many plants (or the dug soil) will be lost. Selecting another tile drops the question |
| Click a farmhouse tile | Open the storage window: click a usable stack (seeds, fertilizer) to queue a fetch into the farmer's pack; Esc or × closes |
| Quick bar (bottom centre) | Left-click a filled slot to select it as the brush (click again to clear); seeds paint plant orders. Right-click a filled slot to queue a store back to the farmhouse. Dashed slots have a fetch or store pending |
| **Seed brush** (seeds in the active quick bar slot) | Left-drag over a *dug* bed to order planting, one job per tile; a single click plants one tile. Clicking off a bed still inspects the tile, and middle-drag still pans. A notice explains the first skipped tile (not dug, already planted, out of seeds) and fades after 3 s; Esc or a click closes it. On "Dig this bed first", its **Dig** button queues the dig. The slot shows how many seeds are still free; a slot with queued plant jobs can't be stored |
| **Jobs** button / J | Open or close the jobs panel: every job oldest first, with status, progress and Cancel |

The farmer works 06:00–20:00. They take the oldest job they can reach, walk to it and work it;
at 20:00 they go home and resume the same job at 06:00. A progress bar over the bed shows the work.

### Dev hook

The farmhouse starts empty and nothing produces items yet. In `pnpm dev`, press backquote (`` ` ``)
to open the debug panel. Its **Items** section gives any item type and quantity to the farmhouse
(Give is disabled with a "won't fit" hint when the amount doesn't fit), adds one full stack with
"+1 stack", and clears storage with "Empty farmhouse". It works while paused and doesn't pause the
game. Sections can be collapsed, and the key is ignored while typing in a field.

Its **Plants** section has **Water all** (every living plant counts as just watered) and
**Grow +1 day** (every living plant gains a game day of growth). Both also exist as the commands
`debugWaterAll` and `debugGrowDay`.

The console still works too: `game.debugGive('wheatSeeds', 70)` (also `tomatoSeeds`, `fertilizer`,
`eggs`, and one seed item per vegetable: `radishSeeds`, `lettuceSeeds`, `peaSeeds`, `carrotSeeds`,
`cucumberSeeds`, `beetrootSeeds`, `onionSeeds`, `cabbageSeeds`, `potatoSeeds`, `pumpkinSeeds`). Quantities must be positive whole numbers. None of this exists in production builds.

## Code layout

```
src/
  sim/     pure game state and rules: no DOM, no Pixi, no Math.random/Date.now (enforced by ESLint)
  render/  PixiJS views and camera; reads sim state, never mutates it
  ui/      Preact HTML overlay; reads sim state, sends commands
  game.ts  wires the loop: input → commands → sim step → render/ui
```

The sim advances in fixed steps of one in-game minute (4 steps per real second at 1× during the
day, 50× faster at night). All player actions are command objects queued and applied at the start
of the next step, so a game is deterministic given its seed and command sequence.

## Workflow

Features are planned as OpenSpec changes before they
are built. Each change in `openspec/changes/<name>/` has a proposal, a design, spec deltas and a
task list. Archived changes are merged into the living specs in `openspec/specs/`, which describe
how the game currently behaves.
