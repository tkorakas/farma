# Design

## Context

Care orders are jobs in `state.jobs` (types `water`, `harvest`, `clear`), each with `target` (bed id), `details.tile` and a `status` of `queued` or `inProgress`. `careJobFor` already finds the job for a tile. Rendering is a set of per-frame Pixi views layered in `game.ts` (`PendingCropsView`, `JobBarsView`, `PlantAlertsView`). The need hint sits top-right of a tile; the progress bar sits along the top edge. See proposal.md for motivation and specs/order-markers/spec.md for requirements.

## Goals / Non-Goals

**Goals:**
- Derive markers purely from existing job state, so nothing new is stored or saved.
- Reuse the sheet loading and fallback pattern the plants already use.

**Non-Goals:**
- No change to simulation, jobs, saves or the jobs panel.
- No marker for plant, dig, fetch or store jobs.

## Decisions

**A new `OrderMarkersView`, not an extension of an existing view.** It iterates tile jobs, filters to care types, and draws one sprite per job. Alternative: add to `PlantAlertsView`; rejected because needs and orders are different concepts with different data sources and the spec requires them to stay distinct.

**Placement bottom-left of the tile, on a small dark badge baked into the icon.** The need hint is top-right and the progress bar is top edge, so bottom-left collides with neither. Alternative: tile centre, rejected because it covers the plant.

**Pure mapping module for what to show.** A function turns the job list into `{ bedId, tile, kind, active }` entries (type to icon frame, status to dimmed or full). The view only draws them. This keeps the logic testable without Pixi, like `plantAlerts.ts`.

**One sheet, `order-markers`, with three 12x12 frames** named water, harvest, clear, in a horizontal strip per the sheet export contract. Dim versus active is done with sprite alpha, not extra frames.

**Sprites, with a primitive fallback.** If the sheet fails, the view draws a small plain badge so the feature still works, matching how the farmer and plants degrade.

**Pool sprites rather than recreate every frame.** The view keeps a list of sprites and reuses them as the job count changes. Orders are few, but this avoids per-frame allocation.

## Risks / Trade-offs

- [Marker clutter when many tiles are ordered, as with a mass brush stroke] → Icons are 12px on 32px tiles, so adjacent markers do not overlap.
- [Bottom-left may overlap plant art] → Check against the wheat and tomato sheets in the apply phase and shift the offset if needed.
- [Icons unreadable at small size] → Review the sheet zoomed in and in-game before accepting.
