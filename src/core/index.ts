// TideMaze plugin entry point.
// UI-agnostic engine: a browser page, extension, or desktop shell can import
// this module and render with its own UI.

export { generateMaze, mulberry32 } from './maze';
export type { Maze, MazeCell, MazeOptions } from './maze';

export { createWater, stepWater, resetWater, isFlooded, isTraversable, cellWaterFraction } from './water';
export type { WaterState, WaterOptions } from './water';

export { generateCurrents, currentAt, movementCost, pushDirection } from './currents';
export type { Currents, CurrentCell, CurrentDir, CurrentsOptions } from './currents';

export { createEngine, restoreEngine } from './engine';

export { DIFFICULTY_PRESETS, getPreset, isDifficulty } from './difficulty';
export type { Difficulty, DifficultyPreset } from './difficulty';

export { bestPath, computeHint } from './hint';
export type { Hint } from './hint';
export type {
  Engine, EngineOptions, EngineSnapshot, EngineEvent, EngineEventType,
  EngineStatus, PlayerState, Dir,
} from './engine';

export { createReplay, replay, replaySnapshot } from './replay';
export type { Replay, ReplayCommand } from './replay';
