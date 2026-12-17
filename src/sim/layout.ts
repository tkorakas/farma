import { placeBed } from './beds';
import { createInventory } from './inventory';
import { createMap, placeStructure, setTerrain, Terrain, type FarmMap, type Structure } from './map';
import { FARMHOUSE_SLOTS } from './tuning';

/**
 * The fixed starting farm: a farmhouse in the upper-left area, a roadside stand on the
 * bottom edge (where the public road runs), a dirt path connecting the two, and two untilled
 * beds on grass just east of the farmhouse.
 */
export function generateStartingLayout(): FarmMap {
  const map = createMap();

  const house = placeStructure(map, 'farmhouse', 8, 6, 4, 3)!;
  house.inventory = createInventory(FARMHOUSE_SLOTS);
  // Stand sits on the bottom edge of the farm, next to the road.
  const stand = placeStructure(map, 'stand', 24, map.height - 2, 3, 2)!;

  // Path: from the tile below the farmhouse door, down, then across to the tile left of the stand.
  const start = doorTile(house);
  const end = { x: stand.x - 1, y: stand.y + stand.h - 1 };
  for (let y = start.y; y <= end.y; y++) setTerrain(map, start.x, y, Terrain.Path);
  for (let x = start.x; x <= end.x; x++) setTerrain(map, x, end.y, Terrain.Path);

  placeBed(map, 13, 7, 3, 2);
  placeBed(map, 13, 11, 4, 3);

  return map;
}

/** The tile directly below the middle of a structure's bottom edge. */
export function doorTile(s: Structure): { x: number; y: number } {
  return { x: s.x + Math.floor(s.w / 2), y: s.y + s.h };
}
