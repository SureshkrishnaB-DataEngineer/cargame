# Progress Log

Branch: `feature/asset-upgrade` (created from `main` at `0adeea4`).
Do NOT push, merge, or modify `main` unless explicitly requested.

## Done
- **Phase 1: Audit (no code changes)** (`203c241`)
  - Audited all 162 `.glb` files in `Public/models/` (7.18 MB, 89,855 tris), wrote `docs/ASSET_AUDIT.md`.
- **Phase 2: Asset list and loader** (`29489e2`)
  - Scaffolded Vite + TypeScript + Three.js (`vite`, `typescript`, `three`, `@types/three`), `publicDir: 'Public'`, `base: './'`.
  - Created `src/input/types.ts` (`InputAdapter`), `src/game/createRaceGame.ts` (`createRaceGame()`), `src/assets/modelManifest.ts` (162 entries), and `src/assets/modelLoader.ts` (cached, ref-counted, safe disposal, unlit→lit conversion, missing-colormap fallback, wheel pivot rigs).
- **Phase 3: Model inspector (`?inspect=1`)**
  - Created `src/inspector/modelInspector.ts` (code-split chunk, 29.1 kB): turntable viewer with `OrbitControls`, category filter + search + prev/next + keyboard arrows (`←`/`→`/`R`), `y = 0` ground grid, bounding box helper, bright cyan `+Z` arrow, yaw buttons (`0°`, `90°`, `180°`, `-90°`) with copyable `"yawOffsetRad"` snippet, lighting preview toggle (`Standard` / `Lambert` / `Original`), turntable & wheel-spin/steer test toggles, and post-render GPU memory readout.
  - Added inline SVG favicon in `index.html` to eliminate `/favicon.ico` 404 console error.
  - Added `?inspect=1` link on the boot menu in `src/main.ts`.
  - Verified in built-in browser at `http://localhost:4173/?inspect=1` across 8 models (`roads-race-car-red`, `cars-race`, `cars-suv`, `cars-kart-oobi`, `roads-overhead`, `roads-grand-stand`, `props-cone`, `roads-fence-straight`). All inspected vehicles faced directly along `+Z`, rested on `y = 0`, and yaw buttons worked cleanly. Zero model/JS console errors.

## Next
- Wait for user review of facing/sizing corrections and reply `"go"` to start **Phase 4: Garage and start screen**.
  - Tabs: Race Cars, Karts, Street & Fun (hide empty ones).
  - Rotating 3D preview with lazy load + release on switch; verify `renderer.info.memory` stays flat across repeated swaps and across 20 car selections.
  - Mode selector (Quick Race 3 laps, Time Trial), AI rivals (0–3, player's class by default), Chaos Grid toggle, mute toggle over live track preview.

## Models Flagged for Review (Unsure / Watchlist)
1. **All 50 `cars/` and `Props/` models** show `Missing texture` (`Textures/colormap.png` not yet uploaded; showing fallback tint). Visual detail (windows, lights, stripes, wheel hubs) cannot be verified until `colormap.png` is added.
2. **All 162 models were NOT visually opened one by one** — 8 representative models across categories were verified in the browser. You can spot-check any others at `?inspect=1&model=<id>`.
3. **`cars-kart-oobi` (and other karts)** normalize to `1.43 × 1.95 × 2.10 m` because the driver's head sits high — slightly tall relative to `cars-race` (`1.37 m` tall); confirm if you prefer `targetLength: 1.8` or `targetHeight` cap.
4. **`roads-road-straight-bridge-mid`** has `minY = 0.383` (`groundToZero: false` in manifest) — double-check if it should be grounded or kept elevated for Phase 6.
5. **`roads-fence-straight` / `roads-fence-curved`** use `alphaMode: BLEND` converted to `alphaTest: 0.45` — visually confirm cutout look matches expectations.
6. **`roads-billboard-lower`**, **`roads-pits-*`**, **`roads-tent-*`**, **`cars-tractor-*`**, **`cars-delivery-flat`**, **`cars-truck-flat`**, **`cars-garbage-truck`** were not individually screenshotted yet.
7. **Note on `roads/raceCar*.glb`:** `cars-suv` wheel list shows 4 driving wheels (tailgate spare `wheel-back` excluded as intended). Confirm visually in `?inspect=1&model=cars-suv` with "Test wheels" enabled.
