# Proposal

## Why

Beds can be packed edge to edge in any size, and once placed they can never be removed. Players end up
with a patchwork of odd beds whose rims run together. You can't tell where one bed ends, yet Dig and
inspection work per bed. A mistake also stays forever. The game should make a neat layout the easy one
and let the player fix mistakes, without turning bed placement into a grid editor.

## What Changes

- **Walkway gap**: a new bed may not touch another bed on any side or corner. At least one tile of
  ground must separate them. Path, yard, fence and other structures may still sit right next to a bed.
  Beds that already touch in a save or in the starting layout stay as they are. The rule applies only to
  new placements.
- **Keep-out ring while placing**: while the Bed tool is active, the tiles around existing beds where no
  new bed may start are shaded faintly. This shows why a preview is invalid before the player drags into it.
- **Size readout**: while dragging, the preview shows the bed's size (e.g. `4×3`), so rows of equal beds
  are easy to make.
- **Remove bed**: the tile panel of a bed gets a Remove action. It turns the bed back into grass at
  once and cancels every job aimed at it. An untilled bed is removed on the first click. A dug bed asks
  for a second click to confirm, saying how many plants will be lost. The confirmation is shown in the
  panel, not as a browser dialog.

Not in this change: resizing or moving beds, merging beds, alignment guides or snapping, a farmer job for
removal, or a refund (there is no money yet).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `beds`: placement gains the walkway rule, the keep-out ring and the size readout. Beds can now be
  removed from the tile panel.

## Impact

- `src/sim/beds.ts`: `canPlaceBed` checks the ring around the rectangle for other beds. New `removeBed`.
- `src/sim/map.ts`: a `removeStructure` helper that clears the footprint.
- `src/sim/commands.ts`, `src/sim/step.ts`: new `removeBed` command. It cancels jobs that target the bed
  and emits `structuresChanged`.
- `src/render/mapView.ts`: keep-out shading and the size label on the bed preview.
- `src/game.ts`: feeds the keep-out tiles and size to the view while the Bed tool is active.
- `src/ui/TilePanel.tsx`: Remove action with its confirm step for dug beds.
- Saves: no format change. Saves with touching beds still load (`snapshot.ts` does not check spacing).
- Tests: `beds.test.ts`, `sim.test.ts` (command and job cancellation), and a UI test for the confirm step.
