# Design

## Context

See proposal.md for why, and specs/art-assets/spec.md for the requirements. Current state that shapes the approach:

- Rendering is Pixi v8. `Game.mount` creates the `Application`, then builds the views. `FarmerView` draws a `Graphics` circle and is positioned from sim state each frame.
- The sim runs on fixed ticks. Rendering interpolates between ticks with `alpha`. Animation is cosmetic and must not enter `GameState`.
- Vite's root is the project root, so files in `assets/` can be imported. `tsconfig` has `"types": ["vite/client"]` but no `resolveJsonModule`, and `include` lists only `src`.
- The farmer export already exists: a 544x32 strip of 17 frames. Its `meta.frameTags` lists `idle`, `walk`, `dig` and `plant` with `from`/`to` frame indexes (0-based) and a direction (`forward`, `pingpong`). Each frame has `duration` in ms.
- Vitest runs in the `node` environment, so anything that touches Pixi or the DOM cannot be unit tested. Pure code can.

## Goals / Non-Goals

**Goals:**
- Keep parsing, validation and playback timing as pure functions with unit tests.
- Make asset failure impossible to turn into a startup failure.
- Make adding the next sprite (a chicken, say) a data change plus one entry in the required-tags table.

**Non-Goals:**
- Texture atlases packing several sprites, or any runtime image processing.
- Hot reloading of art. A page reload is enough.
- Per-direction or flipped sheets. That is the follow-up change.

## Decisions

**1. Three small modules in `src/render/`, split at the Pixi boundary.**
- `sheet.ts` (pure): `parseSheet(json, required)` returns either a validated description (frame rectangles, durations, tags) or a list of problems. It also owns the required-tags table, keyed by role (`farmer`).
- `clip.ts` (pure): `frameAt(clip, elapsedMs)` gives the frame index to show, for forward, reverse and ping-pong. Ping-pong does not repeat the end frames, so a 2-frame idle goes 1, 2, 1, 2.
- `assets.ts` (Pixi): `loadAssets()` loads the PNG, slices textures from the rectangles and builds clips.

Alternative: one file. Rejected because the only part that needs Pixi would drag the testable parts out of reach of vitest.

**2. Import the files through Vite instead of fetching by URL.**
The PNG is imported with `?url`, and the JSON as a module. A rename or deletion then fails the build instead of showing up as a 404 at runtime, and the files get hashed and bundled with no `public/` folder. The JSON import needs `resolveJsonModule` in `tsconfig` and `assets/**/*.json` types, which is a one-line config change.

Alternative: put sheets in `public/` and `fetch` them. Rejected: errors only show at runtime, and the spec's "missing file" case would be the normal failure mode instead of a rare one.

The runtime fallback in the spec still matters: the PNG can fail to decode, and a metadata file can be edited into an invalid state (the build checks it exists, not that it is valid).

**3. `loadAssets()` never throws.**
It returns an `Assets` object whose `farmer` is a `CharacterClips` or `undefined`. All errors are caught inside, logged once with `console.error` naming the sheet and the problem, and turned into `undefined`. `Game.mount` awaits it before creating views and passes the result down. Views treat `undefined` as "use the primitive drawing".

Alternative: views load their own assets lazily. Rejected: the first frame would flash the fallback, and "load once" would become each view's concern.

**4. Nearest-neighbour is set on the texture source, not the renderer.**
Each loaded texture source gets `scaleMode = 'nearest'`. The Application's `antialias` stays on because the map is still `Graphics`. Rounding sprite positions to whole screen pixels is left to the follow-up change, since it depends on how the farmer is scaled against the tile.

**5. Animation time is real time, kept by the view.**
A clip is immutable data (textures, durations, direction). A view keeps its own elapsed time and calls `frameAt`. Nothing in `GameState` changes, saves are untouched, and a paused or fast-forwarded sim does not need special cases here. Whether walking should pause with the sim is a follow-up question.

**6. Required tags live in one table.**
`{ farmer: ['idle', 'walk', 'dig', 'plant'] }`. A sheet is checked against the entry for its role when loaded. Adding a role is one line.

**7. Authoring workflow goes in `docs/ASSETS.md`.**
It records the folder layout, the export command settings (horizontal strip, tags listed, JSON array) and the MCP save-location rule. It is documentation rather than code, so it does not rot with the loader.

## Risks / Trade-offs

- [Tag indexes drift if frames are inserted without re-exporting] → `parseSheet` checks that every tag's `from`/`to` lies inside the frame list and that `from <= to`, and rejects the sheet otherwise.
- [A sheet's frames are not all the same size] → the parser requires equal sizes and rejects otherwise, matching the spec's equal-size rule.
- [Importing JSON as a module makes it part of the bundle] → about 5 KB per sheet, acceptable. If sheets grow, switch to `?url` plus `fetch` (decision 2 would be reopened).
- [Texture slicing creates many `Texture` objects] → 17 for the farmer. Negligible; sheets are loaded once.
- [Fallback code paths are rarely exercised] → the pure parser has tests for every failure case, and one manual check (rename the PNG, start the game) is a task.

## Migration Plan

Nothing to migrate: no saved data changes. Rollback is reverting the commit; the farmer returns to the circle. No files move, since `assets/sprites/` already holds the farmer sheet.

## Open Questions

- Should the farmer sprite be scaled up to fill more of the 32 px tile (it is about 22 px tall)? Decided in the follow-up change, with the first in-game look.
