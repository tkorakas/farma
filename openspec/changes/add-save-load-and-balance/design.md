# Design

## Context

`src/sim/tuning.ts` already holds some constants (work hours, dig and plant minutes, stack limits, slot counts). `step`, `applyCommands` and `createGame` are pure functions over `GameState`, and `SimLoop` is only a real-time wrapper, so a headless run can call `step` directly. `step` reads `import.meta.env.DEV` for debug commands, so the runner must run under a tool that provides `import.meta.env` (Vite-based, as vitest does). See proposal.md for motivation.

## Goals / Non-Goals

**Goals:**
- Tuning is "edit the config, rerun `pnpm sim`, read the cash curve".
- The targets are enforced by a test, so later changes cannot silently break the pacing.

**Non-Goals:**
- Per-run overrides, parameter sweeps or an optimizer.
- A perfect player; "reasonable" means a simple fixed script.
- A balance editor in the game UI.

## Decisions

**Config shape.** Keep one module, `src/sim/tuning.ts`, and group it as the economy changes land (`farmer`, `crops`, `stand`, `loan`, `truck`, `contracts`) as plain exported constants. Alternative considered: a config object stored in `GameState`; rejected because it would end up in saves (see `add-game-persistence`) and let old saves carry old numbers. Numbers are fixed per build.

**Runner.** `src/sim/runner.ts` exposes `runStrategy(strategy, { seed, days })`, which creates a game, then each step asks the strategy for commands, enqueues them, calls `applyCommands` and `step`, and records cash at each `newDay`. A strategy is `(state) => Command[]`, so it plays through the same command queue as a person and cannot cheat. `scripts/sim.ts` is the CLI wrapper printing a table.

**Execution.** `pnpm sim` runs the script with `vite-node`, which provides `import.meta.env`. Alternative considered: plain `tsx`; rejected because `import.meta.env.DEV` would be undefined and throw.

**Targets as a test.** `runner.test.ts` runs the three strategies for the needed days and asserts the day ranges. Ranges are wide on purpose (they are the spec's), so small tuning edits do not break the test.

**Strategies.** Small, readable scripts. Reasonable player: make a few beds, order dig and plant on a cycle, restock the stand when low, buy the truck when cash allows, accept and deliver the first contract. They use the same helpers the UI uses (`orderPlant`, etc.) where possible.

## Risks / Trade-offs

- The targets cannot be checked until economy, truck and contracts exist -> the tasks that tune and assert targets come last, and the runner is built against the command set that exists then.
- A scripted "reasonable player" can drift from how people play -> keep it simple and treat results as bounds, not predictions.
- Moving numbers into the config touches many files -> do it as one mechanical step with the existing tests as the safety net.
