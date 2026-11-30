import { describe, it, expect } from 'vitest';
import { createEngine, restoreEngine } from '../src/core/engine';

describe('engine', () => {
  it('starts at entrance with zero time/score', () => {
    const e = createEngine({ seed: 1, cols: 8, rows: 8 });
    const s = e.snapshot();
    expect(s.player).toEqual({ x: 0, y: 0 });
    expect(s.time).toBe(0);
    expect(s.score).toBe(0);
    expect(s.status).toBe('playing');
  });

  it('is deterministic for the same seed', () => {
    const a = createEngine({ seed: 5, cols: 8, rows: 8 });
    const b = createEngine({ seed: 5, cols: 8, rows: 8 });
    a.step(0.5); b.step(0.5);
    a.setInput('e'); b.setInput('e');
    expect(a.snapshot()).toEqual(b.snapshot());
  });

  it('emits move events and increments score/moves', () => {
    const e = createEngine({ seed: 2, cols: 8, rows: 8 });
    const events = e.setInput('e');
    // entrance may have a wall east; try all dirs until a move happens
    if (!events.some(ev => ev.type === 'move')) {
      for (const d of ['s', 'n', 'w'] as const) {
        const ev = e.setInput(d);
        if (ev.some(x => x.type === 'move')) break;
      }
    }
    const s = e.snapshot();
    expect(s.moves).toBeGreaterThan(0);
    expect(s.score).toBeGreaterThan(0);
  });

  it('water rises over time and can flood the player', () => {
    const e = createEngine({ seed: 3, cols: 6, rows: 6, riseRate: 10 });
    for (let i = 0; i < 10; i++) e.step(1);
    const s = e.snapshot();
    expect(s.water.level).toBeGreaterThan(0);
  });

  it('restart resets state', () => {
    const e = createEngine({ seed: 4, cols: 8, rows: 8 });
    e.step(1);
    e.setInput('e');
    e.restart();
    const s = e.snapshot();
    expect(s.time).toBe(0);
    expect(s.score).toBe(0);
    expect(s.player).toEqual({ x: 0, y: 0 });
    expect(s.status).toBe('playing');
  });

  it('snapshot/restore round-trips state', () => {
    const e = createEngine({ seed: 9, cols: 8, rows: 8 });
    e.step(0.7);
    e.setInput('s');
    const snap = e.snapshot();
    const e2 = restoreEngine(snap);
    expect(e2.snapshot()).toEqual(snap);
  });

  it('subscribe notifies listeners', () => {
    const e = createEngine({ seed: 1, cols: 8, rows: 8 });
    let count = 0;
    e.subscribe(() => count++);
    e.step(0.1);
    e.setInput('e');
    expect(count).toBeGreaterThan(0);
  });
});

describe('restart semantics', () => {
  it('emits a single restart event and resets deaths/score/time/moves', () => {
    const e = createEngine({ seed: 7, cols: 8, rows: 8, riseRate: 10 });
    for (let i = 0; i < 20; i++) e.step(1); // flood player -> lost, deaths=1
    const before = e.snapshot();
    expect(before.deaths).toBeGreaterThan(0);
    const events = e.restart();
    expect(events).toHaveLength(1);
    expect(events[0].type).toBe('restart');
    const s = e.snapshot();
    expect(s.deaths).toBe(0);
    expect(s.score).toBe(0);
    expect(s.time).toBe(0);
    expect(s.moves).toBe(0);
    expect(s.status).toBe('playing');
    expect(s.player).toEqual({ x: 0, y: 0 });
  });

  it('restart event is delivered to subscribers', () => {
    const e = createEngine({ seed: 1, cols: 8, rows: 8 });
    const seen: string[] = [];
    e.subscribe(ev => seen.push(ev.type));
    e.restart();
    expect(seen).toContain('restart');
  });
});
