import './style.css';
import { createEngine, type Dir, type EngineSnapshot } from './core/engine';
import { isDifficulty, type Difficulty } from './core/difficulty';
import { createRenderer } from './ui/render';
import { createHUD } from './ui/hud';

const params = new URLSearchParams(location.search);
const urlDiff = params.get('difficulty');
const initialDiff: Difficulty = isDifficulty(urlDiff) ? urlDiff : 'medium';
const SEED = (Date.now() ^ 0x5eed) >>> 0;
let engine = createEngine({ seed: SEED, cols: 16, rows: 12, difficulty: initialDiff });

const app = document.querySelector<HTMLDivElement>('#app')!;
app.innerHTML = `
  <div id="hud-slot"></div>
  <div id="game-wrap"><canvas id="game-canvas"></canvas></div>
  <div id="status-line"></div>
  <div id="dpad">
    <button class="up" data-dir="n" aria-label="up">▲</button>
    <button class="left" data-dir="w" aria-label="left">◀</button>
    <button class="down" data-dir="s" aria-label="down">▼</button>
    <button class="right" data-dir="e" aria-label="right">▶</button>
  </div>
  <div id="difficulty-picker">
    <span class="picker-label">Difficulty</span>
    <button data-diff="easy">Easy</button>
    <button data-diff="medium">Medium</button>
    <button data-diff="hard">Hard</button>
  </div>
  <div id="hint">Arrow keys / WASD to move · R to restart</div>
`;

const canvas = document.querySelector<HTMLCanvasElement>('#game-canvas')!;
const hud = createHUD(document.querySelector<HTMLDivElement>('#hud-slot')!, () => restart());

function setDifficulty(d: Difficulty) {
  engine = createEngine({ seed: SEED, cols: 16, rows: 12, difficulty: d });
  document.querySelectorAll<HTMLButtonElement>('#difficulty-picker button').forEach(b =>
    b.classList.toggle('active', b.dataset.diff === d));
  render(engine.snapshot());
}
document.querySelectorAll<HTMLButtonElement>('#difficulty-picker button').forEach(b => {
  b.addEventListener('click', () => setDifficulty(b.dataset.diff as Difficulty));
});
document.querySelectorAll<HTMLButtonElement>('#difficulty-picker button').forEach(b =>
  b.classList.toggle('active', b.dataset.diff === initialDiff));
const statusLine = document.querySelector<HTMLDivElement>('#status-line')!;
const renderer = createRenderer(canvas);

function render(snap: EngineSnapshot) {
  renderer.render(snap);
  hud.update(snap);
  if (snap.status === 'won') statusLine.innerHTML = '<span class="win">You reached the exit! Press R to restart</span>';
  else if (snap.status === 'lost') statusLine.innerHTML = '<span class="lost">Flooded! Press R to restart</span>';
  else statusLine.textContent = '';
}

function restart() {
  engine.restart();
  render(engine.snapshot());
}

// restart is referenced by hud before definition; hoist via function declaration (already hoisted)

// keyboard input
const KEY_DIRS: Record<string, Dir> = {
  ArrowUp: 'n', ArrowDown: 's', ArrowLeft: 'w', ArrowRight: 'e',
  w: 'n', s: 's', a: 'w', d: 'e', W: 'n', S: 's', A: 'w', D: 'e',
};
window.addEventListener('keydown', (e) => {
  if (e.key === 'r' || e.key === 'R') { restart(); return; }
  const dir = KEY_DIRS[e.key];
  if (dir) { e.preventDefault(); engine.setInput(dir); render(engine.snapshot()); }
});

// touch dpad
document.querySelectorAll<HTMLButtonElement>('#dpad button').forEach((btn) => {
  const dir = btn.dataset.dir as Dir;
  const press = (ev: Event) => { ev.preventDefault(); engine.setInput(dir); render(engine.snapshot()); };
  btn.addEventListener('pointerdown', press);
});

// swipe on canvas
let touchStart: { x: number; y: number } | null = null;
canvas.addEventListener('pointerdown', (e) => { touchStart = { x: e.clientX, y: e.clientY }; });
canvas.addEventListener('pointerup', (e) => {
  if (!touchStart) return;
  const dx = e.clientX - touchStart.x;
  const dy = e.clientY - touchStart.y;
  touchStart = null;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return;
  const dir: Dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'e' : 'w') : (dy > 0 ? 's' : 'n');
  engine.setInput(dir);
  render(engine.snapshot());
});

// game loop
let last = performance.now();
let raf = 0;
function loop(now: number) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  engine.step(dt);
  render(engine.snapshot());
  raf = requestAnimationFrame(loop);
}

function onResize() { renderer.resize(); render(engine.snapshot()); }
window.addEventListener('resize', onResize);

renderer.resize();
render(engine.snapshot());
raf = requestAnimationFrame(loop);

// cleanup (HMR / unmount)
if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    cancelAnimationFrame(raf);
    window.removeEventListener('resize', onResize);
    renderer.destroy();
    hud.destroy();
  });
}
