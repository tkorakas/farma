# Tasks

## 1. Entry model and content

- [x] 1.1 Add the `KnowledgeEntry` type and a `KNOWLEDGE` registry typed by `SpeciesId` in `src/plants/knowledge.ts`; verify `pnpm tsc --noEmit` fails if a species has no entry.
- [x] 1.2 Write `src/plants/wheat/knowledge.ts` and `src/plants/tomato/knowledge.ts`, paraphrased from cited sources; verify each has every field and at least one source.
- [x] 1.3 Add `src/plants/knowledge.test.ts` checking every species in `PLANTS` has a complete entry with a non-empty source list and valid source URLs; verify it passes and fails when an entry is removed.
- [x] 1.4 Add `docs/KNOWLEDGE.md` on how to write an entry and acceptable sources; verify `docs/ASSETS.md` or the README links to it.

## 2. Search and game facts

- [x] 2.1 Implement `searchPlants(query)` (case- and accent-insensitive match on name, botanical name, family) in `src/ui/knowledge.ts`; verify unit tests cover the search scenarios in the spec.
- [x] 2.2 Implement `gameFacts(species)` returning days to ripe, watering interval and harvests; verify a test that changes the tuning value and sees the number change.

## 3. Book window

- [x] 3.1 Add `bookOpen` and `toggleBook()` to `Game`, and a `toggleBook` UI action on `KeyB` in `keys.ts`; verify `keys.test.ts` and `game.test.ts` cover it and that the clock keeps running while open.
- [x] 3.2 Make the key handler ignore shortcuts while an input has focus, and let Escape close the book; verify with a test of the handler.
- [x] 3.3 Build `KnowledgeBook.tsx` (search box, list, entry view with art, game facts and sources), mount it in `App.tsx` and style it in `style.css`; verify in the running game that it opens, searches, switches entries and closes.
- [x] 3.4 Add the toolbar button with title and key hint; verify clicking it toggles the book.

## 4. Integration

- [x] 4.1 Run `pnpm lint`, `pnpm test` and a production build; verify all pass, then play briefly and confirm the book lists exactly Tomato and Wheat.

## Workflow follow-up

- Archive the change once reviewed; `add-basic-vegetables` follows and adds an entry per new vegetable.
