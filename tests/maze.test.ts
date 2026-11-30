import { describe, it, expect } from 'vitest';
import { generateMaze, type Maze } from '../src/core/maze';

describe('generateMaze', () => {
  it('is deterministic for the same seed', () => {
    const a = generateMaze({ seed: 42, cols: 10, rows: 8 });
    const b = generateMaze({ seed: 42, cols: 10, rows: 8 });
    expect(a).toEqual(b);
  });

  it('differs across seeds', () => {
    const a = generateMaze({ seed: 1, cols: 10, rows: 8 });
    const b = generateMaze({ seed: 2, cols: 10, rows: 8 });
    expect(a.cells).not.toEqual(b.cells);
  });

  it('produces a fully connected maze (all cells reachable)', () => {
    const m = generateMaze({ seed: 7, cols: 12, rows: 10 });
    const seen = new Set<string>(['0,0']);
    const stack = [[0, 0]];
    while (stack.length) {
      const [x, y] = stack.pop()!;
      const cell = m.cells[y * m.cols + x];
      // neighbors via walls
      const neighbors: Array<[number, number, boolean]> = [
        [x, y - 1, !cell.walls.n],
        [x, y + 1, !cell.walls.s],
        [x - 1, y, !cell.walls.w],
        [x + 1, y, !cell.walls.e],
      ];
      for (const [nx, ny, open] of neighbors) {
        if (!open) continue;
        if (nx < 0 || ny < 0 || nx >= m.cols || ny >= m.rows) continue;
        const key = `${nx},${ny}`;
        if (!seen.has(key)) { seen.add(key); stack.push([nx, ny]); }
      }
    }
    expect(seen.size).toBe(m.cols * m.rows);
  });

  it('has an entrance at (0,0) and exit at (cols-1, rows-1)', () => {
    const m = generateMaze({ seed: 3, cols: 9, rows: 7 });
    expect(m.entrance).toEqual({ x: 0, y: 0 });
    expect(m.exit).toEqual({ x: 8, y: 6 });
  });
});
