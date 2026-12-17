# Proposal

## Why

Playtesting needs shortcuts. Right now the only one is `game.debugGive(item, qty)`, typed into the
browser console. It is easy to forget, it says nothing when the items don't fit, and it doesn't
scale as each milestone (chickens, money, trucks) adds its own testing needs. An in-game debug panel
gives the shortcuts one discoverable home that grows with the game.

## What Changes

- A debug panel, available only in dev builds, toggled with the backquote key (`` ` ``). It holds
  collapsible sections. Later changes add a section for their own feature.
- An **Items** section: pick an item type and a quantity and give it to the farmhouse, with a
  "+1 stack" shortcut. Give is disabled, with a hint, when the amount would not fit.
- An **Empty farmhouse** action, so a test can start over from clean storage.
- Debug actions that change the game keep going through the command queue (like `debugGive` does
  today), and the sim ignores them outside dev builds. `debugGive` now also ignores quantities
  that are not positive whole numbers.
- None of the debug code ships in production builds.
- The console hook `game.debugGive` stays as it is.

## Capabilities

### New Capabilities
- `debug-tools`: dev-only playtesting tools: the debug panel, its toggle, and the cheat commands it
  sends (giving items, emptying storage). Later milestones add their debug requirements here.

### Modified Capabilities
(none: `debugGive` exists only in code today and no spec mentions it.)

## Impact

- `src/sim/commands.ts`, `src/sim/step.ts`: add the `debugClearStorage` command and validate `debugGive`.
- `src/ui/keys.ts`: add a `toggleDebug` UI action on backquote.
- `src/game.ts`: add `debugOpen` UI state and its toggle.
- New `src/ui/debug/` (panel shell, sections list, Items section), lazy-loaded from
  `src/main.ts` / `App.tsx` behind `import.meta.env.DEV`.
- `README.md`: describe the debug panel in the "Dev hook" section.
- No new dependencies.
