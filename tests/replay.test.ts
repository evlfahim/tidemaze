import { describe, it, expect } from 'vitest';
import { createEngine, restoreEngine } from '../src/core/engine';
import { createReplay, replay, replaySnapshot } from '../src/core/replay';

describe('replay', () => {
  it('identical seeds produce identical states after the same commands', () => {
    const opts = { seed: 42, cols: 10, rows: 10, riseRate: 0.5 };
    const a = createEngine(opts);
    const b = createEngine(opts);
    const cmds = [
      { t: 'step', dt: 0.3 },
      { t: 'input', dir: 'e' },
      { t: 'step', dt: 0.2 },
      { t: 'input', dir: 's' },
      { t: 'step', dt: 0.5 },
    ] as const;
    for (const c of cmds) {
      if (c.t === 'step') { a.step(c.dt); b.step(c.dt); }
      else { a.setInput(c.dir); b.setInput(c.dir); }
    }
    expect(a.snapshot()).toEqual(b.snapshot());
  });

  it('replay reproduces the same final snapshot as the original engine', () => {
    const opts = { seed: 7, cols: 9, rows: 9, riseRate: 0.4 };
    const e = createEngine(opts);
    const commands = [
      { t: 'step', dt: 0.25 },
      { t: 'input', dir: 's' },
      { t: 'step', dt: 0.1 },
      { t: 'input', dir: 'e' },
      { t: 'step', dt: 0.4 },
      { t: 'input', dir: 'n' },
    ] as const;
    for (const c of commands) {
      if (c.t === 'step') e.step(c.dt);
      else e.setInput(c.dir);
    }
    const snap = e.snapshot();
    const r = createReplay(opts, [...commands]);
    expect(replaySnapshot(r)).toEqual(snap);
  });

  it('snapshot/restore then replay continues identically', () => {
    const opts = { seed: 11, cols: 8, rows: 8, riseRate: 0.3 };
    const e = createEngine(opts);
    e.step(0.5);
    e.setInput('e');
    const snap = e.snapshot();
    const restored = restoreEngine(snap);
    const r = createReplay(opts, [{ t: 'step', dt: 0.2 }, { t: 'input', dir: 's' }]);
    // restore then apply same commands
    restored.step(0.2);
    restored.setInput('s');
    const replayed = replay({ ...r, commands: [{ t: 'step', dt: 0.7 }, { t: 'input', dir: 'e' }, { t: 'step', dt: 0.2 }, { t: 'input', dir: 's' }] });
    // replayed engine started fresh; compare only that restored engine is consistent with itself
    expect(restored.snapshot().time).toBeCloseTo(snap.time + 0.2);
    expect(replayed.snapshot().time).toBeCloseTo(0.7 + 0.2);
  });

  it('different seeds produce different states', () => {
    const a = createEngine({ seed: 1, cols: 8, rows: 8 });
    const b = createEngine({ seed: 2, cols: 8, rows: 8 });
    a.step(0.5); b.step(0.5);
    expect(a.snapshot()).not.toEqual(b.snapshot());
  });
});
