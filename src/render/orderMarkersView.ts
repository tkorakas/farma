import { Container, Graphics, Sprite, type Texture } from 'pixi.js';
import type { GameState } from '../sim/state';
import { TILE_SIZE } from './camera';
import { MARKER_COLORS, MARKER_FRAMES, orderMarkers } from './orderMarkers';

const QUEUED_ALPHA = 0.55;
const FALLBACK_SIZE = 10;

/**
 * One icon on the bottom-left of each tile with a queued or in-progress care order. Non-interactive,
 * redrawn every frame. Without art, a plain coloured badge is drawn instead.
 */
export class OrderMarkersView {
  readonly root = new Container();
  private readonly fallback = new Graphics();
  private readonly sprites: Sprite[] = [];

  constructor(private readonly textures?: Texture[]) {
    this.root.eventMode = 'none';
    this.root.addChild(this.fallback);
  }

  update(state: GameState): void {
    const markers = orderMarkers(state);
    const g = this.fallback;
    g.clear();
    let used = 0;
    for (const m of markers) {
      const x = m.tile.x * TILE_SIZE;
      const y = m.tile.y * TILE_SIZE;
      const alpha = m.active ? 1 : QUEUED_ALPHA;
      const texture = this.textures?.[MARKER_FRAMES[m.kind]];
      if (texture) {
        let sprite = this.sprites[used];
        if (!sprite) {
          sprite = new Sprite();
          sprite.eventMode = 'none';
          this.sprites.push(sprite);
          this.root.addChild(sprite);
        }
        sprite.texture = texture;
        sprite.position.set(x, y);
        sprite.alpha = alpha;
        sprite.visible = true;
        used++;
      } else {
        const by = y + TILE_SIZE - FALLBACK_SIZE - 2;
        g.rect(x + 1, by, FALLBACK_SIZE, FALLBACK_SIZE).fill({ color: MARKER_COLORS[m.kind], alpha }).stroke({ width: 1, color: 0x181425, alpha });
      }
    }
    for (let i = used; i < this.sprites.length; i++) this.sprites[i]!.visible = false;
  }
}
