# Asset Audit — Phase 1

Audit performed on branch `feature/asset-upgrade` (base commit `0adeea4`) with zero code changes and no packages installed.
Inspection used a temporary read-only Node.js script parsing every `.glb` binary header, JSON chunk, scene transforms, vertex positions, and embedded PNG headers.

## 1. Repository & Assumption Check

| Assumption | Actual State in Repo | Action Required |
|---|---|---|
| Vite + TypeScript + Three.js project | **Not present.** Repo contains only `Public/models/` (162 `.glb` files). No `package.json`, `vite.config.*`, `tsconfig.json`, `index.html`, or `src/` exist. | Confirm whether to scaffold a new Vite + TypeScript + Three.js game from scratch in this repo (preserving the `InputAdapter` and `createRaceGame()` contracts), or if existing game code lives on another repo/branch/local folder. |
| `InputAdapter` in `src/input/types.ts` | **Not present** (no `src/` directory). | Cannot audit existing interface until code is provided or scaffolded. |
| `createRaceGame()` API | **Not present** (no `src/` directory). | Cannot audit existing API until code is provided or scaffolded. |
| `public/` static assets folder | Folder is named **`Public/` (capital P)**, and subfolder is **`Public/models/Props/` (capital P)** while `cars/` and `roads/` are lowercase. | On Linux and GitHub Pages, paths are **case-sensitive**. Vite's default `publicDir` is lowercase `public`, so either configure `publicDir: 'Public'` in `vite.config.ts` (without renaming original files) and always reference exact casing (`models/Props/...`), or tell me if you want `Public/` renamed. |
| Git status & commits | Clean working tree on `main` (`0adeea4`, 6 commits total). Commits `ec3a77a` / `0a64743` briefly created and deleted a file named `public`. | Branch `feature/asset-upgrade` created at `0adeea4`. |

## 2. File Inventory & Health Checks

- **File extensions found:** **162 `.glb`** files only.
- **Other formats found:** **0** `.gltf`, `.bin`, `.png`, `.jpg`, `.webp`, `.obj`, `.fbx`, `.dae`, `.stl`, or `.zip` files.
- **Total asset size:** **7.18 MB** (7,528,920 bytes) across 162 files — well under the **15 MB** initial download target (and even smaller once only race-needed assets load).
- **Total triangles (if all 162 loaded once):** **89,855** (average ~555 tris/model).
- **Git tracking:** **162 / 162** files are tracked by Git. **0** untracked files.
- **GitHub 100 MB limit:** **0** files exceed 100 MB. Largest file is `Public/models/cars/garbage-truck.glb` (**261.9 KB**).
- **Exact duplicate files (SHA-256):** **0** duplicates.
- **Duplicate basenames (case-insensitive):** **0**.
- **GLB parse / integrity checks:** **0** invalid headers, **0** missing normals, **0** non-triangle primitive modes, **0** animations, **0** skins.
- **Negative-scale nodes / mirrored transforms:** **0** files have negative scales or negative matrix determinants. (One file, `Public/models/roads/roadStraightLongBump.glb`, has a positive non-1 scale node `[1, 0.5, 0.5]`.)
- **External `.gltf` references:** N/A (0 `.gltf` files). However, **50 `.glb` files** contain an **external image URI** — see critical blocker below.
- **Non-web / unused files in `Public/`:** **0** non-web files (`.zip`, `.fbx`, `.obj`, `.stl`, source files) are in `Public/`. However, Vite copies all of `publicDir` into `dist/`:
  - `Public/models/Props/debris-*.glb` (14 files) and `wheel-*.glb` (8 files) = **~0.38 MB** are not loaded directly as standalone vehicles/props unless you use them for crash debris or spare parts.
  - `Public/models/roads/` includes 58 road tile GLBs (**0.61 MB**) which are not needed for the smooth spline track (Phase 5) unless used for Phase 6 Modular Circuit.
  - Total `Public/` size is **7.18 MB**, which is light for mobile storage/hosting, and the game will only *fetch* the files it actually loads at runtime.
- **License files:** **None found** in the repository (no `LICENSE`, `README`, or `.txt` files, and no glTF `asset.copyright` metadata). Based on naming and exporters (`UnityGLTF` / `UniGLTF-1.24`, `tankcoBanner`, `kart-oobi..oozi`, `race.glb`, `grandStand*.glb`), the models appear to come from **Kenney Car Kit** (`cars/`, `Props/`) and **Kenney Racing Kit** (`roads/`) — **not verified** without the original license files. Recommend confirming attribution/license terms and placing the license file outside `Public/` (e.g. `docs/ASSET_LICENSES.md`).

## 3. Critical Issues & Technical Findings

### Critical Blocker: Missing External Texture `Textures/colormap.png` (50 of 162 files)
Every single model in `Public/models/cars/` (**25 files**) and `Public/models/Props/` (**25 files**) was exported by `UnityGLTF` with an **external image URI** instead of an embedded texture:

```json
"images": [{ "uri": "Textures/colormap.png", "name": "colormap" }]
```

Neither `Public/models/cars/Textures/colormap.png` nor `Public/models/Props/Textures/colormap.png` exists in this repository.
When Three.js `GLTFLoader` loads any of those 50 GLBs, it will request:
- `<base>/models/cars/Textures/colormap.png` (404)
- `<base>/models/Props/Textures/colormap.png` (404)

Because the UV coordinates index a palette atlas, all 25 vehicles in `cars/` and all 25 props in `Props/` (including cones, boxes, wheels, and debris) will fail to load their colors and appear white/black/untextured.

**Options to fix (you choose before Phase 2):**
1. **Add the original `colormap.png`** (exact case: `Textures/colormap.png`) into both `Public/models/cars/Textures/` and `Public/models/Props/Textures/` (or into one shared path if I override texture loading in `modelLoader.ts`).
2. **Temporarily use the 4 self-contained race cars** in `Public/models/roads/raceCar{Green,Orange,Red,White}.glb` (which have solid-color materials and zero missing textures) until you supply `colormap.png`.

### Other Important Findings
1. **All 112 `Public/models/roads/*.glb` files use `KHR_materials_unlit`.**
   - Unlit materials ignore scene lights and do not receive shadows. In Three.js they load as `MeshBasicMaterial`.
   - For Phase 5, we should clone/convert them (or map their base color / texture) into `MeshStandardMaterial` (or `MeshLambertMaterial` for Low quality) so grandstands, trees, barriers, and road props respond to lighting and shadows.
