# Tasks

## 1. Balance config

- [x] 1.1 Inventory the numbers written inside sim rules (grep for literals in `src/sim`) and move them into grouped constants in `src/sim/tuning.ts`; verify `pnpm test`, `pnpm typecheck` and `pnpm lint` pass unchanged
- [x] 1.2 Add a test that a changed config value changes behavior (for example the dig minutes per tile) without editing any other file, and note in `docs/DESIGN.md` that all tuning lives in `tuning.ts`; verify the test passes

## 2. Headless runner

- [ ] 2.1 Add `src/sim/runner.ts` with `runStrategy(strategy, { seed, days })` that drives `applyCommands` and `step` directly and records cash at each new day and the bankruptcy day; verify with a test using a trivial strategy
- [ ] 2.2 Test that the same seed and days give an identical report; verify it passes
- [ ] 2.3 Add `scripts/sim.ts`, the `sim` script in `package.json` and the `vite-node` dev dependency; verify `pnpm sim` prints a cash-per-day table for a strategy

## 3. Strategies

- [ ] 3.1 Add the do-nothing and stand-only strategies; verify tests that do-nothing issues no commands beyond unpausing and speed
- [ ] 3.2 Add the reasonable-player strategy (beds, dig, plant, restock the stand, buy the truck, take the first contract); verify it completes a 40-day run in a test without invalid commands

## 4. Balance targets

- [ ] 4.1 Tune the loan terms, costs, prices, truck price and payouts in `tuning.ts` using `pnpm sim` until the targets hold; verify the printed results for all three strategies
- [ ] 4.2 Add `runner.test.ts` asserting do-nothing goes bankrupt on day 14-21, the reasonable player can afford the truck on day 20-30, and completes its first contract on day 30-40; verify `pnpm test` passes
- [ ] 4.3 Record the final numbers and the targets in `docs/DESIGN.md`; verify the doc matches `tuning.ts`
