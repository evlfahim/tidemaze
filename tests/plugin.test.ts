// Tiny consumer test: verifies the plugin entry point imports and works.
import { describe, it, expect } from 'vitest';
import { createEngine, replaySnapshot, createReplay, type EngineSnapshot } from '../src/core/index';

describe('plugin entry point', () => {
  it('exports createEngine and types', () => {
    const engine = createEngine({ seed: 42, cols: 8, rows: 8 });
    const snap: EngineSnapshot = engine.snapshot();
    expect(snap.seed).toBe(42);
    expect(snap.cols).toBe(8);
    expect(snap.status).toBe('playing');
  });

  it('runs a deterministic replay through the plugin API', () => {
    const r = createReplay({ seed: 7, cols: 6, rows: 6 }, [
      { t: 'step', dt: 0.5 },
      { t: 'input', dir: 'e' },
      { t: 'step', dt: 0.5 },
    ]);
    const a = replaySnapshot(r);
    const b = replaySnapshot(r);
    expect(a.time).toBe(b.time);
    expect(a.score).toBe(b.score);
    expect(a.player).toEqual(b.player);
  });
});
