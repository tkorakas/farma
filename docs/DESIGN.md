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

- Soil tiles have a water level; dry soil stalls growth; long drought kills crops.
- Lifecycle: plow → plant → (water) → grow → harvest → item in storage.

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
- Save: serialize sim state to localStorage/IndexedDB.
- Later desktop/Steam build via Tauri or Electron.
- Tests: Vitest for sim (economy, growth, jobs).

## 10. Milestones

1. **Skeleton**: grid render, camera pan/zoom, time & speed controls.
2. **Farmer & jobs**: pathfinding, job queue, build fields, plant/water/harvest wheat.
3. **Chickens**: coop, needs, eggs, collection, storage & spoilage.
4. **Economy**: stand, cash, loan, ledger, bankruptcy.
5. **World map**: bike trip, town market & shop, price pressure.
6. **Truck & city contract**, grants chain → MVP complete.
7. **Balance pass & save/load.**
