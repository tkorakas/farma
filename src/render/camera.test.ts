import { describe, expect, it } from 'vitest';
import { clampCamera, fitCamera, MAX_ZOOM, minZoom, panBy, screenToTile, screenToWorld, TILE_SIZE, zoomAt, type Camera } from './camera';

const tiles = { width: 40, height: 30 };
const world = { width: 40 * TILE_SIZE, height: 30 * TILE_SIZE }; // 1280 × 960
const view = { width: 800, height: 600 };

describe('camera clamping', () => {
  it('cannot pan past the top-left corner', () => {
    const cam = panBy({ x: 0, y: 0, zoom: 1 }, 500, 500, view, world); // drag right/down
    expect(cam.x).toBe(0);
    expect(cam.y).toBe(0);
  });

  it('cannot pan past the bottom-right corner', () => {
    const cam = panBy({ x: 0, y: 0, zoom: 1 }, -5000, -5000, view, world);
    expect(cam.x).toBe(world.width - view.width);
    expect(cam.y).toBe(world.height - view.height);
  });

  it('zoom out stops when the whole farm fits', () => {
    let cam: Camera = { x: 100, y: 100, zoom: 1 };
    for (let i = 0; i < 50; i++) cam = zoomAt(cam, 400, 300, 0.8, view, world);
    expect(cam.zoom).toBeCloseTo(minZoom(view, world));
    expect(cam.zoom).toBeCloseTo(0.625); // min(800/1280, 600/960)
    // whole map visible
    expect(cam.x).toBeLessThanOrEqual(0);
    expect(cam.y).toBeLessThanOrEqual(0);
    expect(cam.x + view.width / cam.zoom).toBeGreaterThanOrEqual(world.width - 1e-9);
    expect(cam.y + view.height / cam.zoom).toBeGreaterThanOrEqual(world.height - 1e-9);
  });

  it('zoom in stops at the maximum', () => {
    let cam: Camera = { x: 100, y: 100, zoom: 1 };
    for (let i = 0; i < 50; i++) cam = zoomAt(cam, 400, 300, 1.25, view, world);
    expect(cam.zoom).toBe(MAX_ZOOM);
  });

  it('keeps the map fully inside the view on an axis where the view is larger than the map', () => {
    const wide = { width: 2000, height: 600 };
    const viewWorldW = (z: number) => wide.width / z;
    let cam = clampCamera({ x: 500, y: 0, zoom: 0.1 }, wide, world); // map pushed off the left
    expect(cam.zoom).toBeCloseTo(600 / 960);
    expect(cam.x).toBeCloseTo(0);
    cam = clampCamera({ x: -5000, y: 0, zoom: cam.zoom }, wide, world); // map pushed off the right
    expect(cam.x).toBeCloseTo(world.width - viewWorldW(cam.zoom));
  });

  it('fitCamera centres the whole farm', () => {
    const wide = { width: 2000, height: 600 };
    const cam = fitCamera(wide, world);
    expect(cam.zoom).toBeCloseTo(600 / 960);
    expect(cam.x).toBeCloseTo((world.width - wide.width / cam.zoom) / 2);
    expect(cam.y).toBeCloseTo(0);
  });
});

describe('zoom toward cursor', () => {
  it('keeps the tile under the cursor when the map is narrower than a wide view', () => {
    const wide = { width: 2400, height: 900 };
    const cam = fitCamera(wide, world); // map centred with empty space left and right
    const before = screenToTile(cam, 700, 200, tiles);
    expect(before).not.toBeNull();
    const after = zoomAt(cam, 700, 200, 1.3, wide, world);
    expect(after.zoom).toBeGreaterThan(cam.zoom);
    expect(screenToTile(after, 700, 200, tiles)).toEqual(before);
  });

  it('keeps the tile under the cursor', () => {
    const cam: Camera = { x: 200, y: 150, zoom: 1 };
    const before = screenToWorld(cam, 300, 250);
    const after = zoomAt(cam, 300, 250, 1.5, view, world);
    const point = screenToWorld(after, 300, 250);
    expect(point.x).toBeCloseTo(before.x);
    expect(point.y).toBeCloseTo(before.y);
    expect(screenToTile(after, 300, 250, tiles)).toEqual(screenToTile(cam, 300, 250, tiles));
  });
});

describe('screen-to-tile picking', () => {
  it.each([0.625, 1, 2, 4])('picks correct tiles at zoom %s', (zoom) => {
    const cam: Camera = { x: 64, y: 32, zoom };
    // top-left screen pixel is world (64, 32) → tile (2, 1)
    expect(screenToTile(cam, 0, 0, tiles)).toEqual({ x: 2, y: 1 });
    // centre of tile (5, 7) in screen space
    const sx = ((5 + 0.5) * TILE_SIZE - cam.x) * zoom;
    const sy = ((7 + 0.5) * TILE_SIZE - cam.y) * zoom;
    expect(screenToTile(cam, sx, sy, tiles)).toEqual({ x: 5, y: 7 });
    // just inside the right/bottom edge of tile (5, 7)
    const ex = (6 * TILE_SIZE - cam.x) * zoom - 0.01;
    const ey = (8 * TILE_SIZE - cam.y) * zoom - 0.01;
    expect(screenToTile(cam, ex, ey, tiles)).toEqual({ x: 5, y: 7 });
  });

  it('returns null off the map', () => {
    const cam: Camera = { x: -100, y: -100, zoom: 1 };
    expect(screenToTile(cam, 10, 10, tiles)).toBeNull();
    expect(screenToTile({ x: 0, y: 0, zoom: 1 }, 1280, 5, tiles)).toBeNull();
  });
});

describe('camera margin', () => {
  const view = { width: 800, height: 600 };
  const world = { width: 1280, height: 960, margin: 192 };

  it('pans up to the margin past each edge, and no further', () => {
    let cam = panBy({ x: 0, y: 0, zoom: 1 }, 5000, 5000, view, world); // drag far right/down: view goes up-left
    expect(cam).toMatchObject({ x: -192, y: -192 });
    cam = panBy(cam, -10000, -10000, view, world);
    expect(cam).toMatchObject({ x: 1280 + 192 - 800, y: 960 + 192 - 600 });
  });

  it('minimum zoom still fits the farm, not the farm plus border', () => {
    expect(minZoom(view, world)).toBe(minZoom(view, { width: 1280, height: 960 }));
  });

  it('at minimum zoom the bottom row can be scrolled clear of the bottom edge', () => {
    const z = minZoom(view, world);
    const cam = clampCamera({ x: 0, y: 1e6, zoom: z }, view, world);
    const bottomOnScreen = (960 - cam.y) * z;
    expect(view.height - bottomOnScreen).toBeGreaterThanOrEqual(100); // room for the quick bar
  });
});
