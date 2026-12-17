# Design

## Context

See proposal.md for why. Current state that shapes the approach:

- `debugGive` is already a `Command`. `src/main.ts` adds `game.debugGive` to the console in DEV, and
  `applyCommand` in `src/sim/step.ts` runs it only when `import.meta.env.DEV` is set. It doesn't
  validate `qty`.
- `addItems` / `canAdd` (`src/sim/inventory.ts`) are all or nothing. `canAdd` is a pure read, so
  the UI can call it on live state.
- Fetch jobs reserve goods implicitly. `fetchIsValid` checks that the source stack still exists,
  and `updateFarmers` removes invalid jobs every step. Emptying storage therefore needs no extra
  job cleanup.
- UI is Preact. It reads through `useGame(game, selector)`, where a selector should return a
  primitive, and writes through `game.send` or `Game` UI methods. Global keys go through
  `Game.onKeyDown` → `keyToUiAction`, which skips the event while an `<input>` has focus
  (`isTyping`).

## Goals / Non-Goals

**Goals:**
- Adding a debug section in a later change means adding one component file and one line in a list.
- No debug code in production bundles, and no way to cheat in a production sim.
- Cheats stay deterministic: they go through the command queue, so they behave the same whether
  sent from the panel or the console, and they will survive save/load.

**Non-Goals:**
- A generic action/parameter schema that auto-builds the UI. Sections are plain components.
- Runtime enabling (URL flag, settings) for shared playtest builds.
- Inspection overlays (paths, reservations, coordinates) and time cheats. Each is a later section.
- Remembering panel open state or collapsed sections across reloads.

## Decisions

### Debug cheats are `debug*` commands, gated in the sim
New cheats are new `Command` variants named `debug<Thing>` (this change adds `debugClearStorage`).
In `applyCommand`, each one is handled only inside `if (import.meta.env.DEV)`, the same as
`debugGive`. Vite replaces the flag with `false` in production, so the branch is dead code there.
*Alternative:* let the UI mutate `game.state` directly. Rejected: that breaks the
"UI never mutates state" rule and the determinism the sim tests rely on.

### `debugGive` validation
`applyCommand` ignores `debugGive` unless `Number.isInteger(qty) && qty > 0 && item in ITEMS`. The
console can send anything, and a negative `qty` could otherwise corrupt a stack.

### `debugClearStorage`
Sets every farmhouse slot to `null`. Fetch jobs from those slots become invalid and are dropped by
the existing per-step check in `updateFarmers`. Queued store jobs stay valid, since they depend only
on the pack.

### Panel code is lazy-loaded behind `import.meta.env.DEV`
`App.tsx` renders `<DebugPanel>` from a `lazy(() => import('./debug/DebugPanel'))` only when
`import.meta.env.DEV` is set. Rollup drops the dynamic import from the production graph because
the branch is constant-false, so `src/ui/debug/**` produces no chunk. This is checked with a
build-output grep (see tasks).
*Alternative:* a static import with a DEV check inside the component. Rejected: the component code
would still ship.

### Toggle lives on `Game`, like `jobsOpen`
`Game.debugOpen` plus `toggleDebug()`. `keyToUiAction('Backquote')` returns `'toggleDebug'`, and
`onKeyDown` handles it only in DEV. Keeping the state on `Game` matches the jobs panel, and lets
`isTyping` give us the "ignored while typing" rule for free.

### Section registry is a plain array
```
src/ui/debug/
  DebugPanel.tsx     shell: header with close button, maps sections to <details>-style collapsibles
  sections.ts        export const DEBUG_SECTIONS = [{ id: 'items', title: 'Items', Component: ItemsSection }]
  ItemsSection.tsx
```
Each section gets `{ game }`. Collapsed state is local component state.
*Alternative:* sections register themselves via side-effect imports. Rejected: a hidden ordering
dependency, for no gain at this size.

### Items section computes the fit check during render
The chosen item and quantity are local state. `useGame` subscribes once with the selector from the
first render (`useEffect(..., [game])`), so a selector that closes over `item`/`qty` would go stale.
Instead the component subscribes to a primitive signature of the farmhouse contents, a string such
as `"wheatSeeds:70|null|..."`, and calls `canAdd(...)` during render with the current item, qty and
state. It re-renders when storage changes or when the inputs change, and at no other time.
"+1 stack" uses
`ITEMS[item].stackLimit` as the quantity. The item `<select>` is built from `Object.keys(ITEMS)`,
so new item types appear without changes here.

### Styling
The panel is a `.panel` anchored top-right, below the top bar, and narrow enough not to cover the
tile panel. It needs only a few new CSS rules in `style.css`.

## Risks / Trade-offs

- [Dead-code elimination of the lazy import could regress after a Vite or config change] →
  a task checks the production `dist/` for a debug-only string. Optionally a later CI step.
- [Fit check uses live state, but the command applies next step, so a fetch/store completing in
  between could make a "fits" give fail silently] → acceptable for a dev tool. The give simply does
  nothing, the same as today's console behavior.
- [Backquote sits on different physical keys across layouts] → `e.code === 'Backquote'` is the
  physical key left of 1 on most layouts. The close button is always there as a fallback.
