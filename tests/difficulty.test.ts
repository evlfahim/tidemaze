import { describe, it, expect } from 'vitest';
import { createEngine } from '../src/core/engine';
import { DIFFICULTY_PRESETS, getPreset, isDifficulty } from '../src/core/difficulty';
import { bestPath, computeHint } from '../src/core/hint';

describe('difficulty presets', () => {
  it('has easy/medium/hard presets with sane values', () => {
    for (const name of ['easy', 'medium', 'hard'] as const) {
      const p = getPreset(name);
      expect(p.riseRate).toBeGreaterThan(0);
      expect(p.currentDensity).toBeGreaterThan(0);
      expect(p.currentStrength).toBeGreaterThan(0);
    }
    expect(DIFFICULTY_PRESETS.easy.riseRate).toBeLessThan(DIFFICULTY_PRESETS.hard.riseRate);
  });

  it('isDifficulty validates', () => {
    expect(isDifficulty('easy')).toBe(true);
    expect(isDifficulty('nope')).toBe(false);
  });

  it('engine applies preset values', () => {
    const e = createEngine({ seed: 1, cols: 8, rows: 8, difficulty: 'hard' });
    const s = e.snapshot();
    expect(s.difficulty).toBe('hard');
    expect(s.water.riseRate).toBeCloseTo(DIFFICULTY_PRESETS.hard.riseRate);
    expect(s.pushThreshold).toBeCloseTo(DIFFICULTY_PRESETS.hard.pushThreshold);
  });

  it('explicit options override preset', () => {
    const e = createEngine({ seed: 1, cols: 8, rows: 8, difficulty: 'easy', riseRate: 0.5 });
    expect(e.snapshot().water.riseRate).toBeCloseTo(0.5);
  });
});

describe('best-path hint', () => {
  it('finds a path to the exit', () => {
    const e = createEngine({ seed: 7, cols: 10, rows: 10 });
    const s = e.snapshot();
    expect(s.hint.reachable).toBe(true);
    expect(s.hint.path.length).toBeGreaterThan(0);
  });

  it('hint reports reroute when path changes', () => {
    const e = createEngine({ seed: 7, cols: 10, rows: 10, riseRate: 5 });
    e.hint();
    e.step(0.5); // water rises, path may change
    const h2 = e.hint();
    expect(h2.path).toBeDefined();
    expect(typeof h2.reroute).toBe('boolean');
  });

  it('bestPath returns reachable path with cost', () => {
    const e = createEngine({ seed: 3, cols: 8, rows: 8 });
    const s = e.snapshot();
    const r = bestPath(s.maze, s.water, s.currents, s.player);
    expect(r.reachable).toBe(true);
    expect(r.cost).toBeGreaterThan(0);
  });

  it('computeHint flags reroute vs previous path', () => {
    const e = createEngine({ seed: 3, cols: 8, rows: 8 });
    const s = e.snapshot();
    const h = computeHint(s.maze, s.water, s.currents, s.player, ['n', 'n']);
    expect(h.reroute).toBe(true);
  });
});
