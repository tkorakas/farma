# Design

## Context

Species live in `src/plants/<id>/` (`species.ts`, `art.ts`) and are registered in `src/plants/index.ts` as `PLANTS`. UI panels are Preact components in `src/ui`; open/closed state for the jobs panel is a UI-only flag on `Game` (`jobsOpen`, `toggleJobs`) driven by `keyToUiAction` and a toolbar button. See proposal.md for motivation.

## Goals / Non-Goals

**Goals:**
- Content lives with the species, so adding a plant means adding one folder and one line, as today.
- The book can never list a plant that is not in the game, and cannot miss one.
- Game numbers shown in the book come from the species definition.

**Non-Goals:**
- Fetching content at runtime or from the network.
- Per-save state (no read/unread, no unlocking).
- Rich formatting: entries are plain text sections.

## Decisions

**Static entries in `src/plants/<id>/knowledge.ts`, not scraped at runtime.** Sites like Gardenia have no stable API, may forbid scraping, and would make the game depend on the network. Entries are written once, by hand or with help, in our own words, and reviewed. Alternative: a JSON file per plant under `assets/` — rejected, since a TypeScript object gets type checking and keeps the entry next to the species.

**Own words, with sources listed.** Facts are not copyrightable but wording is. Each entry stores `sources: { name, url }[]` and the book shows them. The docs note says: paraphrase, cross-check at least one source, prefer extension services and botanical references, do not paste text.

**Entry shape.** `{ botanicalName, family, description, growing: { sun, soil, water }, pestsAndDiseases: { name, note }[], harvestAndStorage, companions: { good: string[], avoid: string[] }, sources }`. All fields required, so a half-written entry fails type checking.

**Registry mirrors `PLANTS`.** `src/plants/knowledge.ts` exports `KNOWLEDGE: Record<SpeciesId, KnowledgeEntry>`. Typing it by `SpeciesId` makes a missing entry a compile error; a test additionally checks non-empty fields and at least one source.

**Search is a pure function.** `searchPlants(query)` normalises with `toLowerCase` and `normalize('NFD')` with combining marks removed, and matches name, botanical name and family. Pure, so unit tested without the UI.

**In-game numbers computed from the species.** A pure `gameFacts(species)` returns days to ripe (`ripeAt` converted to days), watering interval and harvest count, so retuning the config changes the book.

**UI.** `KnowledgeBook` component: a search box and list on the left, entry on the right, art drawn from the plant's existing art assets. Open state is `bookOpen` on `Game` with `toggleBook()`, a `toggleBook` UI action on key `B`, and a toolbar button. Key handling must skip events whose target is the search input. Escape closes it like the menu.

## Risks / Trade-offs

- [Inaccurate facts] → Require a source per entry and a review of each entry against it; keep entries short and factual.
- [Copied wording] → Docs rule to paraphrase; sources shown so players can read more.
- [Key shortcuts firing while typing] → Ignore shortcuts when the event target is an input; covered by a test of the key handler.
- [Two new vegetables will need entries later] → The type and test make that a compile or test failure, which is the intent.
