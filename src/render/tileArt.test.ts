import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { loadSheetFrames, loadTiles, TILE_SOURCES } from './assets';
import { placeBed } from '../sim/beds';
import { generateStartingLayout } from '../sim/layout';
import { createMap, setTerrain, Terrain } from '../sim/map';
import { parseSheet } from './sheet';
import { bedFrame, BED_FRAMES, FARMHOUSE_FRAME, fenceFrame, FENCE_FRAMES, groundFrame, GROUND_FRAMES, STAND_FRAME, worldGround } from './tileArt';
import { E, N, S, W } from './tiling';

const SPRITES = join(import.meta.dirname, '..', '..', 'assets', 'sprites');
function tags(name: string): Record<string, [number, number]> {
  const parsed = parseSheet(readFileSync(join(SPRITES, `${name}.json`), 'utf8'), name);
  if (!parsed.ok) throw new Error(parsed.problems.join('; '));
  return Object.fromEntries(parsed.sheet.tags.map((t) => [t.name, [t.from, t.to]]));
}

describe('frame maps match the sheets', () => {
  it('ground', () => {
    const t = tags('ground');
    for (const [name, { from, count }] of Object.entries(GROUND_FRAMES)) expect(t[name]).toEqual([from, from + count - 1]);
  });

  it('beds', () => {
    const t = tags('beds');
    expect(t.untilled).toEqual([BED_FRAMES.untilled, BED_FRAMES.untilled + 15]);
    expect(t.dug).toEqual([BED_FRAMES.dug, BED_FRAMES.dug + 15]);
  });

  it('fence', () => {
    const t = tags('fence');
    for (const [piece, frame] of Object.entries(FENCE_FRAMES)) expect(t[piece]).toEqual([frame, frame]);
  });

  it('farmhouse and stand', () => {
    expect(tags('farmhouse').house).toEqual([FARMHOUSE_FRAME, FARMHOUSE_FRAME]);
    expect(tags('stand').stand).toEqual([STAND_FRAME, STAND_FRAME]);
  });
});

describe('groundFrame', () => {
  it('picks a grass variant by position, the same every time', () => {
    const map = createMap(40, 30);
    const frames = new Set<number>();
    for (let x = 0; x < 40; x++) {
      const f = groundFrame(map, x, 3);
      expect(f).toBe(groundFrame(map, x, 3));
      expect(f).toBeGreaterThanOrEqual(GROUND_FRAMES.grass.from);
      expect(f).toBeLessThan(GROUND_FRAMES.grass.from + GROUND_FRAMES.grass.count);
      frames.add(f);
    }
    expect(frames.size).toBeGreaterThan(1);
  });

  it('picks a yard frame for yard', () => {
    const map = createMap(8, 8);
    setTerrain(map, 2, 2, Terrain.Yard);
    const f = groundFrame(map, 2, 2);
    expect(f).toBeGreaterThanOrEqual(GROUND_FRAMES.yard.from);
    expect(f).toBeLessThan(GROUND_FRAMES.yard.from + GROUND_FRAMES.yard.count);
  });

  it('picks the path frame for its edges', () => {
    const map = createMap(8, 8);
    for (const y of [2, 3, 4]) setTerrain(map, 3, y, Terrain.Path);
    expect(groundFrame(map, 3, 3)).toBe(GROUND_FRAMES.path.from + (N | S));
    expect(groundFrame(map, 3, 2)).toBe(GROUND_FRAMES.path.from + S);
  });
});

describe('world ground outside the map', () => {
  const map = generateStartingLayout();

  it('is wild grass, with a two-row road just below the farm', () => {
    expect(worldGround(map, -1, 5)).toBe('wild');
    expect(worldGround(map, 5, -3)).toBe('wild');
    expect(worldGround(map, 5, map.height)).toBe('road');
    expect(worldGround(map, -4, map.height + 1)).toBe('road');
    expect(worldGround(map, 5, map.height + 2)).toBe('wild');
    const f = groundFrame(map, -2, 3);
    expect(f).toBeGreaterThanOrEqual(GROUND_FRAMES.wild.from);
    expect(f).toBeLessThan(GROUND_FRAMES.wild.from + GROUND_FRAMES.wild.count);
  });

  it('the gate path joins the road with no edge between them', () => {
    const gate = Object.values(map.structures).find((s) => s.kind === 'gate')!;
    expect(groundFrame(map, gate.x, gate.y)).toBe(GROUND_FRAMES.path.from + (N | S));
    expect(groundFrame(map, gate.x, map.height)).toBe(GROUND_FRAMES.path.from + (N | E | S | W));
    expect(groundFrame(map, 3, map.height)).toBe(GROUND_FRAMES.path.from + (E | S | W));
  });
});

describe('bedFrame and fenceFrame', () => {
  it('rims a bed on its outside sides, per state', () => {
    const map = createMap(10, 10);
    placeBed(map, 2, 2, 4, 3);
    expect(bedFrame(map, 3, 3, 'untilled')).toBe(BED_FRAMES.untilled + (N | E | S | W));
    expect(bedFrame(map, 2, 2, 'dug')).toBe(BED_FRAMES.dug + (E | S));
  });

  it('uses the gate frame on the gate', () => {
    const map = generateStartingLayout();
    expect(fenceFrame(map, 23, 29)).toBe(FENCE_FRAMES.gate);
    expect(fenceFrame(map, 0, 0)).toBe(FENCE_FRAMES['corner-nw']);
  });
});

describe('loadTiles', () => {
  it('a failed sheet logs one error naming it and leaves the others loaded', async () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const sources = { ...TILE_SOURCES, ground: { url: 'ground.png', json: { frames: 'nope' } } };
      const tiles = await loadTiles(sources, async (role, url, json) => (role === 'ground' ? loadSheetFrames(role, url, json) : []));
      expect(tiles.ground).toBeUndefined();
      expect(tiles.beds).toEqual([]);
      expect(tiles.fence).toEqual([]);
      expect(tiles.farmhouse).toEqual([]);
      expect(tiles.stand).toEqual([]);
      expect(errors).toHaveBeenCalledTimes(1);
      expect(String(errors.mock.calls[0]![0])).toContain('"ground"');
    } finally {
      errors.mockRestore();
    }
  });
});
