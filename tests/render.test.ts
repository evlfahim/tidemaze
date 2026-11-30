import { describe, it, expect } from 'vitest';
import { drawScene } from '../src/ui/render';
import { createEngine } from '../src/core/engine';

function mockCtx(w = 640, h = 480) {
  const calls: string[] = [];
  const ctx: any = {
    canvas: { width: w, height: h },
    fillStyle: '', strokeStyle: '', lineWidth: 1, globalAlpha: 1, font: '', textBaseline: '',
    fillRect: () => calls.push('fillRect'),
    strokeRect: () => {},
    beginPath: () => {}, moveTo: () => {}, lineTo: () => {}, closePath: () => {},
    arc: () => {}, fill: () => calls.push('fill'), stroke: () => calls.push('stroke'),
    save: () => {}, restore: () => {}, translate: () => {}, rotate: () => {},
    fillText: () => calls.push('fillText'),
    measureText: (t: string) => ({ width: t.length * 6 }),
  };
  return { ctx, calls };
}

describe('drawScene', () => {
  it('renders without throwing and draws cells, walls, player, legend', () => {
    const engine = createEngine({ seed: 7, cols: 8, rows: 8 });
    const snap = engine.snapshot();
    const { ctx, calls } = mockCtx();
    drawScene(ctx, snap);
    expect(calls).toContain('fillRect');
    expect(calls).toContain('fill');
    expect(calls).toContain('stroke');
    expect(calls).toContain('fillText');
  });
});
