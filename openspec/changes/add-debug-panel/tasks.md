# Tasks

## 1. Sim: debug commands

- [x] 1.1 Validate `debugGive` in `applyCommand`: ignore it unless `qty` is a positive integer and `item` is in `ITEMS`. Verify with a `sim.test.ts` case where -5, 0 and 2.5 leave storage unchanged
- [x] 1.2 Add `{ type: 'debugClearStorage' }` to `Command` and handle it in `applyCommand` (DEV only) by setting every farmhouse slot to `null`. Verify with a test where storage holding several stacks is empty after one step, also while paused
- [x] 1.3 Test that a queued fetch from a farmhouse slot is removed from `state.jobs` after `debugClearStorage`, and that the pack is unchanged. Verify `pnpm test` passes
- [x] 1.4 Test that debug commands are ignored in production by stubbing `import.meta.env.DEV` to false (`vi.stubEnv('DEV', false)`) and checking that `debugGive` and `debugClearStorage` leave state unchanged. Verify `pnpm test` passes

## 2. Toggle and panel shell

- [x] 2.1 Add `'toggleDebug'` to `UiAction` and map `Backquote` to it in `keyToUiAction`. Verify with a case in `keys.test.ts`
- [x] 2.2 Add `debugOpen` (initially false) and `toggleDebug()` to `Game`, and handle `toggleDebug` in `onKeyDown` only when `import.meta.env.DEV` is set. Verify with `pnpm typecheck`
- [x] 2.3 Create `src/ui/debug/sections.ts` (the `DEBUG_SECTIONS` array) and `src/ui/debug/DebugPanel.tsx` (header with title and close button, one collapsible per section, collapsed state local). Render nothing when `debugOpen` is false. Verify with `pnpm typecheck`
- [x] 2.4 Lazy-load the panel in `App.tsx` with `lazy(() => import('./debug/DebugPanel'))` inside an `import.meta.env.DEV` branch, and add the panel CSS (top-right, below the top bar) to `style.css`. Verify in `pnpm dev`: backquote opens and closes the panel, the close button works, the clock keeps running

## 3. Items section

- [x] 3.1 Add a pure helper (e.g. `src/ui/debug/give.ts`) that turns `(inventory, item, qtyText)` into `{ qty, valid, fits }`, with unit tests for: empty, 0, negative, fractional, valid and fits, valid but full storage
- [x] 3.2 Build `ItemsSection.tsx`: an item `<select>` from `ITEMS`, a qty number input, Give, "+1 stack" (stack limit of the chosen item) and "Empty farmhouse". Give and "+1 stack" are disabled with a "won't fit" hint when the helper says so. The component subscribes to a string signature of the farmhouse slots (not a selector that closes over item/qty). Register it in `DEBUG_SECTIONS`. Verify with `pnpm typecheck` and `pnpm lint`
- [x] 3.3 Playtest in `pnpm dev`: give 70 wheat seeds (two stacks show in the storage window), "+1 stack" of fertilizer, fill storage until Give disables, empty the farmhouse while a fetch is queued (the job disappears from the Jobs panel), give while paused. Confirm that backquote typed in the qty field does not close the panel
- [x] 3.4 Update the README "Dev hook" section: the debug panel (backquote) and its Items tools, and that `game.debugGive` still works from the console. Verify the README matches the playtest behavior

## 4. Production check

- [x] 4.1 Run `pnpm build` and grep `dist/` for a string that exists only in the debug panel (e.g. "Empty farmhouse"). Verify there are no matches, and that `pnpm test`, `pnpm lint` and `pnpm typecheck` all pass

## Workflow follow-up

- Archive the change and sync `debug-tools` into `openspec/specs/` after review.
- Later milestones add their own debug section and `debug*` commands as requirements under `debug-tools`.
