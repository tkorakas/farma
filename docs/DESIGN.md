# Farm Strategy Game — Design Doc (MVP)

Working title: **Homestead** (placeholder)

## 1. Pitch

A top-down, real-time management game in the spirit of Prison Architect, set on a farm.
You don't walk around: you give orders. Your farmer (later, hired hands) carries them out
on a living tile map. You start with a small plot, a few chickens, a roadside stand and a bike.
Grow, sell, reinvest, and unlock vehicles that open up new markets — or go bankrupt trying.

## 2. Pillars

1. **Orders from above.** The player plans; agents execute. Labor is the scarce resource.
2. **A living farm.** You can watch everything happen: the farmer walks, carries, plants;
   chickens wander, eat, lay. Problems are visible before they show up in numbers.
3. **Reach is progression.** Vehicles gate the map and trade: bike → truck → more.
4. **Money is the pressure.** Debt, daily costs and spoilage make every decision matter.

## 3. What we borrow from Prison Architect

| Prison Architect | Our version |
|---|---|
| Place blueprints, workers build them | Zone fields / place coop & stand as blueprints; farmer builds them |
| Workers pull jobs from a global queue | Farmer pulls jobs (plant, water, harvest, feed, collect, restock stand) by priority |
| Prisoner needs (hunger, etc.) | Animal needs (hunger, thirst) drive production & health |
| Daily regime/schedule | Farm day schedule: work hours, rest, market trips |
| Grants (guided objectives + cash) | **Farm Grants**: milestone objectives with payouts — act as the tutorial |
| Finance report screen | Ledger: daily income/expense breakdown, loan status |
| Overlays | Overlays: soil water, crop growth, animal needs |
| Speed controls & pause | Pause / 1× / 2× / 4×, orders can be queued while paused |

## 4. Core loop

```
Produce → Sell → Invest → Expand reach → Produce more / better
```

## 5. Time

- Real time, fixed-step simulation (e.g. 10 ticks per in-game minute, independent of FPS).
- 1 in-game day ≈ 4 real minutes at 1×. Day runs 06:00–22:00 work, night is fast-forwarded.
- Pause / 1× / 2× / 4×.

## 6. Systems (MVP)

### 6.1 Map & building
- Tile grid farm (~40×30 tiles). Farmhouse, path, roadside stand fixed at start.
- Player can: zone **fields** (rectangles of soil tiles), place a **chicken coop**,
  place a **feed trough** / **water trough**, **demolish**.
- Placement creates a blueprint; the farmer builds it (takes time, costs money up front).

### 6.2 Agents & jobs
- Single agent at MVP: **the farmer**. Hiring hands is the first post-MVP feature.
- Global **job queue** with priorities (urgent animal needs > harvest > water > plant > restock).
- Farmer picks the nearest high-priority job, pathfinds (A*), performs it (timed), carries items.
- Farmer has **energy**; must sleep at night. Overwork → slower work.

### 6.3 Crops
| Crop | Grow time | Water need | Shelf life | Base price |
|---|---|---|---|---|
| Wheat | 6 days | low | never spoils | low |
| Tomato | 3 days | high | 3 days | medium |

- Each kind of plant is a **species** (`src/plants/<species>/`): stages with growth thresholds, how often it
  must be watered, how long it survives without, harvest data and its own sprite sheet. Species are
  stateless; a planted tile stores only `grown`, `wateredAt`, `harvestsLeft`, `stalled` and `dead`.
- One lifecycle system advances every plant each game minute (day and night). A plant grows only while
  its needs are met. An overdue need stalls growth, wilts the plant after half of its grace period and
  kills it when the grace ends. Watering a wilting plant in time recovers it with its growth kept.
- Starting numbers (days, in `tuning.ts`): wheat ripe in 6, water every 2, grace 1; tomato ripe in 3,
  water every 1, grace 0.5, three harvests.
- A thirsty plant shows a drop above its tile (calm blue, red with a glow once wilting). The tile panel
  shows species, stage, progress and status.
- Lifecycle: plow → plant → water → grow → harvest → item in storage. Every step is a player order.
- **Care tools** (toolbar: Water, Harvest, Clear) are brushes like the seed brush: drag over bed tiles
  to queue one job per tile. A tile that cannot take the order is skipped and one notice explains the
  first skip. Water works on any living plant (watering early restarts its interval). Harvest needs a
  ripe plant and room in the pack for the yield, counting harvests already queued. Clear needs a
  spent or dead plant and empties the tile.
- A harvest adds the yield to the pack. A plant that regrows (tomato) drops back to its `regrowTo`
  growth with one harvest fewer; with none left, or no regrowth (wheat), it is **spent**: it stays on
  the tile, needs nothing and shows withered until cleared.
- A tile's hint, notice or panel offers the matching one-click action (Water, Harvest or Clear).
  Times are `WATER_MINUTES`, `HARVEST_MINUTES` and `CLEAR_MINUTES` in `tuning.ts`.

### 6.4 Animals
- **Chickens**: wander inside coop area, need food (wheat/feed) and water.
- Fed & watered → lay ~1 egg/day in coop nests. Farmer collects.
- Starving several days → sick → dies.
- Buy more chickens in town.