2. **Off-center origins on all 112 `Public/models/roads/*.glb` files.**
   - Example: `roadStraight.glb` spans `x: [-0.35, 0.65]`, `z: [-1.65, -0.65]`, `y: [-0.01, 0.01]`.
   - Example: `treeLarge.glb` spans `x: [-0.528, -0.172]`, `z: [-0.856, -0.444]`, `y: [-0.01, 1.497]`.
   - Example: `roadStraightBridgeMid.glb` has `minY = 0.383` (elevated deck — must NOT be grounded to `y = 0` automatically when assembling a bridge).
   - Example: `billboardLower.glb` has `minY = -0.04`, and `raceCar*.glb` have `minY = -0.034`.
   - All `Public/models/cars/*.glb` are cleanly grounded at `minY = 0`.
   - All `Public/models/Props/wheel-*.glb` and `debris-tire.glb` are centered vertically on the axle (`minY = -radius`).
   - Phase 2's wrapper group should center X/Z as well as grounding `minY = 0` (with an option to preserve `minY` for elevated bridge decks).
3. **Separate wheel nodes & facing direction clues.**
   - **24 of 25** `cars/*.glb` have exactly 4 wheel nodes: `wheel-front-left`, `wheel-front-right`, `wheel-back-left`, `wheel-back-right`.
   - **`cars/suv.glb`** has **5** wheel nodes: the 4 driving wheels **plus `wheel-back`** (tailgate spare tire at `[0, 0.5, -1.05]`) — exclude `wheel-back` from spinning/steering!
   - **4 `roads/raceCar*.glb`** have 4 camelCase wheel nodes: `wheelFrontLeft`, `wheelFrontRight`, `wheelBackLeft`, `wheelBackRight`.
   - In checked samples (`race.glb`, `suv.glb`, `kart-oobi.glb`, `raceCarRed.glb`), front wheels sit at **+Z** and back wheels at **−Z** (left at **+X**, right at **−X**), strongly indicating they already face **+Z**. We will visually verify all 29 vehicles in Phase 3 (`?inspect=1`).
4. **Embedded textures in `roads/*.glb` (3 unique PNGs, all tiny).**
   - `tankcoBanner`: **256×128** PNG (3.9 KB, ~175 KB VRAM w/ mipmaps), embedded identically (SHA-256 `a227d4859084`) in **7 files** (`billboard`, `billboardDouble_exclusive`, `billboardLow`, `billboardLower`, `flagTankco`, `pitsGarage`, `pitsGarageClosed`).
   - `net`: **128×128** PNG (3.1 KB, ~87 KB VRAM w/ mipmaps), embedded identically (`b607e305d22f`) in **2 files** (`fenceCurved`, `fenceStraight`, `alphaMode: BLEND`).
   - `checkers`: **128×128** PNG (0.4 KB, ~87 KB VRAM w/ mipmaps), embedded identically (`6ba021820c7a`) in **2 files** (`flagCheckers`, `flagCheckersSmall`).
   - Zero oversized textures (max is 256×128, far below 512/1024 px limits). No 2048 px textures exist.
   - Note: because each GLB embeds its own copy, Three.js will upload duplicate GPU textures (~1.5 MB total across all 11 if not deduplicated, vs ~0.34 MB for 3 unique textures), which is still tiny — and we can deduplicate by texture name/hash in `modelLoader.ts` if desired.
5. **`doubleSided: true` on all 50 `cars/` and `Props/` materials.**
   - Doubles potential fragment overdraw slightly; switching to `FrontSide` can be tested after verifying meshes have no inside-out faces in Phase 3.
6. **Material & extension notes.**
   - All 50 `cars/` + `Props/` GLBs declare `KHR_texture_transform` (with `texCoord: 0`, standard support in Three.js `GLTFLoader`).
   - `cars/*.glb` are 163–262 KB each despite having ~2,000–3,100 triangles because they store ~3,100–5,000 vertices (flat/hard-edge normal splits) and unquantized float attributes.
   - `fenceCurved.glb` and `fenceStraight.glb` use `alphaMode: BLEND` — consider `alphaTest: 0.5` (cutout) if sorting artifacts appear or for faster rendering.
   - Unique material names across all 112 `roads/*.glb` files: **15** (`_defaultMat`, `bark`, `carTire`, `checkers`, `glass`, `grass`, `grey`, `net`, `pylon`, `red`, `road`, `sand`, `tankco`, `wall`, `white`). That means props can be heavily batched/instanced!

## 4. Category Summary

| Category | Count | Total Size | Total Triangles | Texture / Issue Notes |
|---|---:|---:|---:|---|
| Race / Formula cars | 6 | 0.73 MB | 9,740 | 2 missing ext. texture |
| Karts | 5 | 1.14 MB | 13,768 | 5 missing ext. texture |
| Street & Fun | 18 | 3.48 MB | 42,509 | 18 missing ext. texture |
| Road tiles | 58 | 0.61 MB | 8,257 | 0 |
| Landmarks | 23 | 0.44 MB | 6,023 | 0 |
| Repeatable props | 30 | 0.40 MB | 5,088 | 3 missing ext. texture |
| Parts | 22 | 0.38 MB | 4,470 | 22 missing ext. texture |
| **Total** | **162** | **7.18 MB** | **89,855** | **50 missing `Textures/colormap.png`; 112 unlit** |

## 5. Folder Summary

| Folder | Files | Total Size | Total Triangles | Generator | Notes |
|---|---:|---:|---:|---|---|
| `Public/models/cars/` | 25 | 4.94 MB | 60,297 | `UnityGLTF` | All reference missing `Textures/colormap.png`; `minY = 0`; `doubleSided: true` |
| `Public/models/Props/` | 25 | 0.43 MB | 4,938 | `UnityGLTF` | All reference missing `Textures/colormap.png`; wheels centered at `y = 0`; `doubleSided: true` |
| `Public/models/roads/` | 112 | 1.81 MB | 24,620 | `UniGLTF-1.24` | All use `KHR_materials_unlit`; non-centered X/Z origins; 11 embed small PNGs (≤256×128) |

## 6. Optimization Recommendations (Optional — originals untouched)

