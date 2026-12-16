# Proposal

## Why

Without money there is no strategy and no way to lose. This change brings in cash, debt and
the roadside stand as the first source of income, plus grants that work as the tutorial.
Milestone 4 in `docs/DESIGN.md`.

## What Changes

- Cash balance. Building structures costs money up front, and spending you can't afford is refused.
- A starting bank loan with a weekly repayment that is taken automatically. Missing **two payments in a row** means foreclosure, which is **game over**.
- Daily upkeep costs.
- Ledger screen: income and expenses per day by category, current debt, and the next payment due.
- Roadside stand: the farmer restocks it from storage, passing customers buy items slowly at low fixed prices, and the money goes into cash.
- Grants framework: milestone objectives with cash rewards, shown in a Grants panel. First grants: *Getting Started* (plant a field, collect 10 eggs) and *Open for Business* (sell $100 at the stand).
- Top bar shows cash and the next loan payment. Game-over screen.

## Capabilities

### New Capabilities
- `finances`: cash, transactions, costs, the bank loan, repayments, the ledger and bankruptcy/game over.
- `roadside-stand`: stand stock, restocking, passive customer sales and stand prices.
- `grants`: milestone objectives, tracking progress, and paying out rewards.

### Modified Capabilities
- `worker-jobs`: adds the restock-stand job.
- `farm-map`: placing blueprints now costs money.

## Impact

- `src/sim`: finances, stand, grants modules plus tests (bankruptcy rules especially).
- `src/ui`: ledger, grants panel, game-over screen, top bar cash display.
- Depends on `add-chickens-and-storage`.
