// Rising water: water fills from the bottom of the maze upward.
// waterLevel is expressed in cell units (0 = dry, rows = fully flooded).

export interface WaterState {
  rows: number;
  level: number;        // current water height in cells, 0..rows
  riseRate: number;     // cells per second
  maxLevel: number;     // cap (defaults to rows)
}

export interface WaterOptions {
  rows: number;
  riseRate?: number;    // cells per second, default 0.25
  maxLevel?: number;
  initialLevel?: number;
}

export function createWater(opts: WaterOptions): WaterState {
  if (opts.rows < 1) throw new Error('water needs at least 1 row');
  const maxLevel = opts.maxLevel ?? opts.rows;
  return {
    rows: opts.rows,
    level: Math.min(opts.initialLevel ?? 0, maxLevel),
    riseRate: opts.riseRate ?? 0.25,
    maxLevel,
  };
}

export function stepWater(w: WaterState, dt: number): WaterState {
  if (dt < 0) throw new Error('dt must be >= 0');
  const level = Math.min(w.maxLevel, w.level + w.riseRate * dt);
  return { ...w, level };
}

export function resetWater(w: WaterState, initialLevel = 0): WaterState {
  return { ...w, level: Math.min(initialLevel, w.maxLevel) };
}

// A cell is flooded when the water surface has risen past its row.
// Water fills from the bottom: row rows-1 is flooded first.
export function isFlooded(w: WaterState, _x: number, y: number): boolean {
  if (y < 0 || y >= w.rows) return true; // out of bounds counts as flooded
  return cellWaterFraction(w, y) > 0;
}

export function isTraversable(w: WaterState, x: number, y: number): boolean {
  if (y < 0 || y >= w.rows) return false;
  return !isFlooded(w, x, y);
}

// Fraction of the cell (0..1) that is underwater, for rendering.
export function cellWaterFraction(w: WaterState, y: number): number {
  const surface = w.rows - w.level; // row index of the water surface
  if (y + 1 <= surface) return 0;
  return Math.min(1, y + 1 - surface);
}
