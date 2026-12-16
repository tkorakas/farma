import { inBounds, isWalkable, type FarmMap, type TilePos } from './map';

/** Fixed neighbour order (right, left, down, up) so equal-cost paths are always chosen the same way. */
const DIRS: readonly [number, number][] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

interface Node {
  f: number;
  h: number;
  seq: number;
  index: number;
}

/** Min-heap ordered by f, then h, then insertion order: a total order, so results are deterministic. */
class Heap {
  private items: Node[] = [];
  get size(): number {
    return this.items.length;
  }
  private less(a: Node, b: Node): boolean {
    return a.f !== b.f ? a.f < b.f : a.h !== b.h ? a.h < b.h : a.seq < b.seq;
  }
  push(n: Node): void {
    const items = this.items;
    items.push(n);
    let i = items.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (!this.less(items[i]!, items[p]!)) break;
      [items[i], items[p]] = [items[p]!, items[i]!];
      i = p;
    }
  }
  pop(): Node {
    const items = this.items;
    const top = items[0]!;
    const last = items.pop()!;
    if (items.length) {
      items[0] = last;
      let i = 0;
      for (;;) {
        const l = i * 2 + 1;
        const r = l + 1;
        let m = i;
        if (l < items.length && this.less(items[l]!, items[m]!)) m = l;
        if (r < items.length && this.less(items[r]!, items[m]!)) m = r;
        if (m === i) break;
        [items[i], items[m]] = [items[m]!, items[i]!];
        i = m;
      }
    }
    return top;
  }
}

/**
 * Shortest 4-neighbour path over walkable tiles from `from` to the nearest of `goals` (A*, Manhattan).
 * Returns the tiles to step onto in order, excluding `from` (empty if `from` is already a goal),
 * or null if no goal can be reached. Unwalkable goals are ignored.
 */
export function findPath(map: FarmMap, from: TilePos, goals: readonly TilePos[]): TilePos[] | null {
  const targets = goals.filter((g) => isWalkable(map, g.x, g.y));
  if (!targets.length || !inBounds(map, from.x, from.y)) return null;

  const w = map.width;
  const isGoal = new Uint8Array(w * map.height);
  for (const g of targets) isGoal[g.y * w + g.x] = 1;
  const heuristic = (x: number, y: number) => {
    let best = Infinity;
    for (const g of targets) best = Math.min(best, Math.abs(g.x - x) + Math.abs(g.y - y));
    return best;
  };

  const cost = new Int32Array(w * map.height).fill(-1);
  const parent = new Int32Array(w * map.height).fill(-1);
  const closed = new Uint8Array(w * map.height);
  const start = from.y * w + from.x;
  cost[start] = 0;
  const open = new Heap();
  let seq = 0;
  const h0 = heuristic(from.x, from.y);
  open.push({ f: h0, h: h0, seq: seq++, index: start });

  while (open.size) {
    const { index } = open.pop();
    if (closed[index]) continue;
    closed[index] = 1;
    if (isGoal[index]) return reconstruct(parent, index, start, w);
    const x = index % w;
    const y = (index - x) / w;
    for (const [dx, dy] of DIRS) {
      const nx = x + dx;
      const ny = y + dy;
      if (!isWalkable(map, nx, ny)) continue;
      const ni = ny * w + nx;
      const g = cost[index]! + 1;
      if (closed[ni] || (cost[ni] !== -1 && cost[ni]! <= g)) continue;
      cost[ni] = g;
      parent[ni] = index;
      const h = heuristic(nx, ny);
      open.push({ f: g + h, h, seq: seq++, index: ni });
    }
  }
  return null;
}

function reconstruct(parent: Int32Array, end: number, start: number, w: number): TilePos[] {
  const path: TilePos[] = [];
  for (let i = end; i !== start; i = parent[i]!) path.push({ x: i % w, y: Math.floor(i / w) });
  return path.reverse();
}
