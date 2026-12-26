# Progress Log

Branch: `feature/asset-upgrade` (created from `main` at `0adeea4`).
Do NOT merge or push `main` unless explicitly requested.

## Done
- **Phase 1: Audit (no code changes)** (`203c241`) — Audited all 162 `.glb` files (7.18 MB, 89,855 tris), wrote `docs/ASSET_AUDIT.md`.
- **Phase 2: Asset list and loader** (`29489e2`) — Scaffolded Vite + TypeScript + Three.js (`publicDir: 'Public'`, `base: './'`), `InputAdapter`, `createRaceGame()`, `modelManifest.ts` (162 assets), `modelLoader.ts` (cached, ref-counted, safe disposal, unlit→lit conversion, missing-colormap fallback, wheel pivot rigs).
- **Phase 3: Model inspector (`?inspect=1`)** (`bea4410`) — Turntable inspector for all 162 models with grid, bbox, `+Z` arrow, yaw buttons, lighting toggle, wheel test, inline SVG favicon.
- **Phase 4: Garage and start screen** (`575944f`) — Class tabs, lazy rotating preview, Chaos Grid, Mode/AI/Mute, `?memtest=1` confirming `returnedToBaseline: true` (`6 geom / 2 tex → baseline` across 12 same-car swaps and 20 distinct cars).
- **Phase 5: Dress the track** (`325b856`) — Smooth `CatmullRomCurve3` track dressed with 4-section material-merged props, start arch/grandstands shadows, instanced knockable cones & boxes, AI rivals, checkpointed laps, touch `InputAdapter`, exact DPR & Low/High quality toggle, stats panel, `visibilitychange` pause, and `[hidden]` CSS fix.
- **Phase 7: Final check and report** (`db7b110`)
  - `npm run typecheck` (0 errors) and `npm run build` (4.66s).
  - `/subpath-test/` strict case-sensitive check: **163 / 163** HEAD checks `200 OK`, browser checks clean with 0 JS errors (1 expected 404 HEAD probe for missing `models/Props/Textures/colormap.png`).
  - Asset usage: **29** in Garage + **25** on Track + **108** skipped (available in `?inspect=1`) = **162**.
- **Follow-up (docs, `Corner High` stats, and push `feature/asset-upgrade`)**
  - Checked exact-case `Public/models/cars/Textures/colormap.png` and `Public/models/Props/Textures/colormap.png`: **still not present** (pending upload; loader continues using fallback tint cleanly).
  - Measured **`Corner High (+shadows)`** on `http://localhost:4173/?shot=corner&stats=1` after toggling `#hud-quality` (0 console errors):
    - `Low`: `91 / 150` draw calls, `26,234 / 150k` tris, `91` geometries, `8` textures, `201` props (`23` knock), `8` software fps.
    - `High (+shadows)`: **`97 / 150` draw calls, `41,434 / 150k` tris, `97` geometries, `9` textures, `326` props (`23` knock), `5` software fps** (`DPR 1.00`).
    - Real laptop (AMD Radeon, 512 MB VRAM) and mid-range phone FPS: **not verified**.
  - Added `README.md` with separate-line PowerShell 5.1 commands, diagnostic URLs (`?inspect=1`, `?memtest=1`, `?shot=...&stats=1`), `InputAdapter` / `createRaceGame()` porting notes, and Kenney CC0 1.0 license note (noting no license file is bundled yet).
  - Pushing `feature/asset-upgrade` to `origin` (no Pages workflow created, `main` untouched).

## Performance Table (Combined Phase 5 + Follow-up)
| Viewpoint | Quality | Draw Calls (≤ 150) | Triangles (≤ 150k aim / 250k cap) | Geometries | Textures | Props (Knock) | Software FPS |
|---|---|---:|---:|---:|---:|---:|---:|
| Start line | Low | 84 / 150 | 25,186 / 150k | 84 | 7 | 201 (23) | 6 fps |
| Start line | High (+shadows) | 90 / 150 | 36,870 / 150k | 90 | 8 | 326 (23) | 3 fps |
| Corner | Low | 91 / 150 | 26,234 / 150k | 91 | 8 | 201 (23) | 8–9 fps |
| Corner | High (+shadows) | 97 / 150 | 41,434 / 150k | 97 | 9 | 326 (23) | 5 fps |
| Far side | Low | 28 / 150 | 16,396 / 150k | 28 | 5 | 201 (23) | 11 fps |
| Far side | High (+shadows) | 30 / 150 | 24,394 / 150k | 79 | 6 | 326 (23) | 7 fps |

*Laptop (AMD Radeon, 512 MB VRAM) and mid-range phone FPS: **not verified**.*

## Next (User Follow-ups)
- Upload `Textures/colormap.png` into `Public/models/cars/Textures/` and `Public/models/Props/Textures/` (exact case), then confirm `flipY = false` and `THREE.SRGBColorSpace` in `modelLoader.ts` and check `cars-race`, `cars-suv`, `props-cone` show `OK` in `?inspect=1`.
- Test on real laptop and mid-range phone over Wi-Fi.
- Optional: Phase 6 Modular Circuit from the 58 `Public/models/roads/road*.glb` tiles.
- Optional: Bundle license file(s) confirming asset pack terms.
