import { Container, Graphics } from 'pixi.js';
import { bedTileAt, type Rect } from '../sim/beds';
import { getTerrain, type FarmMap, type Structure } from '../sim/map';
import type { Camera } from './camera';
import { TILE_SIZE } from './camera';
import {
  BED_COLORS,
  BED_FURROW,
  BED_OUTLINE,
  CROP_COLORS,
  CROP_OUTLINE,
  GRID_ALPHA,
  GRID_COLOR,
  HOVER_COLOR,
  PREVIEW_INVALID,
  PREVIEW_VALID,
  SELECT_COLOR,
  STRUCTURE_COLORS,
  STRUCTURE_OUTLINE,
  TERRAIN_COLORS,
} from './colors';

type Tile = { x: number; y: number } | null;

/**
 * Draws the farm map. Layers, bottom to top:
 * terrain (cached as a texture, redrawn only via redrawTerrain), grid lines, structures,
 * `overlay` (agents and job progress, added by the game), placement preview, hover/selection.
 * Reads sim state; never mutates it.
 */
export class MapView {
  readonly root = new Container();
  private readonly terrainLayer = new Container();
  private readonly terrain = new Graphics();
  private readonly grid = new Graphics();
  private readonly structures = new Graphics();
  /** Layer for views drawn above structures (farmer, progress bars). */
  readonly overlay = new Container();
  private readonly preview = new Graphics();
  private readonly highlight = new Graphics();

  constructor(private readonly map: FarmMap) {
    this.terrainLayer.addChild(this.terrain);
    this.root.addChild(this.terrainLayer, this.grid, this.structures, this.overlay, this.preview, this.highlight);
    this.redrawTerrain();
    this.drawGrid();
    this.redrawStructures();
  }

  /** Call when terrain changes (e.g. tilling, later milestones). */
  redrawTerrain(): void {
    const { map, terrain } = this;
    terrain.clear();
    for (let y = 0; y < map.height; y++) {
      for (let x = 0; x < map.width; x++) {
        terrain.rect(x * TILE_SIZE, y * TILE_SIZE, TILE_SIZE, TILE_SIZE).fill(TERRAIN_COLORS[getTerrain(map, x, y)]);
      }
    }
    if (this.terrainLayer.isCachedAsTexture) this.terrainLayer.updateCacheTexture();
    else this.terrainLayer.cacheAsTexture({ scaleMode: 'nearest' });
  }

  private drawGrid(): void {
    const { map, grid } = this;
    const w = map.width * TILE_SIZE;
    const h = map.height * TILE_SIZE;
    for (let x = 0; x <= map.width; x++) grid.moveTo(x * TILE_SIZE, 0).lineTo(x * TILE_SIZE, h);
    for (let y = 0; y <= map.height; y++) grid.moveTo(0, y * TILE_SIZE).lineTo(w, y * TILE_SIZE);
    grid.stroke({ width: 1, color: GRID_COLOR, alpha: GRID_ALPHA, pixelLine: true });
  }

  /** Call when structures are added, removed or change state (sim event `structuresChanged`). */
  redrawStructures(): void {
    const g = this.structures;
    g.clear();
    const inset = 2;
    for (const s of Object.values(this.map.structures)) {
      if (s.kind === 'bed') {
        this.drawBed(s);
        continue;
      }
      g.rect(s.x * TILE_SIZE + inset, s.y * TILE_SIZE + inset, s.w * TILE_SIZE - inset * 2, s.h * TILE_SIZE - inset * 2)
        .fill(STRUCTURE_COLORS[s.kind])
        .stroke({ width: 2, color: STRUCTURE_OUTLINE });
    }
  }

  private drawBed(s: Structure): void {
    const g = this.structures;
    const state = s.bed ?? 'untilled';
    const [x, y, w, h] = [s.x * TILE_SIZE, s.y * TILE_SIZE, s.w * TILE_SIZE, s.h * TILE_SIZE];
    g.rect(x + 1, y + 1, w - 2, h - 2).fill(BED_COLORS[state]);
    if (state === 'dug') {
      // Furrows: two per tile row, so dug soil reads as worked ground, not just a colour.
      for (let fy = y + TILE_SIZE / 4; fy < y + h; fy += TILE_SIZE / 2) g.moveTo(x + 4, fy).lineTo(x + w - 4, fy);
      g.stroke({ width: 2, color: BED_FURROW });
    }
    g.rect(x + 1, y + 1, w - 2, h - 2).stroke({ width: 2, color: BED_OUTLINE });
    s.crops?.forEach((planted, i) => {
      if (!planted) return;
      const t = bedTileAt(s, i);
      g.circle(t.x * TILE_SIZE + TILE_SIZE / 2, t.y * TILE_SIZE + TILE_SIZE / 2, TILE_SIZE * 0.26)
        .fill(CROP_COLORS[planted.crop])
        .stroke({ width: 2, color: CROP_OUTLINE });
    });
  }

  /** Translucent bed placement preview, or null to hide it. */
  setBedPreview(rect: Rect | null, valid: boolean): void {
    const g = this.preview;
    g.clear();
    if (!rect) return;
    const color = valid ? PREVIEW_VALID : PREVIEW_INVALID;
    g.rect(rect.x * TILE_SIZE, rect.y * TILE_SIZE, rect.w * TILE_SIZE, rect.h * TILE_SIZE)
      .fill({ color, alpha: 0.35 })
      .stroke({ width: 2, color });
  }

  setHighlights(hover: Tile, selected: Tile): void {
    const g = this.highlight;
    g.clear();
    if (selected) {
      g.rect(selected.x * TILE_SIZE, selected.y * TILE_SIZE, TILE_SIZE, TILE_SIZE).stroke({ width: 2, color: SELECT_COLOR });
    }
    if (hover && !(selected && hover.x === selected.x && hover.y === selected.y)) {
      g.rect(hover.x * TILE_SIZE, hover.y * TILE_SIZE, TILE_SIZE, TILE_SIZE)
        .fill({ color: HOVER_COLOR, alpha: 0.18 })
        .stroke({ width: 1, color: HOVER_COLOR, alpha: 0.7 });
    }
  }

  applyCamera(cam: Camera): void {
    this.root.scale.set(cam.zoom);
    this.root.position.set(-cam.x * cam.zoom, -cam.y * cam.zoom);
  }
}
