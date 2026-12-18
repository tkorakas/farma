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
  removeStructure,
  setTerrain,
  STRUCTURE_NAMES,
  Terrain,
  TERRAIN_NAMES,
  isTerrain,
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

  it('removeStructure frees the footprint and leaves walkable grass', () => {
    const map = createMap();
    const other = placeStructure(map, 'stand', 6, 2, 1, 1)!;
    const bed = placeStructure(map, 'bed', 2, 2, 3, 2, false)!;
    removeStructure(map, bed.id);
    expect(map.structures[bed.id]).toBeUndefined();
    for (let y = 2; y < 4; y++) {
      for (let x = 2; x < 5; x++) {
        expect(getStructureAt(map, x, y)).toBeNull();
        expect(getTerrain(map, x, y)).toBe(Terrain.Grass);
        expect(isWalkable(map, x, y)).toBe(true);
      }
    }
    expect(getStructureAt(map, 6, 2)?.id).toBe(other.id);
    removeStructure(map, 999); // unknown id: no-op
    expect(Object.keys(map.structures)).toEqual([String(other.id)]);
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

  it('yard is walkable; a fence blocks and a gate lets through', () => {
    const map = createMap();
    setTerrain(map, 1, 1, Terrain.Yard);
    placeStructure(map, 'fence', 2, 1, 1, 1);
    placeStructure(map, 'gate', 3, 1, 1, 1, false);
    expect(isWalkable(map, 1, 1)).toBe(true);
    expect(isWalkable(map, 2, 1)).toBe(false);
    expect(isWalkable(map, 3, 1)).toBe(true);
  });

  it('names the yard, fence and gate', () => {
    expect(TERRAIN_NAMES[Terrain.Yard]).toBe('Yard');
    expect(STRUCTURE_NAMES.fence).toBe('Fence');
    expect(STRUCTURE_NAMES.gate).toBe('Gate');
  });

  it('knows which terrain bytes are valid', () => {
    expect(isTerrain(Terrain.Yard)).toBe(true);
    expect(isTerrain(7)).toBe(false);
  });
});

describe('starting layout', () => {
  const map = generateStartingLayout();
  const all = Object.values(map.structures);

  it('has exactly one farmhouse, one stand and one gate', () => {
    expect(all.filter((s) => s.kind === 'farmhouse')).toHaveLength(1);
    expect(all.filter((s) => s.kind === 'stand')).toHaveLength(1);
    expect(all.filter((s) => s.kind === 'gate')).toHaveLength(1);
  });

  it('puts the stand just inside the bottom fence, next to the gate', () => {
    const stand = all.find((s) => s.kind === 'stand')!;
    const gate = all.find((s) => s.kind === 'gate')!;
    expect(stand.y + stand.h).toBe(map.height - 1);
    expect(gate).toMatchObject({ x: stand.x - 1, y: map.height - 1, solid: false });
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
    const gate = all.find((s) => s.kind === 'gate')!;
    expect(reached.has(`${gate.x},${gate.y}`)).toBe(true);
  });

  it('surrounds the farmhouse with yard, the door tile being path', () => {
    const house = all.find((s) => s.kind === 'farmhouse')!;
    const door = doorTile(house);
    for (let y = house.y - 1; y <= house.y + house.h; y++) {
      for (let x = house.x - 1; x <= house.x + house.w; x++) {
        if (getStructureAt(map, x, y)?.id === house.id) continue;
        if (x === door.x && y === door.y) expect(getTerrain(map, x, y)).toBe(Terrain.Path);
        else expect(getTerrain(map, x, y)).toBe(Terrain.Yard);
      }
    }
    expect(all.filter((s) => s.kind === 'fence').every((f) => f.x === 0 || f.y === 0 || f.x === 39 || f.y === 29)).toBe(true);
  });

  it('fences the whole outer ring except the gate', () => {
    for (let y = 0; y < map.height; y++) {
      for (let x = 0; x < map.width; x++) {
        const edge = x === 0 || y === 0 || x === map.width - 1 || y === map.height - 1;
        const kind = getStructureAt(map, x, y)?.kind;
        if (edge) expect(kind === 'fence' || kind === 'gate', `(${x},${y})`).toBe(true);
      }
    }
    // Without the gate, nobody walks out.
    const house = all.find((s) => s.kind === 'farmhouse')!;
    const door = doorTile(house);
    const inside = floodWalkable(map, door.x, door.y, (x, y) => getStructureAt(map, x, y)?.kind !== 'gate');
    for (const key of inside) {
      const [x, y] = key.split(',').map(Number) as [number, number];
      expect(x > 0 && y > 0 && x < map.width - 1 && y < map.height - 1).toBe(true);
    }
  });

  it('places both starting beds east of the yard, reachable from the door', () => {
    const house = all.find((s) => s.kind === 'farmhouse')!;
    const door = doorTile(house);
    const reach = floodWalkable(map, door.x, door.y, () => true);
    const startBeds = all.filter((s) => s.kind === 'bed');
    expect(startBeds).toHaveLength(2);
    for (const bed of startBeds) {
      expect(bed.x).toBeGreaterThan(house.x + house.w);
      expect(reach.has(`${bed.x},${bed.y}`)).toBe(true);
    }
  });
});

/** All walkable tiles 4-connected to (x, y), entering only tiles `allow` accepts. */
function floodWalkable(map: FarmMap, x: number, y: number, allow: (x: number, y: number) => boolean): Set<string> {
  const seen = new Set<string>();
  const stack: [number, number][] = [[x, y]];
  while (stack.length) {
    const [cx, cy] = stack.pop()!;
    const key = `${cx},${cy}`;
    if (seen.has(key) || !isWalkable(map, cx, cy) || !allow(cx, cy)) continue;
    seen.add(key);
    stack.push(...neighbours(cx, cy));
  }
  return seen;
}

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
    const s = getStructureAt(map, cx, cy);
    if (s && s.kind !== 'gate') continue;
    seen.add(key);
    stack.push(...neighbours(cx, cy));
  }
  return seen;
}
