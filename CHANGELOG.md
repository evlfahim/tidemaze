# Changelog

## 0.1.0

Initial release.

- Seeded procedural maze generation (mulberry32 PRNG) with easy / medium / hard difficulty presets
- Rising water level that floods cells and changes traversability
- Directional current fields: movement cost and physical push
- Live best-path hint (Dijkstra, current-aware) with reroute detection
- Run timer, score, deaths, and local best-score persistence
- Keyboard and touch controls with a visible water/current legend
- Deterministic simulation with seeded replay (createReplay / replay / replaySnapshot)
- UI-agnostic core engine exported as an ES-module plugin (`src/core/index.ts`, compiled to `dist/`)
- Canvas renderer + HUD + browser wiring (Vite)
- Real-browser smoke check (Playwright) and verified Electron shell
