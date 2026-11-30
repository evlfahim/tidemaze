// Engine: composes maze, water, currents, player state and events.
// UI-agnostic: no DOM, no timers — the caller drives step(dt).

import { generateMaze, isOpen, type Maze } from './maze.js';
import { createWater, stepWater, isFlooded, type WaterState } from './water.js';
import { generateCurrents, currentAt, movementCost, pushDirection, type Currents } from './currents.js';
import { getPreset, type Difficulty } from './difficulty.js';
import { computeHint, type Hint } from './hint.js';

export type Dir = 'n' | 's' | 'e' | 'w';
export type EngineStatus = 'playing' | 'won' | 'lost';

export interface EngineOptions {
  seed: number;
  cols: number;
  rows: number;
  riseRate?: number;        // water cells per second
  maxLevel?: number;
  currentDensity?: number;
  currentStrength?: number;
  pushThreshold?: number;   // strength at which a current pushes the player (default 0.5)
  difficulty?: Difficulty;  // preset name; explicit options override preset values
}

export interface PlayerState {
  x: number;
  y: number;
}

export type EngineEventType = 'move' | 'push' | 'blocked' | 'win' | 'lost' | 'flood' | 'restart';

export interface EngineEvent {
  type: EngineEventType;
  x: number;
  y: number;
  dir?: Dir;
  time: number;
}

export interface EngineSnapshot {
  seed: number;
  cols: number;
  rows: number;
  maze: Maze;
  water: WaterState;
  currents: Currents;
  player: PlayerState;
  status: EngineStatus;
  time: number;
  score: number;
  deaths: number;
  moves: number;
  pushThreshold: number;
  difficulty: Difficulty | null;
  hint: Hint;
}

export interface Engine {
  snapshot(): EngineSnapshot;
  hint(): Hint;
  step(dt: number): EngineEvent[];
  setInput(dir: Dir): EngineEvent[];
  restart(): EngineEvent[];
  subscribe(fn: (e: EngineEvent) => void): () => void;
  __restore(snap: EngineSnapshot): void;
}

const DIRS: Record<Dir, { dx: number; dy: number }> = {
  n: { dx: 0, dy: -1 },
  s: { dx: 0, dy: 1 },
  e: { dx: 1, dy: 0 },
  w: { dx: -1, dy: 0 },
};

