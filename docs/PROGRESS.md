# Progress Log

Branch: `feature/asset-upgrade` (created from `main` at `0adeea4`).
Do NOT push, merge, or modify `main` unless explicitly requested.

## Done
- **Phase 1: Audit (no code changes)** (`203c241`) — Audited all 162 `.glb` files (7.18 MB, 89,855 tris), wrote `docs/ASSET_AUDIT.md`.
- **Phase 2: Asset list and loader** (`29489e2`) — Scaffolded Vite + TypeScript + Three.js (`publicDir: 'Public'`, `base: './'`), `InputAdapter`, `createRaceGame()`, `modelManifest.ts` (162 assets), `modelLoader.ts` (cached, ref-counted, safe disposal, unlit→lit conversion, missing-colormap fallback, wheel pivot rigs).
- **Phase 3: Model inspector (`?inspect=1`)** (`bea4410`) — Turntable inspector for all 162 models with grid, bbox, `+Z` arrow, yaw buttons, lighting toggle, wheel test, inline SVG favicon.
- **Phase 4: Garage and start screen** (`575944f`) — Class tabs, lazy rotating preview, Chaos Grid, Mode/AI/Mute, `?memtest=1` confirming `returnedToBaseline: true` (`6 geom / 2 tex → baseline` across 12 same-car swaps and 20 distinct cars).
- **Phase 5: Dress the track** (`325b856`) — Smooth `CatmullRomCurve3` track dressed with 4-section material-merged props, start arch/grandstands shadows, instanced knockable cones & boxes, AI rivals, checkpointed laps, touch `InputAdapter`, exact DPR & Low/High quality toggle, stats panel, `visibilitychange` pause, and `[hidden]` CSS fix.
- **Phase 7: Final check and report**
  - `npm run typecheck`: `tsc --noEmit` — **0 errors**.
  - `npm run build`: **4.66s** (`dist/` built cleanly with all 162 exact-case GLBs).
  - `/subpath-test/` strict case-sensitive verification:
    - HTTP HEAD sweep: **163 / 163** (`index.html` + 162 GLBs) `200 OK`, `0` failed.
    - Browser checks on `http://localhost:4178/subpath-test/`, `/?shot=start&stats=1`, and `/?inspect=1&model=roads-overhead`: all rendered cleanly, **0 JS errors**; only 1 expected `404` for the missing `models/Props/Textures/colormap.png` HEAD probe.
  - Asset usage tally: **29** in Garage + **25** on Track + **108** skipped (available in `?inspect=1`) = **162**.

## Next (Optional / User Follow-ups)
- Upload `Textures/colormap.png` into `Public/models/cars/Textures/` and `Public/models/Props/Textures/` (the loader automatically switches from fallback tint to real textures with zero code changes).
- Test on real laptop (AMD Radeon, 512 MB VRAM) and mid-range phone over Wi-Fi to verify target FPS (60 fps laptop / ≥30 fps phone).
- Optional: Ask to run **Phase 6: Modular Circuit** if you want a second tile-grid track built from the 58 `Public/models/roads/road*.glb` tiles.
- Optional: Review and merge `feature/asset-upgrade` into `main` / push when ready.

## Open Questions
- Confirm licensing/attribution for the 162 GLBs (no license file included in repo).
- Confirm whether kart scale (`1.95 m` tall at `2.1 m` length due to driver head) looks right next to race cars (`1.37 m`).