No optimization is strictly required to meet the **15 MB** download target (all 162 models total **7.18 MB**, and a single race loads only a small subset). However, if you want smaller downloads later (placed in a separate folder such as `Public/models-opt/` only after your approval):

- Use **`--compress quantize`** (NOT Meshopt, since no Meshopt decoder is registered) to shrink float vertex attributes without adding runtime decoder overhead.
- Use **`--flatten false --join false`** on all vehicles so separate wheel nodes (`wheel-front-*`, `wheel-back-*`, `wheelFront*`, `wheelBack*`) remain individually rotatable/steerable.
- Once `Textures/colormap.png` is supplied, ensure it is **≤1024 px** (ideally 512 px for a Kenney-style flat color atlas) and consider sharing a single copy across `cars/` and `Props/`.
- Keep all original files in `Public/models/` untouched.

## 7. Complete Model Inventory (162 files)

### Race / Formula cars (6)

| File | Size | BBox W × H × L | Tris | Meshes | Mats | Textures | Wheel Nodes | Notes |
|---|---:|---|---:|---:|---:|---|---|---|
| `Public/models/cars/race-future.glb` | 169.1 KB | 1.2 × 0.833 × 2.66 | 2068 | 5 | 1 | MISSING ext: `Textures/colormap.png` | `wheel-back-left`, `wheel-back-right`, `wheel-front-left`, `wheel-front-right` | missing external texture; doubleSided |
| `Public/models/cars/race.glb` | 163.4 KB | 1.3 × 0.733 × 2.56 | 1952 | 5 | 1 | MISSING ext: `Textures/colormap.png` | `wheel-front-left`, `wheel-front-right`, `wheel-back-left`, `wheel-back-right` | missing external texture; doubleSided |
| `Public/models/roads/raceCarGreen.glb` | 103.6 KB | 0.729 × 0.397 × 1.346 | 1430 | 5 | 4 | none (solid color) | `wheelBackLeft`, `wheelBackRight`, `wheelFrontLeft`, `wheelFrontRight` | unlit; minY=-0.034 |
| `Public/models/roads/raceCarOrange.glb` | 103.6 KB | 0.729 × 0.397 × 1.346 | 1430 | 5 | 4 | none (solid color) | `wheelBackLeft`, `wheelBackRight`, `wheelFrontLeft`, `wheelFrontRight` | unlit; minY=-0.034 |
| `Public/models/roads/raceCarRed.glb` | 103.6 KB | 0.729 × 0.397 × 1.346 | 1430 | 5 | 4 | none (solid color) | `wheelBackLeft`, `wheelBackRight`, `wheelFrontLeft`, `wheelFrontRight` | unlit; minY=-0.034 |
| `Public/models/roads/raceCarWhite.glb` | 103.4 KB | 0.729 × 0.397 × 1.346 | 1430 | 5 | 3 | none (solid color) | `wheelBackLeft`, `wheelBackRight`, `wheelFrontLeft`, `wheelFrontRight` | unlit; minY=-0.034 |

### Karts (5)

| File | Size | BBox W × H × L | Tris | Meshes | Mats | Textures | Wheel Nodes | Notes |
|---|---:|---|---:|---:|---:|---|---|---|
| `Public/models/cars/kart-oobi.glb` | 245.6 KB | 0.974 × 1.329 × 1.428 | 2884 | 6 | 1 | MISSING ext: `Textures/colormap.png` | `wheel-back-right`, `wheel-front-left`, `wheel-front-right`, `wheel-back-left` | missing external texture; doubleSided |
| `Public/models/cars/kart-oodi.glb` | 225.6 KB | 0.974 × 1.329 × 1.428 | 2726 | 6 | 1 | MISSING ext: `Textures/colormap.png` | `wheel-back-right`, `wheel-back-left`, `wheel-front-left`, `wheel-front-right` | missing external texture; doubleSided |
| `Public/models/cars/kart-ooli.glb` | 227.9 KB | 0.974 × 1.329 × 1.428 | 2706 | 6 | 1 | MISSING ext: `Textures/colormap.png` | `wheel-back-right`, `wheel-front-left`, `wheel-front-right`, `wheel-back-left` | missing external texture; doubleSided |
| `Public/models/cars/kart-oopi.glb` | 230.7 KB | 0.974 × 1.329 × 1.428 | 2726 | 6 | 1 | MISSING ext: `Textures/colormap.png` | `wheel-back-left`, `wheel-front-right`, `wheel-front-left`, `wheel-back-right` | missing external texture; doubleSided |
| `Public/models/cars/kart-oozi.glb` | 235.1 KB | 0.974 × 1.329 × 1.428 | 2726 | 6 | 1 | MISSING ext: `Textures/colormap.png` | `wheel-front-right`, `wheel-front-left`, `wheel-back-right`, `wheel-back-left` | missing external texture; doubleSided |

### Street & Fun (18)

