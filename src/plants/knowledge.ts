import type { SpeciesId } from '.';
import { radishKnowledge } from './radish/knowledge';
import { lettuceKnowledge } from './lettuce/knowledge';
import { peasKnowledge } from './peas/knowledge';
import { carrotKnowledge } from './carrot/knowledge';
import { cucumberKnowledge } from './cucumber/knowledge';
import { beetrootKnowledge } from './beetroot/knowledge';
import { onionKnowledge } from './onion/knowledge';
import { cabbageKnowledge } from './cabbage/knowledge';
import { potatoKnowledge } from './potato/knowledge';
import { pumpkinKnowledge } from './pumpkin/knowledge';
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
export const KNOWLEDGE: Record<SpeciesId, KnowledgeEntry> = {
  wheat: wheatKnowledge,
  tomato: tomatoKnowledge,
  radish: radishKnowledge,
  lettuce: lettuceKnowledge,
  peas: peasKnowledge,
  carrot: carrotKnowledge,
  cucumber: cucumberKnowledge,
  beetroot: beetrootKnowledge,
  onion: onionKnowledge,
  cabbage: cabbageKnowledge,
  potato: potatoKnowledge,
  pumpkin: pumpkinKnowledge,
};
