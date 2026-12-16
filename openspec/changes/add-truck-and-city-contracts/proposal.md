# Proposal

## Why

The truck is the MVP's big goal: it unlocks the City and wholesale contracts, the step from
"selling outside the house" to "running a business". Finishing the first contract wins the MVP.
Milestone 6 in `docs/DESIGN.md`.

## What Changes

- The truck can be bought at the town shop for a large price. It carries 100 units and reaches both Town and City.
- When you own the truck, the City node unlocks on the world map (5h travel each way).
- City wholesaler offers **contracts**: an item, an amount, a deadline day and a payout ("Deliver 60 eggs by day 20 for $X").
- Accept a contract, deliver all or part of it over one or more trips, and get paid when it's complete. Missing the deadline costs a penalty.
- Contracts panel lists active contracts, progress and deadlines.
- New grants: *Wheels* (buy the truck) and *Export* (complete your first city contract). Finishing *Export* shows the **MVP victory screen**, and you can keep playing afterwards.

## Capabilities

### New Capabilities
- `contracts`: contract offers, accepting, delivery progress, deadlines, payouts and penalties.

### Modified Capabilities
- `travel`: adds the truck and the City location, which unlocks when you own the truck.
- `markets`: the shop sells the truck. The City has a wholesaler instead of a retail market.
- `grants`: adds *Wheels* and *Export*, and the victory condition.

## Impact

- `src/sim`: contracts module plus tests; changes to travel and markets.
- `src/ui`: contracts panel, city screen, victory screen.
- Depends on `add-world-map-and-town`.