| File | Size | BBox W × H × L | Tris | Meshes | Mats | Textures | Wheel Nodes | Notes |
|---|---:|---|---:|---:|---:|---|---|---|
| `Public/models/cars/ambulance.glb` | 228.1 KB | 1.5 × 1.8 × 3.25 | 2804 | 7 | 1 | MISSING ext: `Textures/colormap.png` | `wheel-front-right`, `wheel-front-left`, `wheel-back-right`, `wheel-back-left` | missing external texture; doubleSided |
| `Public/models/cars/delivery-flat.glb` | 209.4 KB | 1.5 × 1.35 × 3.25 | 2574 | 5 | 1 | MISSING ext: `Textures/colormap.png` | `wheel-back-left`, `wheel-front-left`, `wheel-back-right`, `wheel-front-right` | missing external texture; doubleSided |
| `Public/models/cars/delivery.glb` | 234.6 KB | 1.5 × 1.65 × 3.25 | 2476 | 6 | 1 | MISSING ext: `Textures/colormap.png` | `wheel-front-right`, `wheel-front-left`, `wheel-back-right`, `wheel-back-left` | missing external texture; doubleSided |
| `Public/models/cars/firetruck.glb` | 227.0 KB | 1.5 × 1.7 × 3.4 | 2767 | 6 | 1 | MISSING ext: `Textures/colormap.png` | `wheel-front-right`, `wheel-front-left`, `wheel-back-right`, `wheel-back-left` | missing external texture; doubleSided |
| `Public/models/cars/garbage-truck.glb` | 261.9 KB | 1.6 × 1.6 × 3.45 | 3124 | 7 | 1 | MISSING ext: `Textures/colormap.png` | `wheel-front-left`, `wheel-front-right`, `wheel-back-right`, `wheel-back-left` | missing external texture; doubleSided |
| `Public/models/cars/hatchback-sports.glb` | 193.2 KB | 1.3 × 1.1 × 2.85 | 2088 | 5 | 1 | MISSING ext: `Textures/colormap.png` | `wheel-front-right`, `wheel-front-left`, `wheel-back-right`, `wheel-back-left` | missing external texture; doubleSided |
| `Public/models/cars/police.glb` | 190.8 KB | 1.5 × 1.3 × 3.1 | 2304 | 6 | 1 | MISSING ext: `Textures/colormap.png` | `wheel-back-left`, `wheel-front-left`, `wheel-back-right`, `wheel-front-right` | missing external texture; doubleSided |
| `Public/models/cars/sedan-sports.glb` | 173.5 KB | 1.3 × 1.1 × 2.55 | 2088 | 6 | 1 | MISSING ext: `Textures/colormap.png` | `wheel-back-right`, `wheel-back-left`, `wheel-front-left`, `wheel-front-right` | missing external texture; doubleSided |
| `Public/models/cars/sedan.glb` | 168.2 KB | 1.5 × 1.3 × 2.55 | 2032 | 5 | 1 | MISSING ext: `Textures/colormap.png` | `wheel-front-right`, `wheel-back-left`, `wheel-back-right`, `wheel-front-left` | missing external texture; doubleSided |
| `Public/models/cars/suv-luxury.glb` | 171.8 KB | 1.5 × 1.3 × 2.85 | 2086 | 5 | 1 | MISSING ext: `Textures/colormap.png` | `wheel-back-right`, `wheel-front-right`, `wheel-front-left`, `wheel-back-left` | missing external texture; doubleSided |
| `Public/models/cars/suv.glb` | 202.7 KB | 1.5 × 1.3 × 2.7 | 2474 | 6 | 1 | MISSING ext: `Textures/colormap.png` | `wheel-back`, `wheel-back-left`, `wheel-back-right`, `wheel-front-left`, `wheel-front-right` | missing external texture; doubleSided; includes spare wheel-back |
| `Public/models/cars/taxi.glb` | 171.5 KB | 1.5 × 1.5 × 2.75 | 2072 | 5 | 1 | MISSING ext: `Textures/colormap.png` | `wheel-front-right`, `wheel-front-left`, `wheel-back-left`, `wheel-back-right` | missing external texture; doubleSided |
| `Public/models/cars/tractor-police.glb` | 191.7 KB | 1.342 × 1.702 × 2.302 | 2278 | 6 | 1 | MISSING ext: `Textures/colormap.png` | `wheel-front-right`, `wheel-front-left`, `wheel-back-right`, `wheel-back-left` | missing external texture; doubleSided |
| `Public/models/cars/tractor-shovel.glb` | 217.4 KB | 1.661 × 1.512 × 2.47 | 2646 | 6 | 1 | MISSING ext: `Textures/colormap.png` | `wheel-back-left`, `wheel-back-right`, `wheel-front-left`, `wheel-front-right` | missing external texture; doubleSided |
| `Public/models/cars/tractor.glb` | 171.8 KB | 1.342 × 1.602 × 2.202 | 2044 | 5 | 1 | MISSING ext: `Textures/colormap.png` | `wheel-front-right`, `wheel-front-left`, `wheel-back-right`, `wheel-back-left` | missing external texture; doubleSided |
| `Public/models/cars/truck-flat.glb` | 202.6 KB | 1.5 × 1.3 × 2.745 | 2488 | 5 | 1 | MISSING ext: `Textures/colormap.png` | `wheel-front-left`, `wheel-front-right`, `wheel-back-right`, `wheel-back-left` | missing external texture; doubleSided |
| `Public/models/cars/truck.glb` | 172.2 KB | 1.5 × 1.3 × 2.95 | 2082 | 5 | 1 | MISSING ext: `Textures/colormap.png` | `wheel-front-right`, `wheel-front-left`, `wheel-back-right`, `wheel-back-left` | missing external texture; doubleSided |
| `Public/models/cars/van.glb` | 171.5 KB | 1.5 × 1.35 × 2.75 | 2082 | 5 | 1 | MISSING ext: `Textures/colormap.png` | `wheel-front-right`, `wheel-front-left`, `wheel-back-right`, `wheel-back-left` | missing external texture; doubleSided |

### Road tiles (58)

