// HUD: timer, score, water level, deaths, best score, restart button.
// UI-agnostic-ish: plain DOM, no engine imports beyond types.

import type { EngineSnapshot } from '../core/engine';

export interface HUD {
  update(snap: EngineSnapshot): void;
  setBest(score: number): void;
  best(): number;
  destroy(): void;
}

const BEST_KEY = 'tidemaze.best';

function loadBest(): number {
  try {
    const raw = localStorage.getItem(BEST_KEY);
    const n = raw ? parseInt(raw, 10) : 0;
    return Number.isFinite(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}

function saveBest(n: number): void {
  try { localStorage.setItem(BEST_KEY, String(n)); } catch { /* ignore */ }
}

function fmtTime(t: number): string {
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  const d = Math.floor((t % 1) * 10);
  return `${m}:${String(s).padStart(2, '0')}.${d}`;
}

export function createHUD(root: HTMLElement, onRestart: () => void): HUD {
  const el = document.createElement('div');
  el.id = 'hud';
  el.innerHTML = `
    <div class="hud-group">
      <div class="hud-item"><span class="hud-label">Time</span><span id="hud-time" class="hud-value">0:00.0</span></div>
      <div class="hud-item"><span class="hud-label">Score</span><span id="hud-score" class="hud-value">0</span></div>
      <div class="hud-item"><span class="hud-label">Best</span><span id="hud-best" class="hud-value">0</span></div>
    </div>
    <div class="hud-group">
      <div class="hud-item"><span class="hud-label">Water</span><span id="hud-water" class="hud-value">0%</span></div>
      <div class="hud-item"><span class="hud-label">Deaths</span><span id="hud-deaths" class="hud-value">0</span></div>
      <div class="hud-item"><span class="hud-label">Hint</span><span id="hud-hint" class="hud-value">—</span></div>
      <button id="hud-restart" type="button">Restart</button>
    </div>
  `;
  root.appendChild(el);

  const timeEl = el.querySelector<HTMLSpanElement>('#hud-time')!;
  const scoreEl = el.querySelector<HTMLSpanElement>('#hud-score')!;
  const bestEl = el.querySelector<HTMLSpanElement>('#hud-best')!;
  const waterEl = el.querySelector<HTMLSpanElement>('#hud-water')!;
  const deathsEl = el.querySelector<HTMLSpanElement>('#hud-deaths')!;
  const hintEl = el.querySelector<HTMLSpanElement>('#hud-hint')!;
  const restartBtn = el.querySelector<HTMLButtonElement>('#hud-restart')!;

  let best = loadBest();
  bestEl.textContent = String(best);

  restartBtn.addEventListener('click', onRestart);

  function update(snap: EngineSnapshot) {
    timeEl.textContent = fmtTime(snap.time);
    scoreEl.textContent = String(snap.score);
    deathsEl.textContent = String(snap.deaths);
    const max = snap.water.maxLevel;
    const pct = max > 0 ? Math.min(100, Math.round((snap.water.level / max) * 100)) : 0;
    waterEl.textContent = `${pct}%`;
    waterEl.classList.toggle('danger', pct >= 75);
    if (snap.hint) {
      if (!snap.hint.reachable) hintEl.textContent = 'blocked';
      else hintEl.textContent = `${snap.hint.path[0]?.toUpperCase() ?? '—'} · ${snap.hint.length}`;
      hintEl.classList.toggle('reroute', snap.hint.reroute);
    }
    if (snap.score > best) {
      best = snap.score;
      bestEl.textContent = String(best);
      saveBest(best);
    }
  }

  return {
    update,
    setBest(n: number) { best = Math.max(best, n); bestEl.textContent = String(best); saveBest(best); },
    best: () => best,
    destroy() { el.remove(); },
  };
}
