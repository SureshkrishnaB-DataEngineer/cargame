# Circuit Racer (`cargame`)

A lightweight Vite + TypeScript + Three.js arcade racing game built around the 3D assets in `Public/models/`. Designed to run smoothly on integrated laptop graphics and mid-range phones (`≤ 150` draw calls, `< 42k` triangles in the tested views, `< 1 MB` typical race download).

## Quick Start (Windows PowerShell 5.1)

Run one command per line (do not use `&&`):

```powershell
git checkout feature/asset-upgrade
npm install
npm run typecheck
npm run build
npx vite preview --port 4173
```

Then open `http://localhost:4173/` in your browser.

### Open the Model Inspector

```powershell
Start-Process "http://localhost:4173/?inspect=1"
```

### Test on Your Phone Over Wi-Fi

```powershell
ipconfig
npx vite preview --host 0.0.0.0 --port 4173
```

Find your PC's `IPv4 Address` from `ipconfig` (for example `192.168.1.42`) and open `http://192.168.1.42:4173/` on your phone. If blocked, allow TCP port `4173` on Private networks in Windows Defender Firewall.

## Useful URLs

- `http://localhost:4173/` — Garage & Start Screen (`Race Cars`, `Karts`, `Street & Fun`, `Quick Race · 3 Laps`, `Time Trial`, `0–3` AI rivals, `Chaos Grid`)
- `http://localhost:4173/?inspect=1` — 3D Model Inspector for all 162 manifest models (`0°/90°/180°/-90°` yaw helper, bounding box, `+Z` arrow, wheel rig test, status badges)
- `http://localhost:4173/?memtest=1` — Automated garage memory stability audit (`renderer.info.memory` across 12 same-car swaps and 20 distinct cars)
- `http://localhost:4173/?shot=start&stats=1` — Start-line preview with stats overlay (`start`, `corner`, or `farside`)

## Controls & Future Multiplayer Porting

Game input and lifecycle are intentionally decoupled for future remote phone / multiplayer adapters:

- **`InputAdapter`** (`src/input/types.ts`) — common control contract used by `src/input/keyboard.ts` (`WASD` / Arrows, `Space` handbrake, `R` reset, `P`/`Esc` pause) and `src/input/touch.ts` (auto-enabled on touch devices). Any future WebRTC/WebSocket/remote phone controller only needs to implement `InputAdapter`.
- **`createRaceGame(container, options)`** (`src/game/createRaceGame.ts`) — public game factory accepting an optional `input: InputAdapter`, `mode`, `playerVehicleId`, `aiVehicleIds`, `quality`, and `onExitToGarage`, and exposing `start()`, `pause()`, `resume()`, `restart()`, `setInputAdapter()`, and `dispose()`.

## Assets & License Note

- Models are stored under `Public/models/` (capital `P` preserved; Vite uses `publicDir: 'Public'` and `base: './'` for GitHub Pages subpath compatibility).
- **Pending texture upload:** All 50 GLBs in `Public/models/cars/` and `Public/models/Props/` reference external `Textures/colormap.png`, which is not yet uploaded. Until uploaded to `Public/models/cars/Textures/colormap.png` and `Public/models/Props/Textures/colormap.png` (exact case), the loader applies a clean fallback tint.
- **License:** The assets appear to be from Kenney packs (commonly distributed under **CC0 1.0 Universal**), **however no license file is bundled in this repository yet**. Please verify the original source packages and add the matching license file if you redistribute.

## Docs

- `docs/ASSET_AUDIT.md` — full Phase 1 audit of all 162 `.glb` files
- `docs/PROGRESS.md` — phase-by-phase log and verification results
