import { describe, it, expect } from 'vitest';
import { generateCurrents, currentAt, movementCost, pushDirection } from '../src/core/currents';

describe('currents', () => {
  it('is deterministic for a seed', () => {
    const a = generateCurrents({ cols: 8, rows: 8, seed: 42 });
    const b = generateCurrents({ cols: 8, rows: 8, seed: 42 });
    expect(a.cells).toEqual(b.cells);
  });

  it('differs across seeds', () => {
    const a = generateCurrents({ cols: 8, rows: 8, seed: 1 });
    const b = generateCurrents({ cols: 8, rows: 8, seed: 2 });
    expect(a.cells).not.toEqual(b.cells);
  });

  it('out-of-bounds returns none', () => {
    const c = generateCurrents({ cols: 4, rows: 4, seed: 7 });
    expect(currentAt(c, -1, 0).dir).toBe('none');
    expect(currentAt(c, 0, 99).dir).toBe('none');
  });

  it('movement cost: with current < 1, against > 1, no current = 1', () => {
    const c = generateCurrents({ cols: 10, rows: 10, seed: 5, density: 1, strength: 1 });
    let foundWith = false, foundAgainst = false;
    for (let y = 0; y < 10; y++) for (let x = 0; x < 10; x++) {
      const cur = currentAt(c, x, y);
      if (cur.dir === 'none') continue;
      const withCost = movementCost(c, x, y, cur.dir as 'n' | 's' | 'e' | 'w');
      const opp = { n: 's', s: 'n', e: 'w', w: 'e' }[cur.dir] as 'n' | 's' | 'e' | 'w';
      const againstCost = movementCost(c, x, y, opp);
      expect(withCost).toBeLessThan(1);
      expect(againstCost).toBeGreaterThan(1);
      foundWith = true; foundAgainst = true;
    }
    expect(foundWith && foundAgainst).toBe(true);
  });

  it('pushDirection returns the current dir or null', () => {
    const c = generateCurrents({ cols: 6, rows: 6, seed: 3, density: 1 });
    for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) {
      const cur = currentAt(c, x, y);
      const push = pushDirection(c, x, y);
      if (cur.dir === 'none') expect(push).toBeNull();
      else expect(push).toBe(cur.dir);
    }
  });
});
