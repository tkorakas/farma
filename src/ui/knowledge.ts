import { PLANTS, SPECIES_IDS, type SpeciesId } from '../plants';
import { KNOWLEDGE } from '../plants/knowledge';
import { ripeAt, type PlantSpecies, type SpeciesArt } from '../sim/lifecycle';
import { DAY_MINUTES } from '../sim/tuning';

/** Lower case with accents removed, so "Tomaté" matches "tomate". */
function normalize(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

/** Every species in the game, ordered by name. */
export function allPlants(): SpeciesId[] {
  return [...SPECIES_IDS].sort((a, b) => PLANTS[a].name.localeCompare(PLANTS[b].name));
}

/** Species whose name, botanical name or family contains the text, ignoring case and accents. */
export function searchPlants(query: string): SpeciesId[] {
  const q = normalize(query.trim());
  if (!q) return allPlants();
  return allPlants().filter((id) => {
    const k = KNOWLEDGE[id];
    return [PLANTS[id].name, k.botanicalName, k.family].some((field) => normalize(field).includes(q));
  });
}

export interface GameFacts {
  daysToRipe: number;
  waterEveryDays: number;
  harvests: number;
}

const days = (minutes: number) => Math.round((minutes / DAY_MINUTES) * 10) / 10;

/** How a species behaves in the game, read from its definition so the book never disagrees with it. */
export function gameFacts(species: Pick<PlantSpecies, 'stages' | 'waterEvery' | 'harvest'>): GameFacts {
  return { daysToRipe: days(ripeAt(species)), waterEveryDays: days(species.waterEvery), harvests: species.harvest.harvests };
}

export interface ArtCrop {
  url: string;
  x: number;
  y: number;
  w: number;
  h: number;
  sheetW: number;
  sheetH: number;
}

/** Where the ripe look of a species sits on its sheet, so the book can show it with CSS. Null if the sheet has no such frame. */
export function ripeArt(art: SpeciesArt): ArtCrop | null {
  const json = art.json as { frames?: { frame: { x: number; y: number; w: number; h: number } }[]; meta?: { size?: { w: number; h: number } } };
  const f = json.frames?.[art.stageFrames.ripe ?? -1]?.frame;
  const size = json.meta?.size;
  return f && size ? { url: art.url, ...f, sheetW: size.w, sheetH: size.h } : null;
}
