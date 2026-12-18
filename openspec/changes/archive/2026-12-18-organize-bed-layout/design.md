# Design

## Context

- `canPlaceBed` (`src/sim/beds.ts`) is the only placement rule. Both the `placeBed` command and the live
  preview in `game.ts` call it, so one change there covers both.
- Structures live in `map.structures` plus the per-tile `structureId` grid. Today nothing removes a
  structure.
- Jobs point at a bed through `job.target === bed.id`: dig, plant and the three care kinds. Fetch and
  store target the farmhouse. Each handler has `isValid`, so `updateFarmers` would drop a job whose bed is
  gone on its own. It would only do so lazily, though, and only for jobs a farmer looks at.
- Order markers, pending-crop ghosts and job bars are all derived from `state.jobs` every frame. Removing
  the jobs is therefore enough to clear them.
- The bed preview is a Pixi `Graphics` in `MapView.setBedPreview`. The notice is HTML placed with
  `worldToScreen` (`Game.noticeScreenPos`).

## Goals / Non-Goals

**Goals:**
- One shared rule for the walkway, used by the sim and the preview.
- Removal is a single sim command that leaves no stale jobs, reservations or markers behind.

**Non-Goals:**
- Fixing old touching beds. Saves are not migrated or checked for spacing.
- Making removal a farmer job, or animating it.

## Decisions

### Walkway check: scan the ring around the rectangle
`canPlaceBed` additionally walks the tiles of the rectangle grown by one on each side. It fails if any
in-bounds tile there belongs to a structure of kind `bed`. Other kinds (fence, gate, farmhouse, stand) are
ignored, so beds may still sit against the fence.
*Alternative*: give each bed a reserved 1-tile margin in `structureId`. Rejected: it would block walking
and inspection on those tiles, and the margin would need its own save data.

### Keep-out tiles are derived, not stored
A pure helper `bedKeepOutTiles(map)` returns the tiles that are next to a bed (8 neighbours), hold no
structure and are grass. `Game` computes it again only when `state.revision` changes or the tool changes,
not every frame. It hands the result to a new `MapView.setKeepOut(tiles | null)`, which draws one faint
`Graphics` layer under the preview.

### Size readout as HTML, next to the preview
The `W×H` label is HTML, placed like the notice. `Game.bedPreviewLabel()` returns the text and its
screen position (just above the preview's top-right corner). A small component renders it. HTML stays
sharp at every zoom and matches the rest of the UI. A Pixi `Text` would need a font load and get blurry
when scaled. The label is shown only during a drag, not for the 1×1 hover preview.

### Removal is a sim command
New command `{ type: 'removeBed'; bedId }`. `removeBed(state, bedId)` in `beds.ts`:
1. Ignores the command if the id is not a bed.
2. Calls `removeJob` for every job whose `target === bedId` and whose type is dig, plant, water, harvest
   or clear. `removeJob` already frees an assigned farmer and bumps `revision`.
3. Calls a new `removeStructure(map, id)` in `map.ts`. It resets the footprint's `structureId` to
   `NO_STRUCTURE` and deletes the entry. Terrain is still grass, because beds only go on grass.
4. Emits `structuresChanged` so `MapView` redraws, as `placeBed` does.

Seed reservations are derived from plant jobs, so they disappear with those jobs. Seeds stay in the
pack. Plants in the bed's `crops` go with the structure.
*Alternative*: delete the structure and let `isValid` drop the jobs lazily. Rejected: markers and ghosts
would linger for queued jobs until a farmer looked at them.

### Confirm step lives in `Game`, not component state
`Game` keeps `removeConfirm: number | null` (a bed id). `select()`, `setTool()` and `loadState()` clear
it, so a confirmation is dropped when the selection changes. `TilePanel` shows "Remove" or "Confirm
remove (N plants)". N counts the non-null `crops`, dead plants included, because they are lost too. With
no plants the text says the dug soil will be lost. An untilled bed sends the command on the first press.
Keeping this in `Game` makes it testable in `game.test.ts` without a DOM, and it follows how `Game`
already holds the selection and the active slot.

## Risks / Trade-offs

- [The farmer stands on a removed bed tile] → Beds are walkable and so is grass, so the farmer's position
  stays valid. Only the job is dropped.
- [The walkway rule annoys players who want dense fields] → The rule is one check in `canPlaceBed`. If
  playtesting says so, it can become a tuning flag (`BED_GAP` in `tuning.ts`, 0 or 1). The design starts
  with `BED_GAP = 1` as a tuning constant for that reason.
- [Instant removal of a dug bed with many plants by accident] → Covered by the confirm step. There is no
  undo.
- [Starting layout beds] → They are 2 rows apart already (y 7–8 and 11–13), so they meet the rule.