| File | Size | BBox W × H × L | Tris | Meshes | Mats | Textures | Wheel Nodes | Notes |
|---|---:|---|---:|---:|---:|---|---|---|
| `Public/models/roads/grass.glb` | 1.5 KB | 1 × 0 × 1 | 2 | 1 | 1 | none (solid color) | — | unlit |
| `Public/models/roads/ramp.glb` | 6.8 KB | 0.55 × 0.33 × 0.73 | 94 | 1 | 2 | none (solid color) | — | unlit |
| `Public/models/roads/roadBump.glb` | 8.2 KB | 1 × 0.1 × 2 | 94 | 1 | 3 | none (solid color) | — | unlit |
| `Public/models/roads/roadCornerBridgeLarge.glb` | 20.4 KB | 2 × 0.127 × 2 | 308 | 1 | 3 | none (solid color) | — | unlit |
| `Public/models/roads/roadCornerBridgeLarger.glb` | 20.5 KB | 3 × 0.127 × 3 | 308 | 1 | 3 | none (solid color) | — | unlit |
| `Public/models/roads/roadCornerBridgeSmall.glb` | 17.7 KB | 1 × 0.127 × 1 | 260 | 1 | 3 | none (solid color) | — | unlit |
| `Public/models/roads/roadCornerLarge.glb` | 14.8 KB | 2 × 0.02 × 2 | 216 | 1 | 3 | none (solid color) | — | unlit |
| `Public/models/roads/roadCornerLargeBorder.glb` | 6.7 KB | 2.21 × 0.02 × 2.21 | 76 | 1 | 2 | none (solid color) | — | unlit |
| `Public/models/roads/roadCornerLargeBorderInner.glb` | 6.7 KB | 1 × 0.02 × 1 | 76 | 1 | 2 | none (solid color) | — | unlit |
| `Public/models/roads/roadCornerLargeSand.glb` | 2.5 KB | 2.53 × 0 × 2.53 | 24 | 1 | 1 | none (solid color) | — | unlit |
| `Public/models/roads/roadCornerLargeSandInner.glb` | 2.5 KB | 1 × 0 × 1 | 24 | 1 | 1 | none (solid color) | — | unlit |
| `Public/models/roads/roadCornerLargeWall.glb` | 6.7 KB | 2.58 × 0.04 × 2.58 | 76 | 1 | 2 | none (solid color) | — | unlit |
| `Public/models/roads/roadCornerLargeWallInner.glb` | 7.2 KB | 0.47 × 0.04 × 0.47 | 76 | 1 | 3 | none (solid color) | — | unlit |
| `Public/models/roads/roadCornerLarger.glb` | 12.1 KB | 3 × 0.02 × 3 | 216 | 1 | 3 | none (solid color) | — | unlit |
| `Public/models/roads/roadCornerLargerBorder.glb` | 6.9 KB | 3.21 × 0.02 × 3.21 | 79 | 1 | 2 | none (solid color) | — | unlit |
| `Public/models/roads/roadCornerLargerBorderInner.glb` | 6.7 KB | 2 × 0.02 × 2 | 76 | 1 | 2 | none (solid color) | — | unlit |
| `Public/models/roads/roadCornerLargerSand.glb` | 2.5 KB | 3.53 × 0 × 3.53 | 24 | 1 | 1 | none (solid color) | — | unlit |
| `Public/models/roads/roadCornerLargerSandInner.glb` | 2.5 KB | 2 × 0 × 2 | 24 | 1 | 1 | none (solid color) | — | unlit |
| `Public/models/roads/roadCornerLargerWall.glb` | 6.7 KB | 3.58 × 0.04 × 3.58 | 76 | 1 | 2 | none (solid color) | — | unlit |
| `Public/models/roads/roadCornerLargerWallInner.glb` | 6.8 KB | 1.47 × 0.04 × 1.47 | 76 | 1 | 2 | none (solid color) | — | unlit |
| `Public/models/roads/roadCornerSmall.glb` | 14.3 KB | 1 × 0.02 × 1 | 204 | 1 | 3 | none (solid color) | — | unlit |
| `Public/models/roads/roadCornerSmallBorder.glb` | 6.8 KB | 1.21 × 0.02 × 1.21 | 76 | 1 | 2 | none (solid color) | — | unlit |
| `Public/models/roads/roadCornerSmallSand.glb` | 2.5 KB | 1.53 × 0 × 1.53 | 25 | 1 | 1 | none (solid color) | — | unlit |
| `Public/models/roads/roadCornerSmallSquare.glb` | 18.1 KB | 1 × 0.02 × 1 | 182 | 1 | 3 | none (solid color) | — | unlit |
| `Public/models/roads/roadCornerSmallWall.glb` | 6.7 KB | 1.58 × 0.04 × 1.58 | 76 | 1 | 2 | none (solid color) | — | unlit |
| `Public/models/roads/roadCrossing.glb` | 18.2 KB | 2 × 0.02 × 2 | 266 | 1 | 3 | none (solid color) | — | unlit |
| `Public/models/roads/roadCurved.glb` | 26.9 KB | 1.5 × 0.02 × 2 | 432 | 1 | 3 | none (solid color) | — | unlit |
| `Public/models/roads/roadCurvedSplit.glb` | 36.0 KB | 2 × 0.02 × 2 | 592 | 1 | 3 | none (solid color) | — | unlit |
| `Public/models/roads/roadEnd.glb` | 9.5 KB | 1 × 0.02 × 1.5 | 125 | 1 | 3 | none (solid color) | — | unlit |
| `Public/models/roads/roadPitEntry.glb` | 4.6 KB | 2 × 0.02 × 2 | 34 | 1 | 3 | none (solid color) | — | unlit |
| `Public/models/roads/roadPitGarage.glb` | 5.9 KB | 1 × 0.02 × 1 | 58 | 1 | 3 | none (solid color) | — | unlit |
| `Public/models/roads/roadPitStraight.glb` | 3.4 KB | 1 × 0.02 × 1 | 16 | 1 | 3 | none (solid color) | — | unlit |
| `Public/models/roads/roadPitStraightLong.glb` | 3.4 KB | 1 × 0.02 × 2 | 16 | 1 | 3 | none (solid color) | — | unlit |
| `Public/models/roads/roadRamp.glb` | 3.6 KB | 1 × 0.27 × 1 | 18 | 1 | 3 | none (solid color) | — | unlit |
| `Public/models/roads/roadRampLong.glb` | 3.6 KB | 1 × 0.52 × 2 | 18 | 1 | 3 | none (solid color) | — | unlit |
| `Public/models/roads/roadRampLongCurved.glb` | 27.6 KB | 1 × 0.52 × 2 | 417 | 1 | 3 | none (solid color) | — | unlit |
| `Public/models/roads/roadRampLongCurvedWall.glb` | 30.2 KB | 1 × 0.52 × 2 | 474 | 1 | 3 | none (solid color) | — | unlit |
| `Public/models/roads/roadRampLongWall.glb` | 4.3 KB | 1 × 0.52 × 2 | 30 | 1 | 3 | none (solid color) | — | unlit |
| `Public/models/roads/roadRampWall.glb` | 4.3 KB | 1 × 0.27 × 1 | 30 | 1 | 3 | none (solid color) | — | unlit |
| `Public/models/roads/roadSide.glb` | 6.1 KB | 2 × 0.02 × 2 | 60 | 1 | 3 | none (solid color) | — | unlit |
| `Public/models/roads/roadSplit.glb` | 4.8 KB | 3 × 0.02 × 2 | 37 | 1 | 3 | none (solid color) | — | unlit |
| `Public/models/roads/roadSplitLarge.glb` | 13.2 KB | 2 × 0.02 × 2 | 187 | 1 | 3 | none (solid color) | — | unlit |
| `Public/models/roads/roadSplitLarger.glb` | 18.9 KB | 3 × 0.02 × 3 | 201 | 1 | 3 | none (solid color) | — | unlit |
| `Public/models/roads/roadSplitRound.glb` | 23.7 KB | 3 × 0.02 × 2 | 375 | 1 | 3 | none (solid color) | — | unlit |
| `Public/models/roads/roadSplitRoundLarge.glb` | 32.9 KB | 5 × 0.02 × 3 | 393 | 1 | 3 | none (solid color) | — | unlit |
| `Public/models/roads/roadSplitSmall.glb` | 10.4 KB | 1 × 0.02 × 1 | 134 | 1 | 3 | none (solid color) | — | unlit |
| `Public/models/roads/roadStart.glb` | 13.4 KB | 1.26 × 0.668 × 2 | 182 | 1 | 3 | none (solid color) | — | unlit |
| `Public/models/roads/roadStartPositions.glb` | 5.3 KB | 1 × 0.02 × 2 | 82 | 1 | 3 | none (solid color) | — | unlit |
| `Public/models/roads/roadStraight.glb` | 3.6 KB | 1 × 0.02 × 1 | 18 | 1 | 3 | none (solid color) | — | unlit |
| `Public/models/roads/roadStraightArrow.glb` | 4.1 KB | 1 × 0.02 × 1 | 36 | 1 | 3 | none (solid color) | — | unlit |
| `Public/models/roads/roadStraightBridge.glb` | 5.5 KB | 1 × 0.52 × 1 | 44 | 1 | 4 | none (solid color) | — | unlit |
| `Public/models/roads/roadStraightBridgeMid.glb` | 5.2 KB | 1 × 0.127 × 1 | 48 | 1 | 3 | none (solid color) | — | unlit; minY=0.383 |
| `Public/models/roads/roadStraightBridgeStart.glb` | 5.9 KB | 1 × 0.52 × 1 | 60 | 1 | 3 | none (solid color) | — | unlit |
| `Public/models/roads/roadStraightLong.glb` | 3.6 KB | 1 × 0.02 × 2 | 18 | 1 | 3 | none (solid color) | — | unlit |
| `Public/models/roads/roadStraightLongBump.glb` | 52.7 KB | 1 × 0.26 × 2 | 834 | 1 | 3 | none (solid color) | — | unlit; non-1 scale node |
| `Public/models/roads/roadStraightLongBumpRound.glb` | 9.2 KB | 1 × 0.04 × 2 | 114 | 1 | 3 | none (solid color) | — | unlit |
| `Public/models/roads/roadStraightLongMid.glb` | 9.7 KB | 1 × 0.02 × 2 | 122 | 1 | 3 | none (solid color) | — | unlit |
| `Public/models/roads/roadStraightSkew.glb` | 3.6 KB | 2 × 0.02 × 2 | 18 | 1 | 3 | none (solid color) | — | unlit |

