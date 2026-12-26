# Progress Log

Branch: `feature/asset-upgrade` (created from `main` at `0adeea4`).
Do NOT push, merge, or modify `main` unless explicitly requested.

## Done
- **Phase 1: Audit (no code changes)**
  - Created branch `feature/asset-upgrade` from `main` (`0adeea4`).
  - Checked repository assumptions: **no game source code exists** (`package.json`, `vite.config.*`, `tsconfig.json`, `index.html`, `src/`, `InputAdapter`, `createRaceGame()` are all absent). Only `Public/models/` with 162 `.glb` files is present.
  - Inspected all 162 `.glb` files (size, world `Box3`, triangles, vertices, meshes, materials, textures, wheel nodes, negative scales, extensions, external URIs).
  - Verified Git tracking (162/162 tracked, 0 over 100 MB, 0 duplicates, 0 non-web files, 0 license files).
  - Discovered critical blocker: all 50 GLBs in `Public/models/cars/` (25) and `Public/models/Props/` (25) reference missing external texture `Textures/colormap.png`.
  - Discovered case-sensitivity hazard: `Public/` and `Props/` are capitalized (`vite` expects `public/` unless `publicDir: 'Public'` is configured; GitHub Pages is case-sensitive).
  - Discovered all 112 `Public/models/roads/*.glb` files use `KHR_materials_unlit` and have off-center X/Z origins (and `roadStraightBridgeMid.glb` has `minY = 0.383`).
  - Identified wheel nodes on all 29 vehicles (note: `cars/suv.glb` includes extra spare `wheel-back`).
  - Wrote full report to `docs/ASSET_AUDIT.md`.

## Next
- Wait for user reply `"go"` and decisions on open questions below before starting **Phase 2: Asset list and loader**.
- Planned phases after confirmation:
  1. Phase 2: `src/assets/modelManifest.ts` + `src/assets/modelLoader.ts` (plus Vite/TS/Three.js project scaffold and `InputAdapter` / `createRaceGame()` if user confirms).
  2. Phase 3: Model inspector (`?inspect=1`) to verify facing, sizes, wheel pivots, and materials.
  3. Phase 4: Garage & start screen with class tabs, lazy loading, memory-flat swapping.
  4. Phase 5: Dress smooth `CatmullRomCurve3` track with instanced props, landmarks, knockable cones/boxes, quality toggle, stats panel.
  5. Phase 6: Modular Circuit (only if requested).
  6. Phase 7: Final typecheck, build, subpath server check, and full report.

## Open Questions (need user input before Phase 2)
1. **Missing game codebase:** This repository currently contains only `Public/models/` (no `package.json`, `vite.config.*`, `src/`, `InputAdapter`, or `createRaceGame()`). Should I scaffold a new Vite + TypeScript + Three.js racing game from scratch (keeping clean `InputAdapter` in `src/input/types.ts` and `createRaceGame()` interfaces), or will you upload/push the existing game code first?
2. **Missing `Textures/colormap.png`:** All 25 `Public/models/cars/*.glb` and all 25 `Public/models/Props/*.glb` reference external `Textures/colormap.png`, which is missing from the repo. Can you upload `colormap.png` into `Public/models/cars/Textures/colormap.png` and `Public/models/Props/Textures/colormap.png` (or one shared location)? If not yet available, should Phase 2 start using the 4 self-contained `Public/models/roads/raceCar*.glb` models temporarily?
3. **Capitalized `Public/` folder:** Should I keep `Public/` untouched and set `publicDir: 'Public'` in `vite.config.ts` (recommended so original paths stay intact), or do you plan to rename it to `public/`?
4. **Unlit road/landmark/prop materials:** All 112 `Public/models/roads/*.glb` use `KHR_materials_unlit`. Confirm you want them converted to lit materials (`MeshStandardMaterial` / `MeshLambertMaterial`) so they respond to lights and shadows.
5. **Licensing:** No license files are included. Confirm source/license terms (models appear to be Kenney Car Kit + Kenney Racing Kit, unverified without license files) and whether you want a `docs/ASSET_LICENSES.md` note.
