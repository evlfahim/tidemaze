// TideMaze plugin entry point.
// UI-agnostic engine: a browser page, extension, or desktop shell can import
// this module and render with its own UI.

export { generateMaze, mulberry32 } from './maze.js';
export type { Maze, MazeCell, MazeOptions } from './maze.js';

export { createWater, stepWater, resetWater, isFlooded, isTraversable, cellWaterFraction } from './water.js';
export type { WaterState, WaterOptions } from './water.js';

export { generateCurrents, currentAt, movementCost, pushDirection } from './currents.js';
export type { Currents, CurrentCell, CurrentDir, CurrentsOptions } from './currents.js';

export { createEngine, restoreEngine } from './engine.js';

export { DIFFICULTY_PRESETS, getPreset, isDifficulty } from './difficulty.js';
export type { Difficulty, DifficultyPreset } from './difficulty.js';

export { bestPath, computeHint } from './hint.js';
export type { Hint } from './hint.js';
export type {
  Engine, EngineOptions, EngineSnapshot, EngineEvent, EngineEventType,
  EngineStatus, PlayerState, Dir,
} from './engine.js';

export { createReplay, replay, replaySnapshot } from './replay.js';
export type { Replay, ReplayCommand } from './replay.js';