### 6.5 Storage & spoilage
- Farmhouse storage (capacity-limited). Items have age; perishables spoil.

### 6.6 Selling
- **Roadside stand**: farmer restocks it; passers-by buy slowly at low prices. Passive income.
- **Town market** (bike): sell at better prices; prices drop as you sell more that day
  (supply pressure) and recover over days.
- **City wholesaler** (truck): **contracts** — "Deliver 60 eggs by day 20 for $X".
  Failing a contract costs reputation/penalty.

### 6.7 Travel
- World map: Farm ↔ Town (bike, 2h one way, carries 10 units) ↔ City (truck only, 5h, 100 units).
- While the farmer travels, **no work happens on the farm** — the central trade-off of the MVP.
- Trip = choose destination, load cargo, go; on arrival a market screen opens (time paused).

### 6.8 Shop (town)
- Seeds, chicken feed, chickens, building materials, **the truck** (big goal purchase).

### 6.9 Economy & failure
- Start: small cash + **bank loan** with a weekly repayment.
- Daily costs: feed if not self-produced, upkeep.
- Miss **2 consecutive loan payments → foreclosure → game over.**
- Ledger shows daily income/expenses and the next payment due.

### 6.10 Grants (tutorial + goals)
1. *Getting Started*: plant your first field, collect 10 eggs. → small cash
2. *Open for Business*: sell $100 at the stand.
3. *Into Town*: complete a bike trip to the market.
4. *Wheels*: buy the truck.
5. *Export*: complete your first city contract. → **MVP win condition**

## 7. UI

- Top bar: cash, day/time, speed controls, next loan payment.
- Bottom bar: build tools (Field, Coop, Trough, Demolish), Jobs, Ledger, Grants, Map.
- Click entity → info panel (crop growth, chicken needs, farmer task).
- Overlays toggle: water, growth, needs.
- Art: simple shapes & colors only. Upgrade later.

## 8. Out of scope for MVP

Hired workers, seasons/weather, cows/other animals, multiple cities, negotiation,
reputation system, events, research tree, sound, real art.

## 9. Tech

- **TypeScript + Vite + PixiJS** (WebGL 2D rendering, handles thousands of sprites).
- UI as HTML/CSS overlay (fast to build, crisp text).
- Strict separation:
  - `sim/` — pure deterministic simulation: state + `tick(state, dt)`, no rendering imports. Unit-testable.
  - `render/` — Pixi views that read sim state.
  - `ui/` — HTML panels that read state and dispatch commands.
  - `commands` — every player action is a command object applied to sim (enables save/replay).
- Save/load, in three layers:
  - `sim/snapshot.ts` — `serialize` / `deserialize` between `GameState` and versioned JSON text (`SAVE_VERSION`). Pure, no I/O. Unreadable saves (newer or unknown version, corrupt) throw a typed `SaveError` before anything is replaced. When the state shape changes, bump the version and add a migration; a snapshot test of a fresh game's shape fails to remind you.
  - `persistence/` — the async `SaveStore` interface (`list`, `get`, `put`, `delete`) with `MemoryStore` (tests) and `IndexedDbStore` (browser). Stores treat the save text as opaque and keep a `SaveMeta` (id, day, savedAt, version) beside it. **A future server backend only has to implement `SaveStore`** (for example over HTTP); game code and save data do not change. **A game has exactly one save** (id `game`); the player never names, picks or deletes saves. If several games are added later, each gets its own id, still with one save each.
  - `Game` — takes a `SaveStore`; saves itself on every new day, 1.5 s after the last command (at most 10 s apart during a burst) and when the page is hidden or closed (IndexedDB writes can be cut off while a page unloads, so that save is also stashed synchronously in `localStorage` and moved into the store at the next startup; serialized synchronously, written in the background, writes queued in order; held while the startup menu is open so a fresh game cannot overwrite the real save); `savedGame()`, `load()`, `loadState(state)` (swaps the state, rebuilds the loop and views, resets UI state, pauses at the saved speed). Storage failures become notices and never stop the sim. The menu (New Game, Continue) opens on startup and from the toolbar.
- Later desktop/Steam build via Tauri or Electron.
- Tests: Vitest for sim (economy, growth, jobs).
- Balance: every pacing or money number (work durations, growth times, prices, costs, loan terms, capacities) lives in `src/sim/tuning.ts`; sim rules import from it and never embed such numbers.

## 10. Milestones

1. **Skeleton**: grid render, camera pan/zoom, time & speed controls.
2. **Farmer & jobs**: pathfinding, job queue, build fields, plant/water/harvest wheat.
3. **Chickens**: coop, needs, eggs, collection, storage & spoilage.
4. **Economy**: stand, cash, loan, ledger, bankruptcy.
5. **World map**: bike trip, town market & shop, price pressure.
6. **Truck & city contract**, grants chain → MVP complete.
7. **Balance pass & save/load.** Save/load is done (see §9); the balance pass is in `add-save-load-and-balance`.
