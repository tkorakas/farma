import { describe, expect, it } from 'vitest';
import { doorTile, generateStartingLayout } from './layout';
import { createMap, isWalkable, placeStructure, type FarmMap, type TilePos } from './map';
import { findPath } from './pathfinding';

/** Reference shortest distance by plain BFS. */
function bfsDistance(map: FarmMap, from: TilePos, to: TilePos): number | null {
  const seen = new Set([`${from.x},${from.y}`]);
  let frontier = [from];
  for (let d = 0; frontier.length; d++) {
    const next: TilePos[] = [];
    for (const p of frontier) {
      if (p.x === to.x && p.y === to.y) return d;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const n = { x: p.x + dx, y: p.y + dy };
        const key = `${n.x},${n.y}`;
        if (!seen.has(key) && isWalkable(map, n.x, n.y)) {
          seen.add(key);
          next.push(n);
        }
      }
    }
    frontier = next;
  }
  return null;
}

function assertValidPath(map: FarmMap, from: TilePos, path: TilePos[]): void {
  let prev = from;
  for (const p of path) {
    expect(Math.abs(p.x - prev.x) + Math.abs(p.y - prev.y)).toBe(1);
    expect(isWalkable(map, p.x, p.y)).toBe(true);
    prev = p;
  }
}

describe('findPath', () => {
  const map = generateStartingLayout();
  const house = Object.values(map.structures).find((s) => s.kind === 'farmhouse')!;
  const door = doorTile(house);

  it('walks around the farmhouse along a shortest path', () => {
    const behind = { x: door.x, y: house.y - 1 }; // directly behind the house
    const path = findPath(map, door, [behind])!;
    expect(path).not.toBeNull();
    assertValidPath(map, door, path);
    expect(path.at(-1)).toEqual(behind);
    expect(path.length).toBe(bfsDistance(map, door, behind));
    expect(path.length).toBe(8);
  });

  it('goes to the nearest of several goals', () => {
    const path = findPath(map, door, [{ x: 30, y: 2 }, { x: door.x + 2, y: door.y }])!;
    expect(path).toHaveLength(2);
    expect(path.at(-1)).toEqual({ x: door.x + 2, y: door.y });
  });

  it('returns an empty path when already on a goal', () => {
    expect(findPath(map, door, [door])).toEqual([]);
  });

  it('returns null for an unreachable goal', () => {
    const m = createMap();
    // Wall off (5,5) with solid structures on all four sides.
    placeStructure(m, 'farmhouse', 4, 4, 3, 1);
    placeStructure(m, 'farmhouse', 4, 6, 3, 1);
    placeStructure(m, 'farmhouse', 4, 5, 1, 1);
    placeStructure(m, 'farmhouse', 6, 5, 1, 1);
    expect(findPath(m, { x: 0, y: 0 }, [{ x: 5, y: 5 }])).toBeNull();
    expect(findPath(m, { x: 0, y: 0 }, [{ x: 4, y: 4 }])).toBeNull(); // goal itself not walkable
  });

  it('gives the same path for the same inputs', () => {
    const goal = [{ x: 30, y: 20 }];
    const a = findPath(map, door, goal);
    const b = findPath(generateStartingLayout(), door, goal);
    expect(a).toEqual(b);
    expect(a!.length).toBe(bfsDistance(map, door, goal[0]!));
  });
});
