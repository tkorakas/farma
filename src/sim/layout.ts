import { placeBed } from './beds';
import { createInventory } from './inventory';
import { createMap, getStructureAt, placeStructure, setTerrain, Terrain, type FarmMap, type Structure } from './map';
import { FARMHOUSE_SLOTS } from './tuning';

/**
 * The fixed starting farm: a fence on the outermost ring of tiles, a farmhouse in the upper-left
 * area with a ring of yard around it, a roadside stand just inside the bottom fence, a dirt path
 * from the door past the stand to the gate (where the road runs outside), and two untilled beds
 * on grass just east of the yard.
 */
export function generateStartingLayout(): FarmMap {
  const map = createMap();
  const bottom = map.height - 1;

  const house = placeStructure(map, 'farmhouse', 8, 6, 4, 3)!;
  house.inventory = createInventory(FARMHOUSE_SLOTS);
  // Stand sits just inside the bottom fence, next to the gate.
  const stand = placeStructure(map, 'stand', 24, bottom - 2, 3, 2)!;

  // Yard: the ring of tiles around the house. The door tile below it is path.
  for (let y = house.y - 1; y <= house.y + house.h; y++) {
    for (let x = house.x - 1; x <= house.x + house.w; x++) {
      if (!getStructureAt(map, x, y)) setTerrain(map, x, y, Terrain.Yard);
    }
  }

  // Path: from the door tile down, then across to the tile left of the stand, then out through the gate.
  const start = doorTile(house);
  const gate = { x: stand.x - 1, y: bottom };
  for (let y = start.y; y < bottom; y++) setTerrain(map, start.x, y, Terrain.Path);
  for (let x = start.x; x <= gate.x; x++) setTerrain(map, x, bottom - 1, Terrain.Path);
  setTerrain(map, gate.x, gate.y, Terrain.Path);

  // Fence on the outermost ring, with the gate where the path leaves.
  for (let y = 0; y < map.height; y++) {
    for (let x = 0; x < map.width; x++) {
      if (x !== 0 && y !== 0 && x !== map.width - 1 && y !== bottom) continue;
      if (x === gate.x && y === gate.y) placeStructure(map, 'gate', x, y, 1, 1, false);
      else placeStructure(map, 'fence', x, y, 1, 1);
    }
  }

  placeBed(map, 14, 7, 3, 2);
  placeBed(map, 14, 11, 4, 3);

  return map;
}

/** The tile directly below the middle of a structure's bottom edge. */
export function doorTile(s: Structure): { x: number; y: number } {
  return { x: s.x + Math.floor(s.w / 2), y: s.y + s.h };
}
