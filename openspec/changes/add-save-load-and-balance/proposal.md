# Proposal

## Why

A management game that lasts a few in-game weeks has to survive a closed browser tab. And the
MVP only answers "is the loop fun?" once the numbers are tuned so that the truck feels earned
and bankruptcy is a real but fair threat. Milestone 7 in `docs/DESIGN.md`.

## What Changes

- Save the whole game state to browser storage: autosave at the start of each in-game day, plus a manual save.
- Main menu: New Game, Continue, Load.
- Saves carry a format version, and a save from a version the game can't read is rejected with a clear message instead of crashing.
- Move every tunable number (prices, growth times, loan terms, costs) into one balance config.
- A headless simulation runner that plays scripted strategies (do nothing, stand only, optimal-ish) for N days and reports cash over time, for tuning.
- Balance targets: doing nothing → bankrupt around day 14–21; a reasonable player can buy the truck around day 20–30; first contract around day 30–40.

## Capabilities

### New Capabilities
- `persistence`: saving, autosaving, loading, save versioning and the main menu.

### Modified Capabilities
- `finances`: final loan terms and costs come from the balance config (requirement-level numbers may change).

## Impact

- `src/sim`: serialization, balance config, headless runner script (`npm run sim`).
- `src/ui`: main menu, save/load.
- Depends on `add-truck-and-city-contracts`.
