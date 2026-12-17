# Proposal

## Why

The game should teach as well as entertain: players should come away knowing how real crops grow,
what they need and what goes wrong. Today the only plant information is the tile panel's one-line
status. A knowledge book gives the player a place to look things up while they play.

## What Changes

- A **knowledge book**: a window opened from the toolbar (and a key) that lists every plant species that exists in the game and lets the player search it by name.
- Each plant has an **entry** with real-world horticultural facts: botanical name and family, a short description, how it grows, sun, soil and water needs, common pests and diseases, harvest and storage tips, and a companion-planting note.
- Each entry also shows the **in-game numbers** for that species (days to ripe, watering interval, number of harvests), read from the species definition so the book never disagrees with the game.
- The book covers **only plants available in the game**, not plants in general. Adding a species adds its entry; a species without an entry fails a test.
- Entry text is **authored in the repo**, written in our own words from reputable horticultural sources (for example Gardenia and university extension services), each entry listing its sources. There is no runtime scraping and no network access.
- Entries for the two existing species (wheat, tomato) are written in this change.

Not in this change: adding new vegetables (a separate change, `add-basic-vegetables`, which will bring its own entries); unlocking or "discovering" entries by playing; images beyond the species' existing game art; localisation.

## Capabilities

### New Capabilities
- `knowledge-book`: the book window, the search over game plants, the entry content, and the rule that every game species has an entry with sources.

### Modified Capabilities

None. Species definitions gain a knowledge entry beside them, but no requirement of `plant-lifecycle` changes.

## Impact

- `src/plants`: a knowledge entry per species, next to its definition and art.
- `src/ui`: the book window, a toolbar button, a key shortcut, and a UI-only open/closed flag in `src/game.ts` like the jobs panel.
- A test that every species in `PLANTS` has a complete entry with at least one source.
- `docs`: a short note on how to write an entry and which sources are acceptable.
- Pause behaviour is unchanged: the book is a window, it neither pauses nor saves anything.
