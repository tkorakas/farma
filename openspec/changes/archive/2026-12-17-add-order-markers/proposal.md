# Proposal

## Why

Water, harvest and clear orders show nothing on the map until the farmer starts working on them, and the farmer may be far away. After a few orders the player cannot remember which tiles they already ordered, and re-ordering is refused as "already ordered" with no visible cause. Planting already marks its queued tiles with a faint ring; care orders are the gap.

## What Changes

- Every tile with a queued or in-progress water, harvest or clear order shows a small order marker, one icon per kind of order.
- A queued order reads as waiting (dimmed); an order the farmer is working on reads as active (full strength).
- The marker is separate from the plant's need hint, so a thirsty plant with a water order shows both without confusion.
- A new sprite sheet supplies the three icons, following the existing art contract.
- Planting keeps its existing ring. Unifying the two is out of scope.

## Capabilities

### New Capabilities
- `order-markers`: on-map markers that show which tiles have a pending care order and what kind it is.

### Modified Capabilities
<!-- None. Need hints (plant-alerts) and job behavior (worker-jobs) are unchanged. -->

## Impact

- New `assets/sprites/order-markers.{aseprite,png,json}`.
- Rendering only: a new marker view in `src/render`, asset loading in `src/render/assets.ts`, and layer wiring in `src/game.ts`. No simulation, save-format or job changes.
- Reads existing job state (`state.jobs`, care job types) without altering it.
