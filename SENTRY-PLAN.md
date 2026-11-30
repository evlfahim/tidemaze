# TideMaze

> A seeded browser maze where rising water and moving currents constantly change the board, forcing players to reroute instead of memorizing one solution.

Task: TideMaze: browser maze where rising water and moving currents force rerouting; better than generic mazes by adding pressure and later a desktop build #game #web _(idea from Jarvis)_

## Why it is better than what exists
- static maze games with one fixed solution
- generic pathfinding demos with no pressure system
- water/current effects that are visual only rather than gameplay-changing
- monolithic games where logic cannot be reused as a plugin

## Features
- procedurally generated seeded mazes with difficulty presets
- rising water level that floods cells and changes traversability
- directional currents that push the player or alter movement cost
- live rerouting prompts and a best-path hint that updates as conditions change
- run timer, score, deaths/restarts, and local best-score persistence
- keyboard and touch controls with a visible danger/water legend
- deterministic simulation for reproducible tests and replays
- desktop build path via Tauri/Electron reusing the same core

## Stack
TypeScript + Vite + Vitest; plain DOM/Canvas UI, no paid services; optional Tauri later for desktop

## Becoming a plugin
Keep src/core/ engine UI-agnostic (createEngine, step, setInput, events, snapshot); expose as an ES module plugin that a browser page, extension, or desktop shell can import and render with its own UI.

## Steps
- [x] 1. Set up Vite + TypeScript project and install Vitest: npm create vite@latest tidemaze -- --template vanilla-ts && cd tidemaze && npm install && npm install -D vitest
- [x] 2. Add test script and a smoke test: npm pkg set scripts.test="vitest run" && npm test
- [x] 3. Create src/core/maze.ts with seeded maze generation and a failing/passing unit test: npm test
- [x] 4. Create src/core/water.ts for rising water levels and flood traversability with unit tests: npm test
- [x] 5. Create src/core/currents.ts for directional current fields and movement cost with unit tests: npm test
- [x] 6. Create src/core/engine.ts that composes maze, water, currents, player state, and events: npm test
- [x] 7. Add deterministic seeded replay snapshot/restore and test that identical seeds produce identical states: npm test
- [x] 8. Build src/ui/render.ts canvas renderer for maze, water, currents, player, and legend: npm run dev
- [x] 9. Wire keyboard/touch input and game loop in src/main.ts with a playable browser build: npm run build
- [x] 10. Add HUD for timer, score, water level, restart, and best score with a manual checklist: npm run dev
- [x] 11. Add plugin entry point src/core/index.ts exporting createEngine and types; verify import in a tiny consumer test: npm test
- [x] 12. Write README.md with run instructions, controls, architecture, plugin API, and desktop-build notes: npm run build
- [x] 13. Implement difficulty presets and a live best-path/rerouting hint in src/core and surface it in the HUD, then update README to match.
- [x] 14. Fix package.json exports/main/types/module (build or point to compiled JS + .d.ts) and verify a real Node/bundler import of the plugin entry.
- [x] 15. Make restart() emit a clean event, document/reset deaths behavior, and add a test for it.
- [ ] 16. Add a real browser smoke check (or Playwright) for HUD/canvas/best-score persistence and a minimal Tauri/Electron build note with evidence.
