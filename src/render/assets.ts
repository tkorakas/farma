import { Rectangle, Texture } from 'pixi.js';
import farmerJson from '../../assets/sprites/farmer.json';
import farmerUrl from '../../assets/sprites/farmer.png?url';
import markersJson from '../../assets/sprites/order-markers.json';
import markersUrl from '../../assets/sprites/order-markers.png?url';
import bedsJson from '../../assets/sprites/beds.json';
import bedsUrl from '../../assets/sprites/beds.png?url';
import farmhouseJson from '../../assets/sprites/farmhouse.json';
import farmhouseUrl from '../../assets/sprites/farmhouse.png?url';
import fenceJson from '../../assets/sprites/fence.json';
import fenceUrl from '../../assets/sprites/fence.png?url';
import groundJson from '../../assets/sprites/ground.json';
import groundUrl from '../../assets/sprites/ground.png?url';
import standJson from '../../assets/sprites/stand.json';
import standUrl from '../../assets/sprites/stand.png?url';
import type { Clip } from './clip';
import { PLANT_ART } from '../plants/art';
import { SPECIES_IDS, type SpeciesId } from '../plants';
import type { SpeciesArt } from '../sim/lifecycle';
import { parseSheet, type Sheet } from './sheet';

/** A named clip plus the textures its frame indexes refer to. */
export interface TextureClip extends Clip {
  textures: Texture[];
}

export type CharacterClips = Record<string, TextureClip>;

export interface Assets {
  /** Undefined when the sheet failed to load or is invalid; views then keep their primitive drawing. */
  farmer?: CharacterClips;
  /** One texture per sheet frame, per species. A species whose sheet failed is missing. */
  plants: Partial<Record<SpeciesId, Texture[]>>;
  /** Order marker frames (water, harvest, clear). Undefined when the sheet failed; the view draws plain badges. */
  orderMarkers?: Texture[];
  /** Farmstead and ground sheets (frame indexes in `tileArt.ts`). A sheet that failed is missing; its view draws flat colours. */
  tiles: TileSheets;
}

export const TILE_SHEETS = ['ground', 'beds', 'fence', 'farmhouse', 'stand'] as const;
export type TileSheet = (typeof TILE_SHEETS)[number];
export type TileSheets = Partial<Record<TileSheet, Texture[]>>;

export const TILE_SOURCES: Record<TileSheet, { url: string; json: unknown }> = {
  ground: { url: groundUrl, json: groundJson },
  beds: { url: bedsUrl, json: bedsJson },
  fence: { url: fenceUrl, json: fenceJson },
  farmhouse: { url: farmhouseUrl, json: farmhouseJson },
  stand: { url: standUrl, json: standJson },
};

/** Loads one sheet into its frame textures. Undefined (and one console.error) if it cannot be loaded. */
export type SheetLoader = (role: string, url: string, json: unknown) => Promise<Texture[] | undefined>;

async function loadFrames(role: string, url: string, json: unknown): Promise<{ sheet: Sheet; textures: Texture[] } | undefined> {
  try {
    const parsed = parseSheet(json, role);
    if (!parsed.ok) throw new Error(parsed.problems.join('; '));
    const { sheet } = parsed;

    const image = new Image();
    image.src = url;
    await image.decode();
    const texture = Texture.from(image);
    texture.source.scaleMode = 'nearest';

    const textures = sheet.frames.map(
      (f) => new Texture({ source: texture.source, frame: new Rectangle(f.x, f.y, f.w, f.h) }),
    );
    return { sheet, textures };
  } catch (e) {
    console.error(`Asset "${role}" failed to load: ${e instanceof Error ? e.message : String(e)}`);
    return undefined;
  }
}

async function loadCharacter(role: string, url: string, json: unknown): Promise<CharacterClips | undefined> {
  const loaded = await loadFrames(role, url, json);
  if (!loaded) return undefined;
  const { sheet, textures } = loaded;
  const clips: CharacterClips = {};
  for (const tag of sheet.tags) {
    const indexes = Array.from({ length: tag.to - tag.from + 1 }, (_, i) => tag.from + i);
    clips[tag.name] = {
      frames: indexes,
      durations: indexes.map((i) => sheet.frames[i]!.duration),
      direction: tag.direction,
      textures,
    };
  }
  return clips;
}

/** The default SheetLoader: the sheet's frame textures, or undefined after one console.error. */
export const loadSheetFrames: SheetLoader = async (role, url, json) => (await loadFrames(role, url, json))?.textures;

/** Loads each species' sheet once. A failing sheet leaves only that species undefined. */
export async function loadPlants(
  art: Record<SpeciesId, SpeciesArt> = PLANT_ART,
  load: SheetLoader = loadSheetFrames,
): Promise<Assets['plants']> {
  const plants: Assets['plants'] = {};
  await Promise.all(
    SPECIES_IDS.map(async (id) => {
      const textures = await load(id, art[id].url, art[id].json);
      if (textures) plants[id] = textures;
    }),
  );
  return plants;
}

/** Loads the order marker sheet. Undefined (and one console.error) if it cannot be loaded. */
export async function loadOrderMarkers(url: string = markersUrl, json: unknown = markersJson, load: SheetLoader = loadSheetFrames): Promise<Texture[] | undefined> {
  return load('order-markers', url, json);
}

/** Loads the ground, beds, fence and farmhouse sheets. A failing sheet is left out; the others still load. */
export async function loadTiles(sources = TILE_SOURCES, load: SheetLoader = loadSheetFrames): Promise<TileSheets> {
  const tiles: TileSheets = {};
  await Promise.all(
    TILE_SHEETS.map(async (name) => {
      const textures = await load(name, sources[name].url, sources[name].json);
      if (textures) tiles[name] = textures;
    }),
  );
  return tiles;
}

/** Load every sprite sheet once. Never throws: failures become undefined entries. */
export async function loadAssets(): Promise<Assets> {
  const [farmer, plants, orderMarkers, tiles] = await Promise.all([
    loadCharacter('farmer', farmerUrl, farmerJson),
    loadPlants(),
    loadOrderMarkers(),
    loadTiles(),
  ]);
  return { farmer, plants, orderMarkers, tiles };
}
