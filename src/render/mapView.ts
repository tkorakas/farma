import { Container, Graphics, Sprite, type Texture } from 'pixi.js';
import type { Rect } from '../sim/beds';
import { getTerrain, Terrain, type FarmMap, type Structure, type TilePos } from '../sim/map';
import type { TileSheets } from './assets';
import type { Camera } from './camera';
import { TILE_SIZE } from './camera';
import {
  BED_COLORS,
  BED_FURROW,
  BED_OUTLINE,
  GRID_ALPHA,
  GRID_COLOR,
  HOVER_COLOR,
  KEEP_OUT_COLOR,
  PREVIEW_INVALID,
  PREVIEW_VALID,
  SELECT_COLOR,
  STRUCTURE_COLORS,
  STRUCTURE_OUTLINE,
  TERRAIN_COLORS,
  WILD_COLOR,
} from './colors';
import { bedFrame, BORDER_TILES, FARMHOUSE_FRAME, fenceFrame, groundFrame, STAND_FRAME, worldGround } from './tileArt';

type Tile = { x: number; y: number } | null;

/** The keep-out shading is faint: a hint, not a wall. */
const KEEP_OUT_ALPHA = 0.16;

/**
 * Draws the farm map. Layers, bottom to top:
 * terrain (cached as a texture, redrawn only via redrawTerrain), grid lines, structures,
 * bed keep-out ring, `overlay` (agents and job progress, added by the game), placement preview,
 * hover/selection.
 * Terrain, beds, fence, gate and farmhouse are drawn from their sheets in `tiles`; any whose sheet is
 * missing is drawn in flat colours instead. Reads sim state; never mutates it.
 */
export class MapView {
  readonly root = new Container();
  private readonly terrainLayer = new Container();
  private readonly terrain = new Graphics();
  private readonly grid = new Graphics();
  private readonly structures = new Graphics();
  /** Sprite structures: beds first (they are ground), then the rest sorted by their bottom edge. */
  private readonly structureSprites = new Container();
  /** Faint shading of the tiles where a new bed may not go, shown only with the Bed tool. */
  private readonly keepOut = new Graphics();
  /** Layer for views drawn above structures (farmer, progress bars). */
  readonly overlay = new Container();
  private readonly preview = new Graphics();
  private readonly highlight = new Graphics();

  constructor(
    private readonly map: FarmMap,
    private readonly tiles: TileSheets = {},
  ) {
    this.root.addChild(
      this.terrainLayer,
      this.grid,
      this.structures,
      this.structureSprites,
      this.keepOut,
      this.overlay,
      this.preview,
      this.highlight,
    );
    this.redrawTerrain();
    this.drawGrid();
    this.redrawStructures();
  }

  /** Call when terrain changes (e.g. tilling, later milestones). */
  redrawTerrain(): void {
    const { map, terrain, terrainLayer } = this;
    const ground = this.tiles.ground;
    for (const child of terrainLayer.removeChildren()) if (child !== terrain) child.destroy();
    terrain.clear();
    // The farm plus BORDER_TILES of scenery (wild grass, the road) on every side.
    const b = BORDER_TILES;
    if (ground) {
      for (let y = -b; y < map.height + b; y++) {
        for (let x = -b; x < map.width + b; x++) terrainLayer.addChild(tileSprite(ground[groundFrame(map, x, y)], x, y));
      }
    } else {
      terrainLayer.addChild(terrain);
      for (let y = -b; y < map.height + b; y++) {
        for (let x = -b; x < map.width + b; x++) {
          const g = worldGround(map, x, y);
          const color = g === 'wild' ? WILD_COLOR : g === 'road' ? TERRAIN_COLORS[Terrain.Path] : TERRAIN_COLORS[getTerrain(map, x, y)];
          terrain.rect(x * TILE_SIZE, y * TILE_SIZE, TILE_SIZE, TILE_SIZE).fill(color);
        }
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
    for (const child of this.structureSprites.removeChildren()) child.destroy();
    const { beds, fence, farmhouse, stand } = this.tiles;
    const pictures = { farmhouse: farmhouse?.[FARMHOUSE_FRAME], stand: stand?.[STAND_FRAME] };
    const standing: Sprite[] = [];
    const inset = 2;
    for (const s of Object.values(this.map.structures)) {
      if (s.kind === 'bed') {
        if (beds) this.addBedSprites(s, beds);
        else this.drawBed(s);
        continue;
      }
      if ((s.kind === 'fence' || s.kind === 'gate') && fence) {
        standing.push(tileSprite(fence[fenceFrame(this.map, s.x, s.y)], s.x, s.y));
        continue;
      }
      const picture = s.kind === 'farmhouse' || s.kind === 'stand' ? pictures[s.kind] : undefined;
      if (picture) {
        // Anchored at the footprint's bottom edge; a roof or awning rises into the tiles above.
        const sprite = new Sprite(picture);
        sprite.anchor.set(0, 1);
        sprite.position.set(s.x * TILE_SIZE, (s.y + s.h) * TILE_SIZE);
        standing.push(sprite);
        continue;
      }
      g.rect(s.x * TILE_SIZE + inset, s.y * TILE_SIZE + inset, s.w * TILE_SIZE - inset * 2, s.h * TILE_SIZE - inset * 2)
        .fill(STRUCTURE_COLORS[s.kind])
        .stroke({ width: 2, color: STRUCTURE_OUTLINE });
    }
    // Lower on screen draws in front, so a roof never covers what stands below it.
    const bottom = (sp: Sprite) => sp.y + sp.height * (1 - sp.anchor.y);
    standing.sort((a, b) => bottom(a) - bottom(b));
    if (standing.length) this.structureSprites.addChild(...standing);
  }

  private addBedSprites(s: Structure, beds: Texture[]): void {
    const state = s.bed ?? 'untilled';
    for (let y = s.y; y < s.y + s.h; y++) {
      for (let x = s.x; x < s.x + s.w; x++) this.structureSprites.addChild(tileSprite(beds[bedFrame(this.map, x, y, state)], x, y));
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

  /** Shades the bed keep-out tiles, or hides the shading with null. */
  setKeepOut(tiles: readonly TilePos[] | null): void {
    const g = this.keepOut;
    g.clear();
    if (!tiles?.length) return;
    for (const t of tiles) g.rect(t.x * TILE_SIZE, t.y * TILE_SIZE, TILE_SIZE, TILE_SIZE);
    g.fill({ color: KEEP_OUT_COLOR, alpha: KEEP_OUT_ALPHA });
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

/** A sprite covering one tile. An undefined texture (a frame the sheet lacks) draws nothing. */
function tileSprite(texture: Texture | undefined, x: number, y: number): Sprite {
  const sprite = new Sprite(texture);
  sprite.position.set(x * TILE_SIZE, y * TILE_SIZE);
  return sprite;
}
