// Directional current fields: each cell has a direction and strength.
// Currents alter movement cost (and can push the player).

import { mulberry32 } from './maze.js';

export type CurrentDir = 'n' | 's' | 'e' | 'w' | 'none';

export interface CurrentCell {
  dir: CurrentDir;
  strength: number; // 0..1
}

export interface Currents {
  cols: number;
  rows: number;
  cells: CurrentCell[];
  seed: number;
}

export interface CurrentsOptions {
  cols: number;
  rows: number;
  seed: number;
  density?: number;   // fraction of cells with a current, default 0.4
  strength?: number;  // base strength 0..1, default 0.6
}

export function generateCurrents(opts: CurrentsOptions): Currents {
  const { cols, rows, seed } = opts;
  if (cols < 1 || rows < 1) throw new Error('currents need at least 1x1 cells');
  const density = opts.density ?? 0.4;
  const base = opts.strength ?? 0.6;
  const rand = mulberry32((seed ^ 0x9e3779b9) >>> 0);
  const dirs: CurrentDir[] = ['n', 's', 'e', 'w'];
  const cells: CurrentCell[] = [];
  for (let i = 0; i < cols * rows; i++) {
    if (rand() < density) {
      const dir = dirs[Math.floor(rand() * 4)];
      const strength = Math.min(1, base * (0.5 + rand() * 0.5));
      cells.push({ dir, strength });
    } else {
      cells.push({ dir: 'none', strength: 0 });
    }
  }
  return { cols, rows, cells, seed };
}

export function currentAt(c: Currents, x: number, y: number): CurrentCell {
  if (x < 0 || y < 0 || x >= c.cols || y >= c.rows) return { dir: 'none', strength: 0 };
  return c.cells[y * c.cols + x];
}

// Movement cost multiplier for entering a cell from direction `from`
// (the direction the player is moving toward, e.g. 'e' means moving east).
// Moving with the current is cheaper; against it is more expensive.
export function movementCost(c: Currents, x: number, y: number, dir: 'n' | 's' | 'e' | 'w'): number {
  const cur = currentAt(c, x, y);
  if (cur.dir === 'none' || cur.strength <= 0) return 1;
  const dot =
    (cur.dir === 'e' && dir === 'e') || (cur.dir === 'w' && dir === 'w') ||
    (cur.dir === 'n' && dir === 'n') || (cur.dir === 's' && dir === 's') ? 1 :
    (cur.dir === 'e' && dir === 'w') || (cur.dir === 'w' && dir === 'e') ||
    (cur.dir === 'n' && dir === 's') || (cur.dir === 's' && dir === 'n') ? -1 : 0;
  if (dot === 1) return Math.max(0.25, 1 - 0.5 * cur.strength);
  if (dot === -1) return 1 + 0.75 * cur.strength;
  return 1 + 0.25 * cur.strength; // perpendicular
}

// Direction the current pushes the player when standing in a cell.
// Returns the current direction or null if none.
export function pushDirection(c: Currents, x: number, y: number): 'n' | 's' | 'e' | 'w' | null {
  const cur = currentAt(c, x, y);
  return cur.dir === 'none' ? null : cur.dir;
}
