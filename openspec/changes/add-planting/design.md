# Design

## Context

See proposal.md for why. Current state that shapes the approach:

- `Structure` carries kind-specific data (`bed?: BedState`). A bed is one structure, and its tiles
  are listed row by row by `footprintTiles`.
- `Job` targets a structure id and may carry typed `details`. Behaviour per type lives in
  `JOB_HANDLERS` (`workRequired`, `workSpots`, `isValid`, `complete`). Reservations are not stored.
  They are derived from `state.jobs` (`reservedInSlot`, `pendingPackSlots` in `transfers.ts`).
- Commands are applied at the start of the next step, while paused too. The UI cannot see the
  result of a command it just sent until then.
- `CameraController` gives left-drag to a `DragTool` when one is set (the bed tool uses this).
  Otherwise left-drag pans and a press without movement is a click that selects a tile.
- `Game.activeSlot` is UI state, outside the sim. `JobBarsView` draws bars across a structure's
  top edge.

## Goals / Non-Goals

**Goals:**
- Per-tile crop data that a later growth change can extend without reshaping it.
- Seed reservations derived from the job queue, like fetch and store, so they can't drift.
- Instant feedback during a stroke, even though commands only take effect on the next step.
- A notice component that later refusals (fetch, store, bed placement) can reuse.

**Non-Goals:**
- Any growth, water or harvest state. Each crop holds only its type for now.
- A notice queue or history. One notice at a time is enough.

## Decisions

### Crops stored on the bed, one entry per footprint tile
```ts
type Crop = 'wheat' | 'tomato';
interface PlantedCrop { crop: Crop }           // growth fields come later
// on Structure, beds only:
crops?: (PlantedCrop | null)[];                 // length w*h, index = (y - s.y) * s.w + (x - s.x)
```
`placeBed` fills `crops` with `null`. The index matches `footprintTiles` order. A small
`bedTileIndex(bed, x, y)` helper converts in both directions. Seeds map to crops through a
`seedCrop` field added to `ItemInfo` (wheat seeds plant wheat, tomato seeds plant tomatoes,
everything else has none). That field is also how "this item can paint" is decided.

*Alternative:* a per-map-tile crop layer (`map.crops[tileIndex]`). Rejected: crops only exist
inside beds, and removing a bed would then need to clean up a separate layer.
*Alternative:* each crop as its own structure. Rejected: it collides with the "one structure per
tile" model and gains nothing yet.

### Plant job targets the bed and names the tile in its details
```ts
interface PlantDetails { tile: number; item: ItemType; packSlot: number }
```
`target` stays the bed id, so `jobForTarget`, cancellation and the "structure is gone" checks keep
working. The handler:
- `workSpots` is the single tile.
- `workRequired` is `PLANT_MINUTES` (10, in `tuning.ts`).
- `isValid` checks that the bed is dug, the tile is empty, and the pack slot still holds `item`.
- `complete` removes one seed and sets the crop, both or neither.

`plantJobFor(state, bedId, tile)` finds an existing job for a tile.

### Seed reservations derived from plant jobs
`reservedInPackSlot(state, slot)` counts plant jobs whose `packSlot` is that slot.
Free seeds are the slot's quantity minus that count.
- `orderPlant` needs at least one free seed.
- `orderStore` is refused while the count is above zero.
- `orderPlant` is refused while the slot has a pending store, so the two never race.

Fetch only fills empty pack slots, so it never touches a slot that plant jobs draw from.

### orderPlant command, validated twice
The `orderPlant { bedId, tile, packSlot }` command goes through one pure check,
`plantRefusal(state, bedId, tile, packSlot) → Refusal | null`. It returns the reason
(`notDug`, `digOrdered`, `alreadyPlanted`, `alreadyOrdered`, `noSeeds`) or null. The sim uses it
to refuse silently. The UI uses the same function, plus what the current stroke has already
ordered, to pick tiles and the notice text.

### Stroke bookkeeping in the UI
The seed brush is a `DragTool` that `Game` installs on the `CameraController` whenever the tool is
`select` and the active slot holds seeds. While it is installed, left-drag paints instead of
panning. Middle-drag and the keys still pan, as they do with the bed tool.

A stroke keeps a little state:
- `visited`: a set of tile keys.
- `used`: the free seeds it has claimed.
- `firstRefusal`: the reason and the tile it happened on.

When the cursor moves, every tile on the line from the last tile to the current one (Bresenham)
goes through the check:
- Tiles already visited, and tiles that aren't part of a bed, are ignored.
- A plantable tile, with `used` still below the free seeds, sends `orderPlant` and is added to
  `visited`.
- Anything else records `firstRefusal` if it is still empty.

The stroke counts its own orders because the sim hasn't applied them yet.

When the press does not start on a bed tile, the stroke paints nothing. A release without
movement then falls back to `select(tile)`, so inspecting still works with seeds active. When the
stroke ends with a refusal, the matching notice is raised.

*Alternative:* the sim reports refusals as `SimEvent`s. Rejected for now: the UI needs the answer
during the stroke, and the pure check gives it without waiting a step. The sim still enforces
the same rules.

### Notices are UI state with an optional command
```ts
interface Notice {
  text: string;
  tile: TilePos;
  action?: { label: string; command: Command };
  shownAt: number;      // real ms
}
```
`Game.notice` holds at most one. `showNotice()` replaces any current notice.
A Preact `NoticeView` positions itself each frame from the tile and the camera, the same
world-to-screen maths the map uses:
- It closes itself after `NOTICE_MS` (3000) of real time.
- Hovering pauses the timer, and leaving restarts it.
- Clicking the action sends the command and clears the notice.
- Clicking the text clears it.

Escape clears a notice first, before it leaves a tool or deselects. Real time is used so notices
behave the same while paused.

The texts:
- Not dug: "Dig this bed first", with action Dig → `orderDig`.
- Dig already ordered: "Waiting for this bed to be dug".
- Already planted or already ordered: "Already planted".
- No seeds: "No more wheat seeds" (the item's name).

### Rendering
`MapView` draws crop markers on bed tiles when structures change:
- A small filled circle in the crop's colour (wheat gold, tomato red, in `colors.ts`).
- A faint outlined circle for tiles with a queued plant job.

The pending markers change with the job queue, not with structures, so they go into a
lightweight per-frame layer next to `JobBarsView`. `JobBarsView` draws a tile-sized bar when the
job has a `tile` detail.

## Risks / Trade-offs

- [A 6×6 bed puts 36 rows in the jobs panel] → Acceptable for now. Grouping is listed as a non-goal
  and can come later without changing the specs.
- [The UI check and the sim check could disagree] → Both call the same `plantRefusal`, and the sim
  stays the authority. The worst case is a tile that shows no job after a stroke, never a wrong
  state.
- [Left-drag stops panning while seeds are active] → This matches the bed tool, and middle-drag
  and the keys still pan. Clicking the active slot again turns the brush off.
- [Seeds left in a slot are pinned while plant jobs reserve them] → Store is refused with no notice
  yet. The quick bar's free count makes the reason visible.