export function createEngine(opts: EngineOptions): Engine {
  const preset = opts.difficulty ? getPreset(opts.difficulty) : null;
  const riseRate = opts.riseRate ?? preset?.riseRate;
  const currentDensity = opts.currentDensity ?? preset?.currentDensity;
  const currentStrength = opts.currentStrength ?? preset?.currentStrength;
  const pushThreshold = opts.pushThreshold ?? preset?.pushThreshold ?? 0.5;
  const maxLevel = opts.maxLevel ?? preset?.maxLevel;
  const maze = generateMaze({ seed: opts.seed, cols: opts.cols, rows: opts.rows });
  const water = createWater({ rows: opts.rows, riseRate, maxLevel });
  let currents = generateCurrents({
    cols: opts.cols,
    rows: opts.rows,
    seed: opts.seed,
    density: currentDensity,
    strength: currentStrength,
  });

  let player: PlayerState = { ...maze.entrance };
  let status: EngineStatus = 'playing';
  let time = 0;
  let score = 0;
  let deaths = 0;
  let moves = 0;
  let waterState: WaterState = water;
  let prevHintPath: Dir[] | null = null;
  const listeners = new Set<(e: EngineEvent) => void>();

  function peekHint(): Hint {
    return computeHint(maze, waterState, currents, player, prevHintPath);
  }

  function commitHint(): Hint {
    const h = peekHint();
    prevHintPath = h.path;
    return h;
  }


  function emit(e: EngineEvent): EngineEvent {
    for (const fn of listeners) fn(e);
    return e;
  }

  function currentWater(): WaterState { return waterState; }

  function checkEnd(): EngineEvent[] {
    const events: EngineEvent[] = [];
    if (status !== 'playing') return events;
    if (player.x === maze.exit.x && player.y === maze.exit.y) {
      status = 'won';
      events.push(emit({ type: 'win', x: player.x, y: player.y, time }));
      return events;
    }
    if (isFlooded(currentWater(), player.x, player.y)) {
      status = 'lost';
      deaths++;
      events.push(emit({ type: 'lost', x: player.x, y: player.y, time }));
    }
    return events;
  }

  function step(dt: number): EngineEvent[] {
    if (dt < 0) throw new Error('dt must be >= 0');
    const events: EngineEvent[] = [];
    if (status === 'playing') {
      time += dt;
      const prevLevel = waterState.level;
      waterState = stepWater(waterState, dt);
      if (waterState.level > prevLevel) {
        // detect newly flooded player cell
        if (isFlooded(waterState, player.x, player.y) && !isFlooded({ ...waterState, level: prevLevel }, player.x, player.y)) {
          events.push(emit({ type: 'flood', x: player.x, y: player.y, time }));
        }
      }
      events.push(...checkEnd());
      commitHint();
    }
    return events;
  }

  function setInput(dir: Dir): EngineEvent[] {
    const events: EngineEvent[] = [];
    if (status !== 'playing') return events;
    const { dx, dy } = DIRS[dir];
    const nx = player.x + dx;
    const ny = player.y + dy;
    if (nx < 0 || ny < 0 || nx >= maze.cols || ny >= maze.rows || !isOpen(maze, player.x, player.y, dir)) {
      events.push(emit({ type: 'blocked', x: player.x, y: player.y, dir, time }));
      return events;
    }
    if (isFlooded(waterState, nx, ny)) {
      events.push(emit({ type: 'blocked', x: player.x, y: player.y, dir, time }));
      return events;
    }
    const cost = movementCost(currents, nx, ny, dir);
    player = { x: nx, y: ny };
    moves++;
    score += Math.max(1, Math.round(10 / cost));
    events.push(emit({ type: 'move', x: nx, y: ny, dir, time }));

    // current push: strong currents shove the player one cell
    const cur = currentAt(currents, nx, ny);
    if (cur.dir !== 'none' && cur.strength >= pushThreshold) {
      const pushDir = pushDirection(currents, nx, ny);
      if (pushDir) {
        const p = DIRS[pushDir];
        const px = nx + p.dx;
        const py = ny + p.dy;
        if (px >= 0 && py >= 0 && px < maze.cols && py < maze.rows &&
            isOpen(maze, nx, ny, pushDir) && !isFlooded(waterState, px, py)) {
          player = { x: px, y: py };
          events.push(emit({ type: 'push', x: px, y: py, dir: pushDir, time }));
        }
      }
    }

    events.push(...checkEnd());
    commitHint();
    return events;
  }

  function restart(): EngineEvent[] {
    player = { ...maze.entrance };
    status = 'playing';
    time = 0;
    score = 0;
    deaths = 0;
    moves = 0;
    waterState = createWater({ rows: maze.rows, riseRate: water.riseRate, maxLevel: water.maxLevel });
    const events: EngineEvent[] = [];
    events.push(emit({ type: 'restart', x: player.x, y: player.y, time }));
    prevHintPath = null;
    return events;
  }

  function snapshot(): EngineSnapshot {
    return {
      seed: opts.seed,
      cols: maze.cols,
      rows: maze.rows,
      maze,
      water: { ...waterState },
      currents,
      player: { ...player },
      status,
      time,
      score,
      deaths,
      moves,
      pushThreshold,
      difficulty: opts.difficulty ?? null,
      hint: peekHint(),
    };
  }

  function __restore(snap: EngineSnapshot): void {
    player = { ...snap.player };
    status = snap.status;
    time = snap.time;
    score = snap.score;
    deaths = snap.deaths;
    moves = snap.moves;
    waterState = { ...snap.water };
    currents = snap.currents;
    prevHintPath = snap.hint ? snap.hint.path : null;
  }

  return {
    snapshot, step, setInput, restart, __restore,
    hint: commitHint,
    subscribe: (fn) => { listeners.add(fn); return () => listeners.delete(fn); },
  };
}

export function restoreEngine(snap: EngineSnapshot): Engine {
  const engine = createEngine({
    seed: snap.seed,
    cols: snap.cols,
    rows: snap.rows,
    riseRate: snap.water.riseRate,
    maxLevel: snap.water.maxLevel,
    pushThreshold: snap.pushThreshold,
    difficulty: snap.difficulty ?? undefined,
  });
  engine.__restore(snap);
  return engine;
}
