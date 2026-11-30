// Deterministic seeded replay: record commands, replay them into a fresh engine.

import { createEngine, type Engine, type EngineOptions, type Dir } from './engine.js';
import type { Difficulty } from './difficulty.js';

export type ReplayCommand =
  | { t: 'step'; dt: number }
  | { t: 'input'; dir: Dir }
  | { t: 'restart' };

export interface Replay {
  seed: number;
  cols: number;
  rows: number;
  riseRate?: number;
  maxLevel?: number;
  currentDensity?: number;
  currentStrength?: number;
  pushThreshold?: number;
  difficulty?: Difficulty;
  commands: ReplayCommand[];
}

export function createReplay(opts: EngineOptions, commands: ReplayCommand[] = []): Replay {
  return {
    seed: opts.seed,
    cols: opts.cols,
    rows: opts.rows,
    riseRate: opts.riseRate,
    maxLevel: opts.maxLevel,
    currentDensity: opts.currentDensity,
    currentStrength: opts.currentStrength,
    pushThreshold: opts.pushThreshold,
    difficulty: opts.difficulty,
    commands: [...commands],
  };
}

export function replay(r: Replay): Engine {
  const engine = createEngine({
    seed: r.seed,
    cols: r.cols,
    rows: r.rows,
    riseRate: r.riseRate,
    maxLevel: r.maxLevel,
    currentDensity: r.currentDensity,
    currentStrength: r.currentStrength,
    pushThreshold: r.pushThreshold,
    difficulty: r.difficulty,
  });
  for (const cmd of r.commands) {
    if (cmd.t === 'step') engine.step(cmd.dt);
    else if (cmd.t === 'input') engine.setInput(cmd.dir);
    else engine.restart();
  }
  return engine;
}

// Convenience: run a replay and return the final snapshot.
export function replaySnapshot(r: Replay) {
  return replay(r).snapshot();
}