### Landmarks (23)

| File | Size | BBox W × H × L | Tris | Meshes | Mats | Textures | Wheel Nodes | Notes |
|---|---:|---|---:|---:|---:|---|---|---|
| `Public/models/roads/bannerTowerGreen.glb` | 33.2 KB | 0.385 × 1.246 × 0.385 | 426 | 1 | 3 | none (solid color) | — | unlit |
| `Public/models/roads/bannerTowerRed.glb` | 33.2 KB | 0.385 × 1.246 × 0.385 | 426 | 1 | 3 | none (solid color) | — | unlit |
| `Public/models/roads/grandStand.glb` | 12.2 KB | 1 × 0.896 × 1 | 128 | 1 | 4 | none (solid color) | — | unlit |
| `Public/models/roads/grandStandAwning.glb` | 20.1 KB | 1 × 1.385 × 1 | 280 | 1 | 3 | none (solid color) | — | unlit |
| `Public/models/roads/grandStandCovered.glb` | 14.8 KB | 1 × 1.186 × 1.02 | 168 | 1 | 5 | none (solid color) | — | unlit |
| `Public/models/roads/grandStandCoveredRound.glb` | 89.8 KB | 1.637 × 1.186 × 1.637 | 1302 | 1 | 5 | none (solid color) | — | unlit |
| `Public/models/roads/grandStandRound.glb` | 69.4 KB | 1.637 × 0.896 × 1.637 | 1022 | 1 | 4 | none (solid color) | — | unlit |
| `Public/models/roads/overhead.glb` | 9.0 KB | 1.26 × 0.668 × 0.19 | 124 | 1 | 1 | none (solid color) | — | unlit |
| `Public/models/roads/overheadLights.glb` | 25.5 KB | 1.26 × 0.694 × 0.19 | 432 | 1 | 3 | none (solid color) | — | unlit |
| `Public/models/roads/overheadRound.glb` | 8.9 KB | 1.867 × 0.933 × 0.33 | 132 | 1 | 2 | none (solid color) | — | unlit |
| `Public/models/roads/overheadRoundColored.glb` | 7.9 KB | 1.867 × 0.933 × 0.33 | 100 | 1 | 2 | none (solid color) | — | unlit |
| `Public/models/roads/pitsGarage.glb` | 12.7 KB | 1 × 0.7 × 1.09 | 96 | 1 | 4 | embedded `tankcoBanner` (256×128, 3.9 KB) | — | unlit |
| `Public/models/roads/pitsGarageClosed.glb` | 15.8 KB | 1 × 0.7 × 1.09 | 162 | 1 | 5 | embedded `tankcoBanner` (256×128, 3.9 KB) | — | unlit |
| `Public/models/roads/pitsGarageCorner.glb` | 9.6 KB | 1.05 × 0.7 × 1 | 109 | 1 | 5 | none (solid color) | — | unlit |
| `Public/models/roads/pitsOffice.glb` | 8.0 KB | 1 × 0.51 × 1.04 | 88 | 1 | 4 | none (solid color) | — | unlit |
| `Public/models/roads/pitsOfficeCorner.glb` | 9.8 KB | 1.04 × 0.51 × 1.04 | 126 | 1 | 3 | none (solid color) | — | unlit |
| `Public/models/roads/pitsOfficeRoof.glb` | 11.3 KB | 1 × 0.852 × 1.04 | 142 | 1 | 4 | none (solid color) | — | unlit |
| `Public/models/roads/tent.glb` | 6.8 KB | 1 × 0.7 × 1 | 86 | 1 | 2 | none (solid color) | — | unlit |
| `Public/models/roads/tentClosed.glb` | 8.4 KB | 1 × 0.7 × 1 | 110 | 1 | 2 | none (solid color) | — | unlit |
| `Public/models/roads/tentClosedLong.glb` | 8.4 KB | 2 × 0.7 × 1 | 110 | 1 | 2 | none (solid color) | — | unlit |
| `Public/models/roads/tentLong.glb` | 6.8 KB | 2 × 0.7 × 1 | 86 | 1 | 2 | none (solid color) | — | unlit |
| `Public/models/roads/tentRoof.glb` | 10.0 KB | 0.56 × 0.63 × 0.99 | 132 | 1 | 2 | none (solid color) | — | unlit |
| `Public/models/roads/tentRoofDouble.glb` | 15.8 KB | 1.12 × 0.63 × 0.99 | 236 | 1 | 2 | none (solid color) | — | unlit |

