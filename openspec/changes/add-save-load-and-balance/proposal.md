# Proposal

## Why

The MVP only answers "is the loop fun?" once the numbers are tuned so that the truck feels earned and
bankruptcy is a real but fair threat. Today the tunable numbers are spread over modules and there is no
way to play a game faster than real time to see where the cash ends up. Milestone 7 in `docs/DESIGN.md`.

Saving and loading was split out into `add-game-persistence`; this change is the balance half.

## What Changes

- One balance config holds every tunable number (work durations, growth times, prices, costs, loan terms, truck price, contract payouts); sim rules read from it instead of embedding numbers. It builds on the existing `src/sim/tuning.ts`.
- A headless simulation runner (`pnpm sim`) plays scripted strategies for N in-game days with no rendering and prints cash over time, for tuning.
- Three scripted strategies: do nothing, stand only, and a reasonable player (builds beds, plants, restocks the stand, buys the truck, takes contracts).
- Balance targets, checked by a test that runs the strategies: doing nothing goes bankrupt around day 14-21; a reasonable player can buy the truck around day 20-30; the first contract completes around day 30-40.
- Final loan terms and costs are set in the config to meet those targets.

Not in this change: saving/loading (see `add-game-persistence`), automatic parameter search or sweeps, in-game difficulty settings.

## Capabilities

### New Capabilities
- `game-balance`: the single balance config, the headless runner with its scripted strategies, and the balance targets the game is tuned to.

### Modified Capabilities

None. Loan terms and costs belong to `finances`, which is introduced by `add-economy-and-bankruptcy`; here they only move into the config and take their final values, so no requirement of that capability changes.

## Impact

- `src/sim`: balance config (grows from `tuning.ts`), strategy and runner modules, tests.
- `package.json`: `sim` script and a runner dev dependency.
- Depends on `add-truck-and-city-contracts`, which in turn needs the economy, world map and chickens changes. The runner and targets need cash, bankruptcy, the truck and contracts to exist.
