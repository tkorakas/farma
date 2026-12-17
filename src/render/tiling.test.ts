import { describe, expect, it } from 'vitest';
import { placeBed } from '../sim/beds';
import { generateStartingLayout } from '../sim/layout';
import { createMap, placeStructure, setTerrain, Terrain, type FarmMap } from '../sim/map';
import { bedMask, E, fencePiece, N, pathMask, S, tileHash, tileVariant, W } from './tiling';

function withPath(tiles: [number, number][]): FarmMap {
  const map = createMap(8, 8);
  for (const [x, y] of tiles) setTerrain(map, x, y, Terrain.Path);
  return map;
}

describe('pathMask', () => {
  it('straight: joins only along the run', () => {
    const map = withPath([[3, 2], [3, 3], [3, 4]]);
    expect(pathMask(map, 3, 3)).toBe(N | S);
  });

  it('corner', () => {
    const map = withPath([[3, 3], [4, 3], [3, 4]]);
    expect(pathMask(map, 3, 3)).toBe(E | S);
  });

  it('end: one neighbour, edges on the other three sides', () => {
    const map = withPath([[3, 3], [3, 4]]);
    expect(pathMask(map, 3, 3)).toBe(S);
  });

  it('junction', () => {
    const map = withPath([[3, 3], [2, 3], [4, 3], [3, 4]]);
    expect(pathMask(map, 3, 3)).toBe(E | S | W);
  });

  it('a lone tile, and the map edge, have no joins', () => {
    expect(pathMask(withPath([[0, 0]]), 0, 0)).toBe(0);
  });
});

describe('bedMask', () => {
  const map = createMap(10, 10);
  placeBed(map, 2, 2, 4, 3);
  placeBed(map, 6, 2, 1, 1); // touching neighbour bed: not the same plot

  it('interior tiles join on all sides', () => {
    expect(bedMask(map, 3, 3)).toBe(N | E | S | W);
  });

  it('edge and corner tiles get a rim on the outside sides only', () => {
    expect(bedMask(map, 3, 2)).toBe(E | S | W);
    expect(bedMask(map, 2, 2)).toBe(E | S);
    expect(bedMask(map, 5, 4)).toBe(N | W);
  });

  it('a different bed next door does not join', () => {
    expect(bedMask(map, 5, 2)).toBe(S | W);
    expect(bedMask(map, 6, 2)).toBe(0);
  });
});

describe('fencePiece', () => {
  const map = generateStartingLayout();
  const f = { x: 0, y: 0 };
  const right = map.width - 1;
  const bottom = map.height - 1;

  it('corners of the ring', () => {
    expect(fencePiece(map, f.x, f.y)).toBe('corner-nw');
    expect(fencePiece(map, right, f.y)).toBe('corner-ne');
    expect(fencePiece(map, f.x, bottom)).toBe('corner-sw');
    expect(fencePiece(map, right, bottom)).toBe('corner-se');
  });

  it('straight runs', () => {
    expect(fencePiece(map, f.x + 2, f.y)).toBe('h');
    expect(fencePiece(map, f.x, f.y + 2)).toBe('v');
    expect(fencePiece(map, right, f.y + 2)).toBe('v');
  });

  it('gate and the posts either side of it', () => {
    expect(fencePiece(map, 23, bottom)).toBe('gate');
    expect(fencePiece(map, 22, bottom)).toBe('post-left');
    expect(fencePiece(map, 24, bottom)).toBe('post-right');
  });

  it('a junction falls back to a straight run', () => {
    const m = createMap(5, 5);
    for (const [x, y] of [[1, 2], [2, 2], [3, 2], [2, 1]] as const) placeStructure(m, 'fence', x, y, 1, 1);
    expect(fencePiece(m, 2, 2)).toBe('h');
  });
});

describe('tile variants', () => {
  it('hash is stable for the same position', () => {
    expect(tileHash(12, 7)).toBe(tileHash(12, 7));
    expect(tileHash(12, 7)).toMatchInlineSnapshot(`4017200499`);
  });

  it('variants stay in range and a large area uses all of them', () => {
    const seen = new Set<number>();
    for (let y = 0; y < 30; y++) {
      for (let x = 0; x < 40; x++) {
        const v = tileVariant(x, y, 4);
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThan(4);
        seen.add(v);
      }
    }
    expect(seen.size).toBe(4);
  });

  it('neighbours are not all the same variant', () => {
    const row = Array.from({ length: 10 }, (_, x) => tileVariant(x, 0, 4));
    expect(new Set(row).size).toBeGreaterThan(1);
  });
});