### Repeatable props (30)

| File | Size | BBox W × H × L | Tris | Meshes | Mats | Textures | Wheel Nodes | Notes |
|---|---:|---|---:|---:|---:|---|---|---|
| `Public/models/Props/box.glb` | 13.8 KB | 0.715 × 0.715 × 0.715 | 124 | 1 | 1 | MISSING ext: `Textures/colormap.png` | — | missing external texture; doubleSided |
| `Public/models/Props/cone-flat.glb` | 16.3 KB | 0.476 × 0.281 × 0.476 | 172 | 1 | 1 | MISSING ext: `Textures/colormap.png` | — | missing external texture; doubleSided |
| `Public/models/Props/cone.glb` | 16.3 KB | 0.476 × 0.595 × 0.476 | 172 | 1 | 1 | MISSING ext: `Textures/colormap.png` | — | missing external texture; doubleSided |
| `Public/models/roads/barrierRed.glb` | 3.2 KB | 0.25 × 0.131 × 0.123 | 28 | 1 | 1 | none (solid color) | — | unlit |
| `Public/models/roads/barrierWall.glb` | 5.7 KB | 1 × 0.131 × 0.123 | 76 | 1 | 2 | none (solid color) | — | unlit |
| `Public/models/roads/barrierWhite.glb` | 3.2 KB | 0.25 × 0.131 × 0.123 | 28 | 1 | 1 | none (solid color) | — | unlit |
| `Public/models/roads/billboard.glb` | 14.2 KB | 1 × 1 × 0.476 | 136 | 1 | 4 | embedded `tankcoBanner` (256×128, 3.9 KB) | — | unlit |
| `Public/models/roads/billboardDouble_exclusive.glb` | 14.3 KB | 1 × 1 × 0.364 | 126 | 1 | 4 | embedded `tankcoBanner` (256×128, 3.9 KB) | — | unlit |
| `Public/models/roads/billboardLow.glb` | 14.2 KB | 1 × 0.69 × 0.476 | 136 | 1 | 4 | embedded `tankcoBanner` (256×128, 3.9 KB) | — | unlit |
| `Public/models/roads/billboardLower.glb` | 12.2 KB | 0.5 × 0.28 × 0.072 | 72 | 1 | 5 | embedded `tankcoBanner` (256×128, 3.9 KB) | — | unlit; minY=-0.04 |
| `Public/models/roads/camera_exclusive.glb` | 11.3 KB | 0.107 × 0.409 × 0.264 | 136 | 1 | 3 | none (solid color) | — | unlit |
| `Public/models/roads/fenceCurved.glb` | 23.9 KB | 1 × 0.82 × 0.32 | 352 | 1 | 2 | embedded `net` (128×128, 3.1 KB) | — | unlit; alpha:BLEND |
| `Public/models/roads/fenceStraight.glb` | 7.6 KB | 1 × 0.5 × 0.034 | 36 | 1 | 2 | embedded `net` (128×128, 3.1 KB) | — | unlit; alpha:BLEND |
| `Public/models/roads/flagCheckers.glb` | 14.8 KB | 0.197 × 1.25 × 0.035 | 184 | 2 | 4 | embedded `checkers` (128×128, 0.4 KB) | — | unlit |
| `Public/models/roads/flagCheckersSmall.glb` | 10.4 KB | 0.19 × 0.3 × 0.035 | 132 | 1 | 4 | embedded `checkers` (128×128, 0.4 KB) | — | unlit |
| `Public/models/roads/flagGreen.glb` | 16.8 KB | 0.197 × 1.25 × 0.035 | 184 | 2 | 4 | none (solid color) | — | unlit |
| `Public/models/roads/flagRed.glb` | 16.8 KB | 0.197 × 1.25 × 0.035 | 184 | 2 | 4 | none (solid color) | — | unlit |
| `Public/models/roads/flagTankco.glb` | 18.3 KB | 0.197 × 1.25 × 0.035 | 184 | 2 | 4 | embedded `tankcoBanner` (256×128, 3.9 KB) | — | unlit |
| `Public/models/roads/lightColored.glb` | 18.2 KB | 0.071 × 0.646 × 0.109 | 268 | 1 | 6 | none (solid color) | — | unlit |
| `Public/models/roads/lightPostLarge.glb` | 23.0 KB | 0.38 × 0.796 × 0.097 | 340 | 1 | 3 | none (solid color) | — | unlit |
| `Public/models/roads/lightPostModern.glb` | 16.2 KB | 0.049 × 0.781 × 0.178 | 198 | 1 | 2 | none (solid color) | — | unlit |
| `Public/models/roads/lightPost_exclusive.glb` | 16.4 KB | 0.2 × 0.796 × 0.097 | 228 | 1 | 3 | none (solid color) | — | unlit |
| `Public/models/roads/lightRed.glb` | 19.2 KB | 0.071 × 0.713 × 0.109 | 308 | 1 | 5 | none (solid color) | — | unlit |
| `Public/models/roads/lightRedDouble.glb` | 30.7 KB | 0.142 × 0.683 × 0.109 | 560 | 1 | 5 | none (solid color) | — | unlit |
| `Public/models/roads/pylon.glb` | 7.9 KB | 0.12 × 0.132 × 0.12 | 108 | 1 | 1 | none (solid color) | — | unlit |
| `Public/models/roads/radarEquipment.glb` | 19.8 KB | 0.589 × 0.543 × 0.413 | 292 | 1 | 2 | none (solid color) | — | unlit |
| `Public/models/roads/rail.glb` | 5.8 KB | 1 × 0.16 × 0.05 | 68 | 1 | 1 | none (solid color) | — | unlit |
| `Public/models/roads/railDouble.glb` | 8.5 KB | 1 × 0.28 × 0.05 | 112 | 1 | 1 | none (solid color) | — | unlit |
| `Public/models/roads/treeLarge.glb` | 6.8 KB | 0.357 × 1.507 × 0.412 | 72 | 1 | 2 | none (solid color) | — | unlit |
| `Public/models/roads/treeSmall.glb` | 6.8 KB | 0.253 × 1.07 × 0.292 | 72 | 1 | 2 | none (solid color) | — | unlit |

