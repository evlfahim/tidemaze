# TideMaze

A seeded browser maze where rising water and moving currents constantly change the board, forcing players to reroute instead of memorizing one solution.

![TideMaze desktop](docs/screenshots/desktop.png)

![TideMaze mobile](docs/screenshots/mobile.png)

## Why TideMaze is better

| Alternative | Limitation | TideMaze |
| --- | --- | --- |
| Static maze games | One fixed solution, memorized once | Water rises and currents shift — the board changes every run |
| Generic pathfinding demos | No pressure system | Rising water floods cells; reach the exit before you're drowned |
| Water/current effects that are visual only | Looks nice, doesn't change gameplay | Water is impassable; currents change movement cost and physically push the player |
| Monolithic games | Logic can't be reused | UI-agnostic `src/core/` engine exported as an ES-module plugin |

## Features

- Procedurally generated, seeded mazes with easy / medium / hard difficulty presets
- Rising water level that floods cells and changes traversability
- Directional currents that change movement cost and push the player
- Live best-path hint (Dijkstra, current-aware) with reroute detection
- Run timer, score, deaths, and local best-score persistence
- Keyboard and touch controls with a visible water/current legend
- Deterministic simulation — identical seeds + commands give identical states (replayable)
- Desktop build path via Electron (verified) and Tauri (documented)

## Install and run

```bash
npm install
npm run dev      # start the dev server
npm test         # run the test suite (Vitest)
npm run build    # type-check + production build (build/) + plugin build (dist/)
npm run preview  # preview the production build
npm run smoke    # real-browser smoke check (Playwright) — run build first
npm run desktop  # launch the Electron shell (needs a display; use xvfb-run headless)
```

## Controls

- **Arrow keys / WASD** — move
- **R** — restart the run
- **On-screen D-pad** — touch/mouse movement
- **Swipe on the canvas** — touch movement
- **Restart button** in the HUD

## How it plays

- The maze is procedurally generated from a seed (deterministic).
- Water rises from the bottom of the maze over time; flooded cells are impassable.
- Directional currents flow through cells: they change movement cost and strong currents physically push the player one cell.
- Reach the exit before the water floods you. Score comes from movement cost; deaths are recorded; best score persists in `localStorage`.
- The HUD shows timer, score, best score, water level %, deaths, a live best-path hint (next direction + path length, with a reroute flash when the path changes), and a restart button.
- Difficulty presets (easy / medium / hard) are selectable in the UI and via `?difficulty=` URL param; explicit engine options override preset values.

## Architecture

```
src/
  core/            UI-agnostic engine (no DOM, no timers)
    maze.ts        seeded maze generation (mulberry32 PRNG)
    water.ts       rising water level + flood traversability
    currents.ts    directional current fields + movement cost + push
    engine.ts      composes maze/water/currents/player; events; snapshot
    difficulty.ts  easy/medium/hard presets
    hint.ts        live best-path (Dijkstra) + reroute detection
    replay.ts      deterministic seeded replay (createReplay/replay)
    index.ts       plugin entry point (exports createEngine + types)
  ui/
    render.ts      canvas renderer (maze, water, currents, player, legend)
    hud.ts         HUD (timer, score, best, water %, deaths, restart)
  main.ts          browser wiring: input, game loop, HUD, renderer
tests/             Vitest unit/integration tests
```

The engine is UI-agnostic: the caller drives `step(dt)` and renders from `snapshot()`. No DOM, no timers, no globals inside `src/core/`.

## Tests

`npm test` runs Vitest over `tests/`: maze generation, water, currents, engine behavior, replay determinism, plugin entry point, and the canvas renderer (mocked 2D context). `npm run smoke` additionally drives the built app in a real browser (Playwright/Chromium): HUD visibility, canvas rendering, timer ticking, best-score persistence across reload, and restart.

## Plugin API

Import the engine as an ES module — a browser page, extension, or desktop shell can render it with its own UI:

```ts
import { createEngine, restoreEngine, createReplay, replay, replaySnapshot } from 'tidemaze';

const engine = createEngine({ seed: 42, cols: 16, rows: 12, difficulty: 'medium' });
// or explicit options: createEngine({ seed: 42, cols: 16, rows: 12, riseRate: 0.18, currentDensity: 0.4 });
// hint: engine.hint() -> { path, length, cost, reachable, reroute }

engine.subscribe((e) => console.log(e.type, e.x, e.y)); // move/push/blocked/win/lost/flood/restart

engine.setInput('e');        // 'n' | 's' | 'e' | 'w'
engine.step(1 / 60);         // advance time; water rises

const snap = engine.snapshot();
const restored = restoreEngine(snap);   // rebuild from a snapshot

const r = createReplay({ seed: 42, cols: 16, rows: 12 }, [
  { t: 'step', dt: 0.5 },
  { t: 'input', dir: 'e' },
]);
const finalSnap = replaySnapshot(r);    // deterministic replay
```

Engine surface:

- `createEngine(opts)` → `{ snapshot(), step(dt), setInput(dir), restart(), subscribe(fn), __restore(snap) }`
- `restoreEngine(snap)` → engine rebuilt from a snapshot
- `snapshot()` → plain JSON-serializable `EngineSnapshot`
- Events: `move`, `push`, `blocked`, `win`, `lost`, `flood`, `restart`
- `restart()` resets the run (player to entrance, time/score/moves/deaths to 0, water re-created at level 0, status back to `playing`) and emits a single `restart` event. Deaths are per-run: they count losses since the last restart and are reset by `restart()`.
- Deterministic: identical seeds + identical command sequences produce identical states.

The package ships compiled ESM + `.d.ts` in `dist/` (`main`/`module`/`types`/`exports` point at it), so `import { createEngine } from 'tidemaze'` works in Node and bundlers.

## Desktop build notes

- **Electron** (verified): `electron/main.cjs` loads the built `build/index.html` in a `BrowserWindow`. Run `npm run desktop` (requires a display; headless CI: `xvfb-run -a npm run desktop`).
- **Tauri**: add `@tauri-apps/cli`, point the frontend at the Vite build (`build/`), and load the same `src/main.ts` (or a thin shell that imports `src/core/index.ts`). The engine needs no changes.
- **Plugin reuse**: because `src/core/index.ts` exports only plain functions and types, the same engine can be imported by a VS Code extension, a Figma plugin, or a Node script (e.g. headless replays via `replaySnapshot`).
