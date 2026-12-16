# Proposal

## Why

Reach is how you progress in this game. The bike trip to town is the first trade-off between
selling more and keeping the farm running: while the farmer is away, nothing gets done at home.
The town shop is also where you reinvest. Milestone 5 in `docs/DESIGN.md`.

## What Changes

- World map screen with nodes: Farm, Town, and City (locked). Routes show travel time.
- Vehicles: the bike (carries 10 units, reaches Town only).
- Trips: choose a destination, load cargo from storage, and travel. The farmer is gone for the travel time each way, and **no farm jobs are done while away**.
- On arrival the game pauses and the town screen opens:
  - **Market**: sell cargo at better prices than the stand. Each item's price drops as you sell more of it and recovers over the following days.
  - **Shop**: buy seeds, chicken feed and chickens, which are brought home on the return trip and count toward the bike's capacity.
- New grant: *Into Town* (finish a trip to the market).

## Capabilities

### New Capabilities
- `travel`: the world map, locations, routes, vehicles, cargo capacity, trips and the farmer being away.
- `markets`: selling at a location's market, dynamic prices that react to supply, and the shop.

### Modified Capabilities
- `worker-jobs`: the farmer is unavailable while on a trip, and jobs wait.
- `grants`: adds the *Into Town* grant.

## Impact

- `src/sim`: travel and markets modules plus tests (price pressure and recovery).
- `src/ui`: world map, trip/loading dialog, market and shop screens.
- Depends on `add-economy-and-bankruptcy`.
