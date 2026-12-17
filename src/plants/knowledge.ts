import type { SpeciesId } from '.';
import { tomatoKnowledge } from './tomato/knowledge';
import { wheatKnowledge } from './wheat/knowledge';

export interface KnowledgeSource {
  name: string;
  url: string;
}

/** Real-world facts about a plant, written in our own words from the listed sources. */
export interface KnowledgeEntry {
  botanicalName: string;
  family: string;
  description: string;
  growing: { sun: string; soil: string; water: string };
  pestsAndDiseases: { name: string; note: string }[];
  harvestAndStorage: string;
  companions: { good: string[]; avoid: string[] };
  sources: KnowledgeSource[];
}

/** One entry per species. Typed by `SpeciesId`, so a species without an entry does not compile. */
export const KNOWLEDGE: Record<SpeciesId, KnowledgeEntry> = { wheat: wheatKnowledge, tomato: tomatoKnowledge };
