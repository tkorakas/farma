import { describe, expect, it } from 'vitest';
import {
  createMap,
  getStructureAt,
  getTerrain,
  inBounds,
  isWalkable,
  MAP_HEIGHT,
  MAP_WIDTH,
  placeStructure,
  setTerrain,
  Terrain,
  type FarmMap,
} from './map';
import { doorTile, generateStartingLayout } from './layout';

describe('tile grid', () => {
  it('is 40×30', () => {
    const map = generateStartingLayout();
    expect(map.width).toBe(40);
    expect(map.height).toBe(30);
    expect(MAP_WIDTH).toBe(40);
    expect(MAP_HEIGHT).toBe(30);
    expect(map.terrain.length).toBe(40 * 30);
  });

  it('defaults to grass with no structures', () => {
    const map = createMap();
    expect(getTerrain(map, 0, 0)).toBe(Terrain.Grass);
    expect(getStructureAt(map, 5, 5)).toBeNull();
  });

  it('stores terrain per tile', () => {
    const map = createMap();
    setTerrain(map, 3, 4, Terrain.Path);
    expect(getTerrain(map, 3, 4)).toBe(Terrain.Path);
    expect(getTerrain(map, 4, 3)).toBe(Terrain.Grass);
  });

  it('bounds checks', () => {
    const map = createMap();
    expect(inBounds(map, 0, 0)).toBe(true);
    expect(inBounds(map, 39, 29)).toBe(true);
    expect(inBounds(map, 40, 0)).toBe(false);
    expect(inBounds(map, -1, 0)).toBe(false);
    expect(isWalkable(map, -1, 0)).toBe(false);
  });

  it('allows at most one structure per tile', () => {
    const map = createMap();
    expect(placeStructure(map, 'farmhouse', 2, 2, 3, 3)).not.toBeNull();
    expect(placeStructure(map, 'stand', 4, 4, 2, 2)).toBeNull(); // overlaps
    expect(placeStructure(map, 'stand', 39, 29, 2, 1)).toBeNull(); // out of bounds
    expect(placeStructure(map, 'stand', 5, 2, 2, 1)).not.toBeNull();
  });

  it('grass and path are walkable; solid footprints are not', () => {
    const map = createMap();
    setTerrain(map, 1, 1, Terrain.Path);
    placeStructure(map, 'farmhouse', 2, 2, 2, 2);
    expect(isWalkable(map, 0, 0)).toBe(true);
    expect(isWalkable(map, 1, 1)).toBe(true);
    expect(isWalkable(map, 2, 2)).toBe(false);
    expect(isWalkable(map, 3, 3)).toBe(false);
    expect(isWalkable(map, 4, 4)).toBe(true);
  });
});

describe('starting layout', () => {
  const map = generateStartingLayout();
  const all = Object.values(map.structures);

  it('has exactly one farmhouse and one stand', () => {
    expect(all.filter((s) => s.kind === 'farmhouse')).toHaveLength(1);
    expect(all.filter((s) => s.kind === 'stand')).toHaveLength(1);
  });

  it('puts the stand on the road (bottom) edge', () => {
    const stand = all.find((s) => s.kind === 'stand')!;
    expect(stand.y + stand.h).toBe(map.height);
  });

  it('farmhouse tiles are not walkable', () => {
    const house = all.find((s) => s.kind === 'farmhouse')!;
    expect(isWalkable(map, house.x, house.y)).toBe(false);
    expect(getStructureAt(map, house.x + 1, house.y + 1)?.kind).toBe('farmhouse');
  });

  it('has a continuous dirt path from the farmhouse to the stand', () => {
    const house = all.find((s) => s.kind === 'farmhouse')!;
    const stand = all.find((s) => s.kind === 'stand')!;
    const start = doorTile(house);
    expect(getTerrain(map, start.x, start.y)).toBe(Terrain.Path);

    const reached = floodPath(map, start.x, start.y);
    const touchesStand = [...reached].some((key) => {
      const [x, y] = key.split(',').map(Number) as [number, number];
      return neighbours(x, y).some(([nx, ny]) => getStructureAt(map, nx, ny)?.id === stand.id);
    });
    expect(touchesStand).toBe(true);
  });
});

function neighbours(x: number, y: number): [number, number][] {
  return [
    [x + 1, y],
    [x - 1, y],
    [x, y + 1],
    [x, y - 1],
  ];
}

/** All path tiles 4-connected to (x, y). */
function floodPath(map: FarmMap, x: number, y: number): Set<string> {
  const seen = new Set<string>();
  const stack: [number, number][] = [[x, y]];
  while (stack.length) {
    const [cx, cy] = stack.pop()!;
    const key = `${cx},${cy}`;
    if (seen.has(key) || !inBounds(map, cx, cy) || getTerrain(map, cx, cy) !== Terrain.Path) continue;
    if (getStructureAt(map, cx, cy)) continue;
    seen.add(key);
    stack.push(...neighbours(cx, cy));
  }
  return seen;
}
