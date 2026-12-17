import { Container, Graphics, Sprite, type Texture } from 'pixi.js';
import { PLANTS, type SpeciesId } from '../plants';
import { PLANT_ART } from '../plants/art';
import { bedTileAt } from '../sim/beds';
import { frameFor } from '../sim/lifecycle';
import type { GameState } from '../sim/state';
import { TILE_SIZE } from './camera';
import { CROP_COLORS, CROP_OUTLINE } from './colors';

type Textures = Partial<Record<SpeciesId, Texture[]>>;

/**
 * One sprite per planted tile, showing the frame for its stage (or wilting, or dead) from its species' sheet.
 * A species whose sheet is missing is drawn as a coloured marker instead. Redrawn every frame; reads state only.
 */
export class PlantsView {
  readonly root = new Container();
  private readonly markers = new Graphics();
  private readonly sprites = new Map<string, Sprite>();

  constructor(private readonly textures: Textures) {
    this.root.eventMode = 'none';
    this.root.addChild(this.markers);
  }

  update(state: GameState): void {
    const seen = new Set<string>();
    const g = this.markers;
    g.clear();
    for (const bed of Object.values(state.map.structures)) {
      bed.crops?.forEach((plant, i) => {
        if (!plant) return;
        const t = bedTileAt(bed, i);
        const frames = this.textures[plant.species];
        const frame = frames ? frameFor(PLANTS[plant.species], PLANT_ART[plant.species], plant) : undefined;
        const texture = frame === undefined ? undefined : frames![frame];
        if (!texture) {
          g.circle(t.x * TILE_SIZE + TILE_SIZE / 2, t.y * TILE_SIZE + TILE_SIZE / 2, TILE_SIZE * 0.26)
            .fill(plant.dead ? 0x733e39 : CROP_COLORS[plant.species])
            .stroke({ width: 2, color: CROP_OUTLINE });
          return;
        }
        const key = `${bed.id}:${i}`;
        seen.add(key);
        let sprite = this.sprites.get(key);
        if (!sprite) {
          sprite = new Sprite(texture);
          sprite.position.set(t.x * TILE_SIZE, t.y * TILE_SIZE);
          this.sprites.set(key, sprite);
          this.root.addChild(sprite);
        }
        if (sprite.texture !== texture) sprite.texture = texture;
      });
    }
    for (const [key, sprite] of this.sprites) {
      if (seen.has(key)) continue;
      sprite.destroy();
      this.sprites.delete(key);
    }
  }
}