### Parts (22)

| File | Size | BBox W × H × L | Tris | Meshes | Mats | Textures | Wheel Nodes | Notes |
|---|---:|---|---:|---:|---:|---|---|---|
| `Public/models/Props/debris-bolt.glb` | 4.7 KB | 0.173 × 0.26 × 0.2 | 36 | 1 | 1 | MISSING ext: `Textures/colormap.png` | — | missing external texture; doubleSided |
| `Public/models/Props/debris-bumper.glb` | 11.0 KB | 1.3 × 0.4 × 0.45 | 116 | 1 | 1 | MISSING ext: `Textures/colormap.png` | — | missing external texture; doubleSided |
| `Public/models/Props/debris-door-window.glb` | 7.4 KB | 0.188 × 0.9 × 0.8 | 74 | 1 | 1 | MISSING ext: `Textures/colormap.png` | — | missing external texture; doubleSided |
| `Public/models/Props/debris-door.glb` | 6.9 KB | 0.188 × 0.9 × 0.8 | 68 | 1 | 1 | MISSING ext: `Textures/colormap.png` | — | missing external texture; doubleSided |
| `Public/models/Props/debris-drivetrain-axle.glb` | 18.3 KB | 1.204 × 0.296 × 0.348 | 200 | 1 | 1 | MISSING ext: `Textures/colormap.png` | `debris-drivetrain-axle` | missing external texture; doubleSided |
| `Public/models/Props/debris-drivetrain.glb` | 36.0 KB | 1.204 × 0.296 × 1.92 | 412 | 1 | 1 | MISSING ext: `Textures/colormap.png` | — | missing external texture; doubleSided |
| `Public/models/Props/debris-nut.glb` | 4.6 KB | 0.173 × 0.1 × 0.2 | 40 | 1 | 1 | MISSING ext: `Textures/colormap.png` | — | missing external texture; doubleSided |
| `Public/models/Props/debris-plate-a.glb` | 4.9 KB | 0.9 × 0.1 × 0.9 | 40 | 1 | 1 | MISSING ext: `Textures/colormap.png` | — | missing external texture; doubleSided |
| `Public/models/Props/debris-plate-b.glb` | 5.3 KB | 0.9 × 0.2 × 0.9 | 44 | 1 | 1 | MISSING ext: `Textures/colormap.png` | — | missing external texture; doubleSided |
| `Public/models/Props/debris-plate-small-a.glb` | 4.1 KB | 0.45 × 0.1 × 0.45 | 28 | 1 | 1 | MISSING ext: `Textures/colormap.png` | — | missing external texture; doubleSided |
| `Public/models/Props/debris-plate-small-b.glb` | 5.3 KB | 0.45 × 0.2 × 0.45 | 44 | 1 | 1 | MISSING ext: `Textures/colormap.png` | — | missing external texture; doubleSided |
| `Public/models/Props/debris-spoiler-a.glb` | 5.5 KB | 1.1 × 0.3 × 0.237 | 48 | 1 | 1 | MISSING ext: `Textures/colormap.png` | — | missing external texture; doubleSided |
| `Public/models/Props/debris-spoiler-b.glb` | 8.4 KB | 1 × 0.35 × 0.337 | 88 | 1 | 1 | MISSING ext: `Textures/colormap.png` | — | missing external texture; doubleSided |
| `Public/models/Props/debris-tire.glb` | 25.9 KB | 0.35 × 0.6 × 0.6 | 288 | 1 | 1 | MISSING ext: `Textures/colormap.png` | `debris-tire` | missing external texture; doubleSided; minY=-0.3 |
| `Public/models/Props/wheel-dark.glb` | 28.4 KB | 0.4 × 0.6 × 0.6 | 332 | 1 | 1 | MISSING ext: `Textures/colormap.png` | `wheel-dark` | missing external texture; doubleSided; minY=-0.3 |
| `Public/models/Props/wheel-default.glb` | 26.2 KB | 0.4 × 0.6 × 0.6 | 332 | 1 | 1 | MISSING ext: `Textures/colormap.png` | `wheel-default` | missing external texture; doubleSided; minY=-0.3 |
| `Public/models/Props/wheel-racing.glb` | 28.4 KB | 0.4 × 0.6 × 0.6 | 332 | 1 | 1 | MISSING ext: `Textures/colormap.png` | `wheel-racing` | missing external texture; doubleSided; minY=-0.3 |
| `Public/models/Props/wheel-tractor-back.glb` | 35.8 KB | 0.538 × 0.875 × 0.875 | 428 | 1 | 1 | MISSING ext: `Textures/colormap.png` | `wheel-tractor-back` | missing external texture; doubleSided; minY=-0.438 |
| `Public/models/Props/wheel-tractor-dark-back.glb` | 35.8 KB | 0.538 × 0.875 × 0.875 | 428 | 1 | 1 | MISSING ext: `Textures/colormap.png` | `wheel-tractor-dark-back` | missing external texture; doubleSided; minY=-0.438 |
| `Public/models/Props/wheel-tractor-dark-front.glb` | 28.5 KB | 0.369 × 0.539 × 0.539 | 332 | 1 | 1 | MISSING ext: `Textures/colormap.png` | `wheel-tractor-dark-front` | missing external texture; doubleSided; minY=-0.269 |
| `Public/models/Props/wheel-tractor-front.glb` | 28.5 KB | 0.369 × 0.539 × 0.539 | 332 | 1 | 1 | MISSING ext: `Textures/colormap.png` | `wheel-tractor-front` | missing external texture; doubleSided; minY=-0.269 |
| `Public/models/Props/wheel-truck.glb` | 33.5 KB | 0.35 × 0.6 × 0.6 | 428 | 1 | 1 | MISSING ext: `Textures/colormap.png` | `wheel-truck` | missing external texture; doubleSided; minY=-0.3 |
