export interface MazeCell {
  walls: { n: boolean; s: boolean; e: boolean; w: boolean };
}

export interface Maze {
  cols: number;
  rows: number;
  cells: MazeCell[];
  entrance: { x: number; y: number };
  exit: { x: number; y: number };
  seed: number;
}

export interface MazeOptions {
  seed: number;
  cols: number;
  rows: number;
}

// Deterministic PRNG (mulberry32)
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateMaze(opts: MazeOptions): Maze {
  const { cols, rows, seed } = opts;
  if (cols < 2 || rows < 2) throw new Error('maze needs at least 2x2 cells');
  const rand = mulberry32(seed);
  const cells: MazeCell[] = [];
  for (let i = 0; i < cols * rows; i++) {
    cells.push({ walls: { n: true, s: true, e: true, w: true } });
  }
  const idx = (x: number, y: number) => y * cols + x;
  const visited = new Array(cols * rows).fill(false);
  const stack: Array<[number, number]> = [[0, 0]];
  visited[0] = true;
  while (stack.length) {
    const [cx, cy] = stack[stack.length - 1];
    const neighbors: Array<[number, number, 'n' | 's' | 'e' | 'w']> = [];
    if (cy > 0 && !visited[idx(cx, cy - 1)]) neighbors.push([cx, cy - 1, 'n']);
    if (cy < rows - 1 && !visited[idx(cx, cy + 1)]) neighbors.push([cx, cy + 1, 's']);
    if (cx < cols - 1 && !visited[idx(cx + 1, cy)]) neighbors.push([cx + 1, cy, 'e']);
    if (cx > 0 && !visited[idx(cx - 1, cy)]) neighbors.push([cx - 1, cy, 'w']);
    if (!neighbors.length) { stack.pop(); continue; }
    const [nx, ny, dir] = neighbors[Math.floor(rand() * neighbors.length)];
    const c = cells[idx(cx, cy)].walls;
    const n = cells[idx(nx, ny)].walls;
    if (dir === 'n') { c.n = false; n.s = false; }
    if (dir === 's') { c.s = false; n.n = false; }
    if (dir === 'e') { c.e = false; n.w = false; }
    if (dir === 'w') { c.w = false; n.e = false; }
    visited[idx(nx, ny)] = true;
    stack.push([nx, ny]);
  }
  return {
    cols, rows, cells, seed,
    entrance: { x: 0, y: 0 },
    exit: { x: cols - 1, y: rows - 1 },
  };
}

export function cellIndex(m: Maze, x: number, y: number): number {
  return y * m.cols + x;
}

export function isOpen(m: Maze, x: number, y: number, dir: 'n' | 's' | 'e' | 'w'): boolean {
  if (x < 0 || y < 0 || x >= m.cols || y >= m.rows) return false;
  return !m.cells[cellIndex(m, x, y)].walls[dir];
}
