# Progress Log

Branch: `feature/asset-upgrade` (created from `main` at `0adeea4`).
Do NOT push, merge, or modify `main` unless explicitly requested.

## Done
- **Phase 1: Audit (no code changes)** (`203c241`)
  - Audited all 162 `.glb` files in `Public/models/` (7.18 MB, 89,855 tris), wrote `docs/ASSET_AUDIT.md`.
- **Phase 2: Asset list and loader**
  - User confirmed: scaffold Vite + TypeScript + Three.js with `vite`, `typescript`, `three`, `@types/three`; fallback tint for missing `Textures/colormap.png`; keep `Public/` untouched with `publicDir: 'Public'`; convert `roads/*.glb` unlit materials to lit materials at load time.
  - Created `package.json` (`typecheck`, `dev`, `build`, `preview`), `package-lock.json`, `vite.config.ts` (`base: './'`, `publicDir: 'Public'`), `tsconfig.json`, `.gitignore`, `index.html`, `src/style.css`.
  - Created `src/input/types.ts` (`InputAdapter` / `RaceInputState`) and `src/game/createRaceGame.ts` (`createRaceGame()` minimal shell).
  - Created `src/assets/modelManifest.ts` covering all **162** assets with exact case-preserved paths resolved from `import.meta.env.BASE_URL`, believable `targetLength` / `targetHeight` sizing, `yawOffsetRad`, verified `wheelNodeNames` (`cars-suv` excludes spare `wheel-back`), vehicle `stats`, `isKnockable`, `hasExternalColormap`, `unlitSource`, `groundToZero: false` for `roadStraightBridgeMid.glb`, and `fallbackColor`.
  - Created `src/assets/modelLoader.ts`:
    - Single `GLTFLoader` + single `LoadingManager` with progress subscription (`loaded` / `total`).
    - Path-keyed cache + inflight deduplication + `refCount` disposal (calls `tex.image.close()` only when `ImageBitmap`).
    - Never mutates cached shared materials; clones/converts `KHR_materials_unlit` → `MeshStandardMaterial` / `MeshLambertMaterial` per lighting mode, clones on `tintColor`.
    - Probes `Textures/colormap.png` once per folder (`Content-Type: image/*` check) and substitutes a 1×1 blank PNG data URI + clean `fallbackColor` standard material when missing, flagging `status: 'missing-texture'` without 50 console 404s. Auto-switches to real texture once uploaded.
    - Normalizes each model in a `THREE.Group` via `Box3` (optional X/Z centering, grounding `minY = 0` unless `groundToZero: false`, `yawOffsetRad` pivot).
    - Builds decoupled wheel pivot rigs (steer around `pivot.rotation.y`, spin around `wheel.rotation.x` scaled by wheel radius).
    - Exports `bakeMirroredGeometryIfNeeded()` for safe negative-scale geometry baking with winding reversal.
    - Fallback box mesh + logged broken URL on fetch/parse errors.
  - Created minimal `src/main.ts` boot shell driving the loading bar and smoke-testing `roads-race-car-red` and `cars-race`.
  - Verified `npm run typecheck` (0 errors) and `npm run build` (2.91s, 162/162 exact-case manifest paths verified in `dist/`).

## Next
- Wait for user reply `"go"` to begin **Phase 3: Model inspector (`?inspect=1`)**.
  - Turntable / labelled grid for all 162 manifest models, ground grid at `y = 0`, bounding box, bright `+Z` arrow, metadata (file, category, W×H×L, verts/tris, status), 0°/90°/180°/-90° yaw buttons showing manifest value.
  - Capture screenshots and list any models with uncertain facing or scale.

## Open Questions / Follow-ups
- **Missing `Textures/colormap.png`:** Still not uploaded to `Public/models/cars/Textures/` or `Public/models/Props/Textures/`. Fallback tint is active automatically until uploaded.
- **License confirmation:** No license file is present in the repo (`docs/ASSET_LICENSES.md` optional once confirmed).
- **Real hardware & browser check:** Runtime loading/rendering in a browser is **not verified** yet — will be verified with screenshots in Phase 3 (`?inspect=1`).
