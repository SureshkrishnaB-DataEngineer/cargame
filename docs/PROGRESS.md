# Progress Log

Branch: `feature/asset-upgrade` (created from `main` at `0adeea4`).
Do NOT push, merge, or modify `main` unless explicitly requested.

## Done
- **Phase 1: Audit (no code changes)** (`203c241`)
  - Audited all 162 `.glb` files in `Public/models/` (7.18 MB, 89,855 tris), wrote `docs/ASSET_AUDIT.md`.
- **Phase 2: Asset list and loader** (`29489e2`)
  - Scaffolded Vite + TypeScript + Three.js (`vite`, `typescript`, `three`, `@types/three`), `publicDir: 'Public'`, `base: './'`.
  - Created `src/input/types.ts`, `src/assets/modelManifest.ts`, `src/assets/modelLoader.ts`.
- **Phase 3: Model inspector (`?inspect=1`)** (`bea4410`)
  - Created `src/inspector/modelInspector.ts` + inline SVG favicon, verified 8 models in built-in browser.
- **Phase 4: Garage and start screen** (`575944f`)
  - Created `src/audio/sfx.ts`, `src/game/trackCurve.ts`, `src/input/keyboard.ts`, `src/garage/garageScreen.ts`.
  - Verified `returnedToBaseline: true` across 12 same-car swaps and 20 distinct cars (`6 geom / 2 tex → baseline`).
- **Phase 5: Dress the track**
  - Created `src/game/rng.ts` (deterministic Mulberry32 PRNG).
  - Created `src/input/touch.ts` (responsive touch `InputAdapter` + `combineInputAdapters`).
  - Upgraded `src/game/trackCurve.ts` with seeded asphalt noise (fixed diagonal dots), subtle mowed grass stripes, curvature sampling, and fast point projection.
  - Created `src/game/trackDressing.ts`:
    - Start & paddock: `overheadLights` arch exactly spanning road + shoulders (`castShadow`), covered & open grandstands facing road (`castShadow`), pit wall (`barrierWall`), pit garages & tents behind pit wall, banner towers, checkered/team flags.
    - Corners & chicanes: alternating red/white barriers, flat horizontally-stacked `debris-tire` stacks behind barriers, crisp yellow/black procedural chevron turn boards, marshall flags, apex & flat cones.
    - Infield & perimeter: evenly spaced light towers, `TANKCO.` billboards on straights, seeded tree clusters (scale `0.85–1.20`) well clear of all tarmac & paddock zones.
    - Batching: static props merged by material signature inside 4 spatial track sections (using `mergeGeometries`) so off-screen sections frustum-cull and draw calls stay far under `150`.
    - Knockables: `props-cone`, `props-cone-flat`, `props-box` (23 total) inside `THREE.InstancedMesh` pools with sphere trigger, sideways push + hop/tumble, soft Web Audio clatter, generous bounding sphere so moved cones are never culled, and reset on restart.
  - Upgraded `src/game/createRaceGame.ts`:
    - Full playable loop: 3-lap `Quick Race` & `Time Trial` with checkpoint-validated lap counting, AI rivals following spline with corner braking & wheel spin/steering, soft bumper & barrier collisions, off-track grass drag, finish overlay.
    - Exact DPR policy: Low `1.0`, High `1.25` on touch & ≥1080p, `1.5` max on smaller non-touch viewports.
    - `Low` / `High` quality toggle (shadows, prop density `201` vs `326`, DPR) with sensible per-device default.
    - Toggleable stats panel (FPS, draw calls, triangles, geometries, textures, props, quality/DPR).
    - `visibilitychange` pause preventing car/lap-timer jumps on tab return.
    - Optional `?shot=start|corner|farside&stats=1` deterministic viewpoints.
  - Fixed global `[hidden] { display: none !important; }` in `src/style.css` (caught by browser screenshot review — prevented `.finish-overlay` from rendering on initial load).
  - Verified `npm run typecheck` (0 errors) and `npm run build` (5.06s).
  - **Measured download size:** `0.37 MB` track GLBs (25 files) + `0.40 MB` for 4 race cars = **`0.77 MB` typical** (`1.32 MB` worst-case heavy cars) vs **15.00 MB** budget.
  - **Verified in built-in browser (`http://localhost:4173`, 0 console errors):**
    - Start line (`Low`): `84 / 150` draw calls, `25,186 / 150k` tris, `201` props (`23` knock), `6` software fps.
    - Start line (`High`, shadows ON): `90 / 150` draw calls, `36,870 / 150k` tris, `326` props (`23` knock), `3` software fps.
    - Corner (`Low`): `91 / 150` draw calls, `26,234 / 150k` tris, `9` software fps.
    - Far side (`Low`): `28 / 150` draw calls, `16,396 / 150k` tris, `11` software fps.
    - Far side (`High`, shadows ON): `30 / 150` draw calls, `24,394 / 150k` tris, `7` software fps.
  - **Not verified:** Real laptop (AMD Radeon, 512 MB VRAM) and mid-range phone FPS; live audio playback & physical touch device controls.

## Next
- Wait for user reply:
  - Ask whether they want **Phase 6: Modular Circuit** (second track built from `Public/models/roads/road*.glb` tiles) OR skip straight to **Phase 7: Final check and report** (typecheck, build, subpath `/subpath-test/` verification, full audit table, Windows PowerShell 5.1 commands).

## Open Questions / Follow-ups
- **Missing `Textures/colormap.png`:** Still not uploaded (`cars/` and `Props/` display clean fallback tint automatically until uploaded).
- **Phase 6 option:** Do you want the optional second Modular Circuit track using your `roads/road*.glb` tiles, or go straight to Phase 7 final check & report?
