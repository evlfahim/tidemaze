// Live best-path hint: Dijkstra over the maze avoiding flooded cells,
// using current-aware movement cost. Reroute detection compares the
// current best path to the previous one.

import { isOpen, type Maze } from './maze.js';
import { isFlooded, type WaterState } from './water.js';
import { movementCost, type Currents } from './currents.js';
import type { Dir } from './engine.js';

export interface Hint {
  path: Dir[];          // directions from player to exit
  length: number;       // number of steps
  cost: number;         // total movement cost
  reachable: boolean;
  reroute: boolean;     // true when the path changed since the last hint
}

const DIRS: Record<Dir, { dx: number; dy: number }> = {
  n: { dx: 0, dy: -1 },
  s: { dx: 0, dy: 1 },
  e: { dx: 1, dy: 0 },
  w: { dx: -1, dy: 0 },
};

export function bestPath(
  maze: Maze,
  water: WaterState,
  currents: Currents,
  from: { x: number; y: number },
): { path: Dir[]; cost: number; reachable: boolean } {
  const { cols, rows } = maze;
  const exit = maze.exit;
  const key = (x: number, y: number) => y * cols + x;
  const dist = new Map<number, number>();
  const prev = new Map<number, { x: number; y: number; dir: Dir }>();
  const visited = new Set<number>();
  const start = key(from.x, from.y);
  dist.set(start, 0);

  // simple priority queue (maze is small)
  const pq: Array<{ k: number; d: number }> = [{ k: start, d: 0 }];
  while (pq.length) {
    pq.sort((a, b) => a.d - b.d);
    const { k, d } = pq.shift()!;
    if (visited.has(k)) continue;
    visited.add(k);
    const x = k % cols;
    const y = Math.floor(k / cols);
    if (x === exit.x && y === exit.y) break;
    for (const dir of Object.keys(DIRS) as Dir[]) {
      const { dx, dy } = DIRS[dir];
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      if (!isOpen(maze, x, y, dir)) continue;
      if (isFlooded(water, nx, ny)) continue;
      const nk = key(nx, ny);
      const nd = d + movementCost(currents, nx, ny, dir);
      if (nd < (dist.get(nk) ?? Infinity)) {
        dist.set(nk, nd);
        prev.set(nk, { x, y, dir });
        pq.push({ k: nk, d: nd });
      }
    }
  }

  const exitKey = key(exit.x, exit.y);
  if (!dist.has(exitKey)) return { path: [], cost: Infinity, reachable: false };
  const path: Dir[] = [];
  let cur = exitKey;
  while (cur !== start) {
    const p = prev.get(cur);
    if (!p) return { path: [], cost: Infinity, reachable: false };
    path.unshift(p.dir);
    cur = key(p.x, p.y);
  }
  return { path, cost: dist.get(exitKey)!, reachable: true };
}

// Compute a hint, flagging reroute when the path differs from the previous one.
export function computeHint(
  maze: Maze,
  water: WaterState,
  currents: Currents,
  from: { x: number; y: number },
  previousPath: Dir[] | null,
): Hint {
  const { path, cost, reachable } = bestPath(maze, water, currents, from);
  const reroute = previousPath !== null &&
    (previousPath.length !== path.length || previousPath.some((d, i) => d !== path[i]));
  return { path, length: path.length, cost, reachable, reroute };
}
