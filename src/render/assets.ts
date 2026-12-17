import { Rectangle, Texture } from 'pixi.js';
import farmerJson from '../../assets/sprites/farmer.json';
import farmerUrl from '../../assets/sprites/farmer.png?url';
import type { Clip } from './clip';
import { parseSheet } from './sheet';

/** A named clip plus the textures its frame indexes refer to. */
export interface TextureClip extends Clip {
  textures: Texture[];
}

export type CharacterClips = Record<string, TextureClip>;

export interface Assets {
  /** Undefined when the sheet failed to load or is invalid; views then keep their primitive drawing. */
  farmer?: CharacterClips;
}

async function loadCharacter(role: string, url: string, json: unknown): Promise<CharacterClips | undefined> {
  try {
    const parsed = parseSheet(json, role);
    if (!parsed.ok) throw new Error(parsed.problems.join('; '));
    const { sheet } = parsed;

    const image = new Image();
    image.src = url;
    await image.decode();
    const texture = Texture.from(image);
    texture.source.scaleMode = 'nearest';

    const frames = sheet.frames.map(
      (f) => new Texture({ source: texture.source, frame: new Rectangle(f.x, f.y, f.w, f.h) }),
    );
    const clips: CharacterClips = {};
    for (const tag of sheet.tags) {
      const indexes = Array.from({ length: tag.to - tag.from + 1 }, (_, i) => tag.from + i);
      clips[tag.name] = {
        frames: indexes,
        durations: indexes.map((i) => sheet.frames[i]!.duration),
        direction: tag.direction,
        textures: frames,
      };
    }
    return clips;
  } catch (e) {
    console.error(`Asset "${role}" failed to load: ${e instanceof Error ? e.message : String(e)}`);
    return undefined;
  }
}

/** Load every sprite sheet once. Never throws: failures become undefined entries. */
export async function loadAssets(): Promise<Assets> {
  return { farmer: await loadCharacter('farmer', farmerUrl, farmerJson) };
}
