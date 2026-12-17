import { describe, expect, it } from 'vitest';
import { bedTileAt, bedTileIndex, canPlaceBed, dragRect, footprintTiles, placeBed } from './beds';
import { PLANTS } from '../plants';
import { ITEMS } from './items';
import { newPlant } from './lifecycle';
import { doorTile, generateStartingLayout } from './layout';
import { createMap, getStructureAt, isWalkable, setTerrain, Terrain, type Structure } from './map';
import { findPath } from './pathfinding';
import { createGame, enqueue } from './state';
import { step } from './step';
import { BED_MAX_SIZE } from './tuning';

const beds = (structures: Record<number, Structure>) => Object.values(structures).filter((s) => s.kind === 'bed');

describe('bed structure', () => {
  it('bed tiles are walkable and occupied', () => {
    const map = createMap();
    const bed = placeBed(map, 3, 4, 2, 2)!;
    expect(bed).not.toBeNull();
    expect(bed.solid).toBe(false);
    expect(bed.bed).toBe('untilled');
    for (const [x, y] of [[3, 4], [4, 5]] as const) {
      expect(isWalkable(map, x, y)).toBe(true);
      expect(getStructureAt(map, x, y)?.id).toBe(bed.id);
    }
  });
});

describe('canPlaceBed / placeBed', () => {
  // Starting layout: farmhouse at (8,6) 4×3 in a fenced yard (x 6..13, y 4..10), path down x=10 from y=9,
  // starting beds at (14,7) 3×2 and (14,11) 4×3.
  const map = generateStartingLayout();

  it('accepts free grass, 1×1 up to 6×6', () => {
    expect(canPlaceBed(map, 20, 3, 3, 2)).toBe(true);
    expect(canPlaceBed(map, 20, 3, 1, 1)).toBe(true);
    expect(canPlaceBed(map, 20, 15, 6, 6)).toBe(true);
  });

  it('rejects a path tile', () => {
    expect(canPlaceBed(map, 9, 12, 3, 1)).toBe(false);
  });

  it('rejects a yard tile', () => {
    const yard = createMap();
    setTerrain(yard, 4, 4, Terrain.Yard);
    expect(canPlaceBed(yard, 3, 3, 3, 3)).toBe(false);
    expect(canPlaceBed(yard, 5, 5, 2, 2)).toBe(true);
  });

  it('rejects overlapping a structure', () => {
    expect(canPlaceBed(map, 10, 4, 2, 3)).toBe(false); // farmhouse top edge at y=6
  });

  it('rejects overlapping an existing bed', () => {
    expect(canPlaceBed(map, 14, 8, 2, 2)).toBe(false);
  });

  it('rejects over-size, empty and out-of-bounds rectangles', () => {
    expect(canPlaceBed(map, 20, 3, BED_MAX_SIZE + 1, 1)).toBe(false);
    expect(canPlaceBed(map, 20, 3, 1, BED_MAX_SIZE + 1)).toBe(false);
    expect(canPlaceBed(map, 20, 3, 0, 2)).toBe(false);
    expect(canPlaceBed(map, 38, 0, 3, 1)).toBe(false);
  });

  it('placeBed command adds an untilled bed and reports the change; invalid ones place nothing', () => {
    const state = createGame();
    const before = beds(state.map.structures).length;
    enqueue(state, { type: 'placeBed', x: 20, y: 3, w: 3, h: 2 });
    enqueue(state, { type: 'placeBed', x: 9, y: 12, w: 3, h: 1 }); // over the path
    const events = step(state); // paused: commands still apply
    expect(events).toEqual([{ type: 'structuresChanged' }]);
    const all = beds(state.map.structures);
    expect(all).toHaveLength(before + 1);
    expect(getStructureAt(state.map, 22, 4)).toMatchObject({ kind: 'bed', w: 3, h: 2, bed: 'untilled' });
  });
});

describe('dragRect', () => {
  it('spans anchor to cursor in any direction', () => {
    expect(dragRect({ x: 5, y: 5 }, { x: 7, y: 6 })).toEqual({ x: 5, y: 5, w: 3, h: 2 });
    expect(dragRect({ x: 5, y: 5 }, { x: 3, y: 4 })).toEqual({ x: 3, y: 4, w: 3, h: 2 });
    expect(dragRect({ x: 5, y: 5 }, { x: 5, y: 5 })).toEqual({ x: 5, y: 5, w: 1, h: 1 });
  });

  it('stops growing at the max size', () => {
    expect(dragRect({ x: 5, y: 5 }, { x: 30, y: 5 })).toEqual({ x: 5, y: 5, w: 6, h: 1 });
    expect(dragRect({ x: 10, y: 10 }, { x: 0, y: 0 })).toEqual({ x: 5, y: 5, w: 6, h: 6 });
  });
});

describe('starting beds', () => {
  const map = generateStartingLayout();
  const house = Object.values(map.structures).find((s) => s.kind === 'farmhouse')!;

  it('has exactly two beds, both untilled', () => {
    const all = beds(map.structures);
    expect(all).toHaveLength(2);
    expect(all.every((b) => b.bed === 'untilled')).toBe(true);
  });

  it('each bed is reachable on foot from the farmhouse door', () => {
    for (const bed of beds(map.structures)) {
      const tiles = [];
      for (let y = bed.y; y < bed.y + bed.h; y++) for (let x = bed.x; x < bed.x + bed.w; x++) tiles.push({ x, y });
      expect(findPath(map, doorTile(house), tiles)).not.toBeNull();
    }
  });
});

describe('bed crops', () => {
  it('a new bed has every tile empty', () => {
    const map = createMap();
    const bed = placeBed(map, 2, 2, 3, 2)!;
    expect(bed.crops).toHaveLength(6);
    expect(bed.crops!.every((c) => c === null)).toBe(true);
  });

  it('tile index round-trips and matches footprint order', () => {
    const bed = placeBed(createMap(), 5, 4, 3, 2)!;
    const tiles = footprintTiles(bed);
    tiles.forEach((t, i) => {
      expect(bedTileIndex(bed, t.x, t.y)).toBe(i);
      expect(bedTileAt(bed, i)).toEqual(t);
    });
    expect(bedTileIndex(bed, 4, 4)).toBe(-1);
    expect(bedTileIndex(bed, 8, 4)).toBe(-1);
  });

  it('only seeds have a species', () => {
    expect(ITEMS.wheatSeeds.seedSpecies).toBe('wheat');
    expect(ITEMS.tomatoSeeds.seedSpecies).toBe('tomato');
    expect(ITEMS.fertilizer.seedSpecies).toBeUndefined();
    expect(ITEMS.eggs.seedSpecies).toBeUndefined();
  });

  it('round-trips through JSON with crops', () => {
    const map = createMap();
    const bed = placeBed(map, 1, 1, 2, 1)!;
    bed.crops![1] = newPlant(PLANTS.tomato, 0);
    expect(JSON.parse(JSON.stringify(bed))).toEqual(bed);
  });
});
