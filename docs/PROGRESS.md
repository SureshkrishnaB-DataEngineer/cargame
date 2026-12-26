# Progress Log

Branch: `feature/asset-upgrade` (created from `main` at `0adeea4`).
Do NOT push, merge, or modify `main` unless explicitly requested.

## Done
- **Phase 1: Audit (no code changes)** (`203c241`)
  - Audited all 162 `.glb` files in `Public/models/` (7.18 MB, 89,855 tris), wrote `docs/ASSET_AUDIT.md`.
- **Phase 2: Asset list and loader** (`29489e2`)
  - Scaffolded Vite + TypeScript + Three.js (`vite`, `typescript`, `three`, `@types/three`), `publicDir: 'Public'`, `base: './'`.
  - Created `src/input/types.ts`, `src/assets/modelManifest.ts` (162 entries), `src/assets/modelLoader.ts` (cached, ref-counted, safe disposal, unlit→lit conversion, missing-colormap fallback, wheel rigs).
- **Phase 3: Model inspector (`?inspect=1`)** (`bea4410`)
  - Created `src/inspector/modelInspector.ts` (code-split chunk), inline SVG favicon, verified 8 models across categories in built-in browser.
- **Phase 4: Garage and start screen**
  - Created `src/audio/sfx.ts` (Web Audio click/clatter helper with persisted mute state).
  - Created `src/game/trackCurve.ts` (smooth closed `CatmullRomCurve3` circuit base with tarmac road, runoff shoulders, and start/finish checkered strip; fixed upward CCW ribbon winding caught visually during screenshot review).
  - Created `src/input/keyboard.ts` (`InputAdapter` implementation for WASD/Arrows/Space/R/P/Esc).
  - Created `src/garage/garageScreen.ts` (code-split chunk, 12.2 kB):
    - Live 3D track preview behind uncluttered motorsport HUD.
    - Class tabs: `Race Cars` (6), `Karts` (5), `Street & Fun` (18) — hides empty tabs automatically.
    - Lazy rotating 3D car preview on a start-straight turntable pedestal; releases the previous model immediately on switch.
    - `Quick Race · 3 Laps` / `Time Trial` mode toggle, `AI 0–3` rivals (default same class), `Chaos Grid` toggle mixing all classes, `Sound` mute button, and `Inspector` link.
    - Built-in `?memtest=1` DOM audit (`window.__runGarageMemoryAudit()`).
  - Updated `src/game/createRaceGame.ts` so `START RACE` loads **only** the player's car and chosen rivals onto the start grid (with loading bar and basic drivable keyboard controls using `InputAdapter` + `← Garage`).
  - Updated `src/assets/modelLoader.ts` so transient load failures are not permanently cached.
  - Verified `npm run typecheck` (0 errors) and `npm run build` (4.58s).
  - Verified in built-in browser (`http://localhost:4173/` and `http://localhost:4173/?memtest=1`):
    - **0 console errors.**
    - Road ribbon, edge lines, dashed center line, checkered start strip, and turntable pedestal render cleanly.
    - **`returnedToBaseline: true`:** baseline `6 geom / 2 tex / 0 cached / 0 refs` → 12 swaps across 3 cars (`max 17 geom / 2 tex`, end `12 geom / 2 tex`) → 20 distinct car selections (`max 13 geom / 2 tex`) → after release **`6 geom / 2 tex / 0 cached / 0 refs`**.

## Next
- Wait for user reply `"go"` to start **Phase 5: Dress the track**.
  - Dress the smooth `CatmullRomCurve3` spline with landmarks (start arch over spawn line, grandstands facing road, pit garages/tents behind pit wall, flags, billboards), corner/chicane props (barriers, tire stacks, chevron/turn boards, apex/flat cones), infield/perimeter props (light towers, seeded tree clusters 0.85–1.2×), and knockable cones/boxes via instanced matrices.
  - Batch repeated props with `THREE.InstancedMesh` partitioned by track section for frustum culling.
  - Shadows limited to cars, start arch, and grandstands.
  - Quality toggle (`Low` / `High` with sensible per-device defaults and exact pixel ratio caps: Low `1.0`, High `1.25` on ≥1080p & touch, `1.5` max on smaller non-touch viewports).
  - Stats panel toggle (fps, draw calls, triangles, geometries, textures).
  - `visibilitychange` pause so car and lap timer never jump.
  - Clean asphalt grain (replace diagonal modulo dots in `trackCurve.ts`).
  - Full racing loop: laps (3-lap Quick Race / Time Trial), AI rivals, touch controls (`InputAdapter`), race finish screen, proper track disposal on restart.
  - Deliver screenshots at start line, corner, far side + measured numbers vs targets.

## Open Questions / Follow-ups
- **Missing `Textures/colormap.png`:** Still not uploaded (`cars/` and `Props/` display clean fallback tint automatically until uploaded).
- **Phase 3 watchlist:** Kart height (`1.95 m` at `2.1 m` length due to driver head) still awaiting user preference.
