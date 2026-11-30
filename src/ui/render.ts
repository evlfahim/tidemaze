// Canvas renderer for TideMaze. Draws maze, water, currents, player and a legend.
// UI layer: depends on the core snapshot type only.

import type { EngineSnapshot } from '../core/engine';
import { cellWaterFraction } from '../core/water';
import { currentAt } from '../core/currents';

export interface RenderOptions {
  cellSize?: number;      // px per cell; auto-fit if omitted
  legendHeight?: number;  // px reserved for legend strip (default 28)
  padding?: number;       // px around maze (default 8)
}

export interface Renderer {
  render(snap: EngineSnapshot): void;
  resize(): void;
  destroy(): void;
}

const COLORS = {
  bg: '#0d1b2a',
  cell: '#13293d',
  wall: '#3d5a73',
  water: 'rgba(38, 132, 196, 0.55)',
  waterSurface: '#4fc3f7',
  current: 'rgba(255, 214, 102, 0.9)',
  player: '#ffd166',
  entrance: '#2ecc71',
  exit: '#ff6b6b',
  legendBg: '#0a1420',
  legendText: '#c8d6e5',
};

function arrow(ctx: CanvasRenderingContext2D, x: number, y: number, dir: string, size: number) {
  const rot = dir === 'e' ? 0 : dir === 's' ? Math.PI / 2 : dir === 'w' ? Math.PI : -Math.PI / 2;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  ctx.moveTo(size * 0.5, 0);
  ctx.lineTo(-size * 0.35, -size * 0.35);
  ctx.lineTo(-size * 0.35, size * 0.35);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawScene(ctx: CanvasRenderingContext2D, snap: EngineSnapshot, opts: RenderOptions = {}): void {
  const { cols, rows, maze, water, currents, player } = snap;
  const legendH = opts.legendHeight ?? 28;
  const pad = opts.padding ?? 8;
  const canvas = ctx.canvas;
  const availW = canvas.width - pad * 2;
  const availH = canvas.height - pad * 2 - legendH;
  const cell = opts.cellSize ?? Math.max(8, Math.floor(Math.min(availW / cols, availH / rows)));
  const mazeW = cell * cols;
  const mazeH = cell * rows;
  const ox = pad + Math.floor((availW - mazeW) / 2);
  const oy = pad + Math.floor((availH - mazeH) / 2);

  // background
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // cells
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const px = ox + x * cell;
      const py = oy + y * cell;
      ctx.fillStyle = COLORS.cell;
      ctx.fillRect(px, py, cell, cell);

      // water overlay (bottom-up)
      const frac = cellWaterFraction(water, y);
      if (frac > 0) {
        ctx.fillStyle = COLORS.water;
        ctx.fillRect(px, py + cell * (1 - frac), cell, cell * frac);
      }

      // current arrow
      const cur = currentAt(currents, x, y);
      if (cur.dir !== 'none' && cur.strength > 0) {
        ctx.fillStyle = COLORS.current;
        ctx.globalAlpha = 0.35 + 0.65 * cur.strength;
        arrow(ctx, px + cell / 2, py + cell / 2, cur.dir, cell * 0.45);
        ctx.globalAlpha = 1;
      }
    }
  }

  // water surface line
  const surfaceRow = rows - water.level;
  if (water.level > 0) {
    const sy = oy + surfaceRow * cell;
    ctx.strokeStyle = COLORS.waterSurface;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ox, sy);
    ctx.lineTo(ox + mazeW, sy);
    ctx.stroke();
  }

  // entrance / exit markers
  const ex = ox + maze.entrance.x * cell;
  const ey = oy + maze.entrance.y * cell;
  ctx.fillStyle = COLORS.entrance;
  ctx.fillRect(ex + 2, ey + 2, cell - 4, 4);
  const gx = ox + maze.exit.x * cell;
  const gy = oy + maze.exit.y * cell;
  ctx.fillStyle = COLORS.exit;
  ctx.beginPath();
  ctx.arc(gx + cell / 2, gy + cell / 2, Math.max(3, cell * 0.22), 0, Math.PI * 2);
  ctx.fill();

  // walls
  ctx.strokeStyle = COLORS.wall;
  ctx.lineWidth = Math.max(1, cell * 0.09);
  ctx.beginPath();
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const px = ox + x * cell;
      const py = oy + y * cell;
      const w = maze.cells[y * cols + x].walls;
      if (w.n) { ctx.moveTo(px, py); ctx.lineTo(px + cell, py); }
      if (w.s) { ctx.moveTo(px, py + cell); ctx.lineTo(px + cell, py + cell); }
      if (w.w) { ctx.moveTo(px, py); ctx.lineTo(px, py + cell); }
      if (w.e) { ctx.moveTo(px + cell, py); ctx.lineTo(px + cell, py + cell); }
    }
  }
  ctx.stroke();

  // player
  const px = ox + player.x * cell + cell / 2;
  const py = oy + player.y * cell + cell / 2;
  ctx.fillStyle = COLORS.player;
  ctx.beginPath();
  ctx.arc(px, py, Math.max(3, cell * 0.3), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#0d1b2a';
  ctx.lineWidth = 2;
  ctx.stroke();

  // legend strip
  const ly = canvas.height - legendH;
  ctx.fillStyle = COLORS.legendBg;
  ctx.fillRect(0, ly, canvas.width, legendH);
  ctx.fillStyle = COLORS.legendText;
  ctx.font = '11px system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  let lx = 10;
  const midY = ly + legendH / 2;
  const drawSwatch = (color: string, label: string, shape: 'rect' | 'dot' | 'arrow') => {
    ctx.fillStyle = color;
    if (shape === 'rect') ctx.fillRect(lx, midY - 5, 10, 10);
    else if (shape === 'dot') { ctx.beginPath(); ctx.arc(lx + 5, midY, 5, 0, Math.PI * 2); ctx.fill(); }
    else { arrow(ctx, lx + 5, midY, 'e', 10); }
    ctx.fillStyle = COLORS.legendText;
    ctx.fillText(label, lx + 16, midY);
    lx += 16 + ctx.measureText(label).width + 18;
  };
  drawSwatch('#4fc3f7', 'water', 'rect');
  drawSwatch('#ffd166', 'current', 'arrow');
  drawSwatch('#ffd166', 'player', 'dot');
  drawSwatch('#2ecc71', 'start', 'rect');
  drawSwatch('#ff6b6b', 'exit', 'dot');
}

export function createRenderer(canvas: HTMLCanvasElement, opts: RenderOptions = {}): Renderer {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2d context unavailable');

  function resize() {
    const parent = canvas.parentElement;
    const w = parent ? parent.clientWidth : 640;
    const h = parent ? parent.clientHeight : 480;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.floor(w * dpr));
    canvas.height = Math.max(1, Math.floor(h * dpr));
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
  }

  function render(snap: EngineSnapshot) {
    drawScene(ctx!, snap, opts);
  }

  function destroy() {
    canvas.style.display = 'none';
  }

  return { render, resize, destroy };
}
