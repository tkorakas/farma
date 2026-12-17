# Proposal

## Why

`add-plant-lifecycle` makes plants grow, thirst, wilt and die, but the player has no way to act
on it. This change adds the orders that close the loop: water what is thirsty, harvest what is
ripe, clear what is spent or dead. Every order comes from the player, as with digging and planting.

## What Changes

- **Water order**: a brush like the seed brush. With a watering tool active, dragging over bed
  tiles orders watering for each planted tile that is not already full. One job per tile, done by
  the farmer standing on the tile.
- **Harvest order**: dragging with the harvest tool over ripe plants queues one harvest job per
  tile. Completing it puts the yield in the farmer's pack. Species that regrow go back to growing
  until their harvests run out, then they are spent.
- **Clear order**: dragging with the clear tool over spent or dead plants queues one clear job per
  tile and returns the tile to empty so it can be planted again.
- **Refusals**: tiles that cannot take the order (nothing planted, not ripe, already ordered)
  are skipped, and one notice explains the first skip, reusing the notices from `add-planting`.
- **Hints and orders connect**: a tile showing a hint can be ordered right from the notice or the
  tile panel with one click (Water, Harvest, Clear), matching the Dig action on notices.
- **Pack capacity**: a harvest is refused when the pack has no room for the yield, with a notice.

## Capabilities

### New Capabilities
- `plant-care`: the water, harvest and clear tools and strokes, their jobs, refusals, pack and
  storage effects, and regrowth after harvest.

### Modified Capabilities

None. The new jobs are described inside `plant-care`.

## Non-goals (later changes)

- Automatic care. Nothing is watered, harvested or cleared unless the player orders it.
- Selling or contracts (`add-economy-and-bankruptcy`, `add-truck-and-city-contracts`). Harvested
  items go to the pack and then to storage through the existing store order.
- Water cost or a watering can with a limited supply.
- Grouping many care jobs into one row of the jobs panel.

## Impact

- `src/sim`: `orderWater`, `orderHarvest`, `orderClear`, three job handlers, refusals, tuning.
- `src/ui`, `src/game.ts`: tool selection (toolbar), stroke bookkeeping reuses the planting
  stroke helpers, notices with actions, jobs panel text.
- `src/render`: job bars on tiles (already there for plant jobs).
- Requires `add-plant-lifecycle`.
