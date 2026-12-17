# Knowledge book entries

The in-game knowledge book lists every plant species in the game, with real-world facts about it. Each species has an entry in `src/plants/<id>/knowledge.ts`, registered in `src/plants/knowledge.ts`. A species without a complete entry does not compile, and `src/plants/knowledge.test.ts` fails if an entry has an empty field or no source.

## Writing an entry

1. Copy an existing `knowledge.ts` (for example `src/plants/tomato/knowledge.ts`) into the new species folder.
2. Fill in every field of `KnowledgeEntry`: botanical name, family, description, sun, soil and water, pests and diseases, harvest and storage, and companions.
3. Add the entry to `KNOWLEDGE` in `src/plants/knowledge.ts`.
4. Run `pnpm test` and `pnpm typecheck`.

## Rules

- **Own words.** Facts are free to use, wording is not. Paraphrase; never paste text from a source.
- **Cross-check.** Check each claim against at least one source, and list every source you used in `sources` (name and `https` URL). The book shows them to the player.
- **Acceptable sources.** Prefer university extension services, botanical and horticultural societies (such as the Royal Horticultural Society), and reference works such as Britannica. Wikipedia is fine as a second source, not the only one. Avoid blogs and seed-seller pages.
- **Keep it short and factual.** A few sentences per field. No game advice here.
- **No game numbers.** Days to ripe, watering interval and harvest count are shown from the species definition; do not write them into the entry.
