# Tasks

## 1. Sheet parsing and validation

- [x] 1.1 Add `src/render/sheet.ts` with `parseSheet(json, role)` returning a validated description (frame rectangles, durations, tags with direction) or a list of problems, and the required-tags table (`farmer: idle, walk, dig, plant`). Verify with `src/render/sheet.test.ts`: the real `assets/sprites/farmer.json` is accepted; a missing tag, a tag whose `from`/`to` is outside the frames or reversed, frames of unequal size, and malformed JSON are each rejected with a reason naming the problem
- [x] 1.2 Enable JSON imports: set `resolveJsonModule` in `tsconfig.json` and include `assets` so type checking sees the files. Verify `pnpm tsc --noEmit` passes with a test importing `assets/sprites/farmer.json`

## 2. Clip playback

- [x] 2.1 Add `src/render/clip.ts` with the `Clip` shape (frame indexes, durations, direction) and `frameAt(clip, elapsedMs)` for forward, reverse and ping-pong, looping, with ping-pong not repeating the end frames. Verify with `src/render/clip.test.ts`: forward wraps after the total duration; reverse runs backwards; a 2-frame ping-pong goes 1, 2, 1, 2; uneven durations are respected; a 1-frame clip always returns that frame

## 3. Loader

- [x] 3.1 Add `src/render/assets.ts` with `loadAssets()`: import the farmer PNG (`?url`) and JSON, parse them, load the texture, set nearest-neighbour scaling on its source, slice one `Texture` per frame and return `{ farmer?: CharacterClips }` with a clip per tag. Verify by running the game with a temporary `console.log` of the clip names and frame counts (idle 2, walk 6, dig 5, plant 4), then remove the log
- [x] 3.2 Make `loadAssets()` never throw: catch fetch, decode and validation failures, log one `console.error` naming the sheet and the problem, and return `farmer: undefined`. Verify manually by renaming `farmer.png` (the build should fail on the import) and by editing the JSON to drop the `dig` tag (the game starts, one error naming `dig` is logged, the circle is drawn), then restore both
- [x] 3.3 Await `loadAssets()` in `Game.mount` before creating views and hand the result to `FarmerView`, which keeps its circle when the clips are `undefined`. Verify the game starts and plays as before with both a valid and a broken sheet, and that `pnpm test` and lint pass

## 4. Documentation

- [x] 4.1 Write `docs/ASSETS.md`: folder layout, the export settings (horizontal strip, tags listed, JSON array), the tag contract, how to add a sheet for a new role, and the Aseprite MCP save-location rule with the copy-and-re-export step. Verify by following the doc to re-export `farmer` and checking the new `.png` and `.json` match the committed ones
- [x] 4.2 Link `docs/ASSETS.md` from `README.md` and verify the link resolves

## Workflow follow-up

- Archive the change after review and sync the `art-assets` spec into `openspec/specs/`.
- Start the follow-up change that animates the farmer (activity to clip, facing, scale against the tile).
