// Difficulty presets: named bundles of engine tuning options.

export type Difficulty = 'easy' | 'medium' | 'hard';

export interface DifficultyPreset {
  name: Difficulty;
  riseRate: number;
  currentDensity: number;
  currentStrength: number;
  pushThreshold: number;
  maxLevel?: number;
}

export const DIFFICULTY_PRESETS: Record<Difficulty, DifficultyPreset> = {
  easy:   { name: 'easy',   riseRate: 0.10, currentDensity: 0.25, currentStrength: 0.45, pushThreshold: 0.65 },
  medium: { name: 'medium', riseRate: 0.18, currentDensity: 0.40, currentStrength: 0.60, pushThreshold: 0.50 },
  hard:   { name: 'hard',   riseRate: 0.28, currentDensity: 0.55, currentStrength: 0.75, pushThreshold: 0.40 },
};

export function getPreset(name: Difficulty): DifficultyPreset {
  const p = DIFFICULTY_PRESETS[name];
  if (!p) throw new Error(`unknown difficulty: ${name}`);
  return { ...p };
}

export function isDifficulty(x: unknown): x is Difficulty {
  return x === 'easy' || x === 'medium' || x === 'hard';
}
