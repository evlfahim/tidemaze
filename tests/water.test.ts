import { describe, it, expect } from 'vitest';
import { createWater, stepWater, resetWater, isFlooded, isTraversable, cellWaterFraction } from '../src/core/water';

describe('water', () => {
  it('rises over time and caps at maxLevel', () => {
    let w = createWater({ rows: 10, riseRate: 0.5 });
    w = stepWater(w, 2);
    expect(w.level).toBeCloseTo(1.0);
    w = stepWater(w, 100);
    expect(w.level).toBe(10);
  });

  it('floods bottom rows first', () => {
    const w = createWater({ rows: 5, initialLevel: 2 });
    expect(isFlooded(w, 0, 4)).toBe(true);
    expect(isFlooded(w, 0, 3)).toBe(true);
    expect(isFlooded(w, 0, 2)).toBe(false);
  });

  it('isTraversable excludes flooded and out-of-range rows', () => {
    const w = createWater({ rows: 4, initialLevel: 1.5 });
    expect(isTraversable(w, 0, 3)).toBe(false);
    expect(isTraversable(w, 0, 2)).toBe(false); // partially flooded (0.5)
  });

  it('resetWater restores initial level', () => {
    let w = createWater({ rows: 6, riseRate: 1 });
    w = stepWater(w, 3);
    const r = resetWater(w, 0.5);
    expect(r.level).toBe(0.5);
  });

  it('cellWaterFraction is partial at the surface row', () => {
    const w = createWater({ rows: 5, initialLevel: 2.5 });
    // surface = 2.5; row 2 is partially flooded (0.5)
    expect(cellWaterFraction(w, 2)).toBeCloseTo(0.5);
    expect(cellWaterFraction(w, 4)).toBe(1);
    expect(cellWaterFraction(w, 1)).toBe(0);
  });
});
