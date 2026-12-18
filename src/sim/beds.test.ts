import { describe, expect, it } from 'vitest';
import { bedKeepOutTiles, bedTileAt, bedTileIndex, canPlaceBed, dragRect, footprintTiles, placeBed, removeBed } from './beds';
import { PLANTS } from '../plants';
import { ITEMS } from './items';
import { newPlant } from './lifecycle';
import { doorTile, generateStartingLayout } from './layout';
import { createMap, getStructureAt, isWalkable, placeStructure, setTerrain, Terrain, type Structure } from './map';
import { findPath } from './pathfinding';
import { freeSeeds } from './planting';
import { findStorage } from './transfers';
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

  it('rejects a bed touching another bed on a side', () => {
    expect(canPlaceBed(map, 17, 7, 2, 2)).toBe(false); // right of the (14,7) bed
    expect(canPlaceBed(map, 14, 9, 3, 1)).toBe(false); // below it
  });

  it('rejects a bed touching another bed only at a corner', () => {
    expect(canPlaceBed(map, 17, 9, 1, 1)).toBe(false); // diagonal to (16,8)
    expect(canPlaceBed(map, 18, 14, 2, 2)).toBe(false); // diagonal to (17,13)
  });

  it('accepts a bed one tile of grass away from every other bed', () => {
    expect(canPlaceBed(map, 18, 7, 2, 2)).toBe(true);
    expect(canPlaceBed(map, 14, 15, 4, 2)).toBe(true);
  });

  it('accepts a bed right next to the fence or the path', () => {
    expect(canPlaceBed(map, 1, 1, 2, 2)).toBe(true); // fence at x=0 and y=0
    expect(canPlaceBed(map, 11, 12, 1, 3)).toBe(true); // path at x=10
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

describe('bedKeepOutTiles', () => {
  const key = (t: { x: number; y: number }) => `${t.x},${t.y}`;

  it('is the ring of 12 tiles around a lone 2×2 bed', () => {
    const map = createMap();
    placeBed(map, 5, 5, 2, 2);
    const tiles = bedKeepOutTiles(map);
    expect(tiles).toHaveLength(12);
    const ring = new Set(tiles.map(key));
    for (const [x, y] of [[4, 4], [7, 4], [4, 7], [7, 7], [5, 4], [4, 6], [7, 5], [6, 7]]) expect(ring.has(`${x},${y}`)).toBe(true);
    expect(ring.has('5,5')).toBe(false); // the bed itself
  });

  it('is clipped at the map edge', () => {
    const map = createMap();
    placeBed(map, 0, 0, 2, 2);
    expect(bedKeepOutTiles(map).map(key).sort()).toEqual(['0,2', '1,2', '2,0', '2,1', '2,2']);
  });

  it('leaves out path, yard and structure tiles', () => {
    const map = createMap();
    placeBed(map, 5, 5, 2, 2);
    setTerrain(map, 4, 5, Terrain.Path);
    setTerrain(map, 4, 6, Terrain.Yard);
    placeStructure(map, 'fence', 7, 4, 1, 1);
    const ring = bedKeepOutTiles(map).map(key);
    expect(ring).toHaveLength(9);
    for (const t of ['4,5', '4,6', '7,4']) expect(ring).not.toContain(t);
  });

  it('is empty with no beds', () => {
    expect(bedKeepOutTiles(createMap())).toEqual([]);
  });
});

describe('removeBed', () => {
  it('cancels queued dig jobs and frees the tiles', () => {
    const state = createGame();
    const bed = placeBed(state.map, 20, 3, 2, 2)!;
    enqueue(state, { type: 'orderDig', bedId: bed.id });
    step(state);
    expect(state.jobs).toHaveLength(1);
    expect(removeBed(state, bed.id)).toBe(true);
    expect(state.jobs).toEqual([]);
    expect(state.map.structures[bed.id]).toBeUndefined();
    for (const t of footprintTiles(bed)) expect(getStructureAt(state.map, t.x, t.y)).toBeNull();
  });

  it('cancels plant jobs, frees their seeds and makes the assigned farmer idle', () => {
    const state = createGame();
    enqueue(state, { type: 'setSpeed', speed: 1 });
    const bed = placeBed(state.map, 20, 3, 2, 1)!;
    bed.bed = 'dug';
    const farmer = state.farmers[0]!;
    farmer.pack.slots[0] = { item: 'wheatSeeds', qty: 20 };
    enqueue(state, { type: 'orderPlant', bedId: bed.id, tile: 0, packSlot: 0 });
    enqueue(state, { type: 'orderPlant', bedId: bed.id, tile: 1, packSlot: 0 });
    for (let i = 0; i < 2000 && farmer.jobId === null; i++) step(state);
    expect(farmer.jobId).not.toBeNull();
    expect(freeSeeds(state, 0)).toBe(18);

    removeBed(state, bed.id);
    expect(state.jobs).toEqual([]);
    expect(farmer.jobId).toBeNull();
    expect(farmer.activity).toBe('idle');
    expect(freeSeeds(state, 0)).toBe(20);
  });

  it('keeps jobs aimed at other structures', () => {
    const state = createGame();
    findStorage(state)!.inventory!.slots[0] = { item: 'wheatSeeds', qty: 5 };
    const bed = placeBed(state.map, 20, 3, 2, 2)!;
    enqueue(state, { type: 'orderFetch', fromSlot: 0 });
    enqueue(state, { type: 'orderDig', bedId: bed.id });
    step(state);
    removeBed(state, bed.id);
    expect(state.jobs.map((j) => j.type)).toEqual(['fetch']);
  });

  it('ignores ids that are not beds', () => {
    const state = createGame();
    const house = findStorage(state)!;
    expect(removeBed(state, house.id)).toBe(false);
    expect(removeBed(state, 9999)).toBe(false);
    expect(state.map.structures[house.id]).toBe(house);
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
