import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  MODEL_MANIFEST,
  type AssetCategory,
  type ModelAssetEntry,
} from '../assets/modelManifest';
import {
  modelLoader,
  type LoadedModelHandle,
  type MaterialLightingMode,
} from '../assets/modelLoader';

const CATEGORY_LABELS: Record<'all' | AssetCategory, string> = {
  all: 'All',
  race: 'Race Cars',
  kart: 'Karts',
  street: 'Street & Fun',
  road: 'Road Tiles',
  landmark: 'Landmarks',
  prop: 'Props',
  part: 'Parts',
};

const YAW_PRESETS: Array<{ deg: number; rad: number }> = [
  { deg: 0, rad: 0 },
  { deg: 90, rad: Math.PI / 2 },
  { deg: 180, rad: Math.PI },
  { deg: -90, rad: -Math.PI / 2 },
];

function formatRad(rad: number): string {
  if (Math.abs(rad) < 1e-6) return '0';
  return Number(rad.toFixed(4)).toString();
}

function statusBadge(status: LoadedModelHandle['status']): { text: string; cls: string } {
  if (status === 'ok') return { text: 'OK', cls: 'badge-ok' };
  if (status === 'missing-texture') return { text: 'Missing texture', cls: 'badge-warn' };
  return { text: 'Error', cls: 'badge-err' };
}

export function mountModelInspector(container: HTMLElement): () => void {
  const params = new URLSearchParams(window.location.search);
  const initialModelId = params.get('model');

  container.innerHTML = `
    <div class="insp-root">
      <div class="insp-canvas-host" id="insp-canvas"></div>

      <header class="insp-topbar">
        <div class="insp-title-row">
          <a class="insp-back" href="./">← Menu</a>
          <h1>Model Inspector</h1>
          <span class="insp-count" id="insp-count">0 / 0</span>
        </div>
        <div class="insp-controls-row">
          <select id="insp-cat" aria-label="Category"></select>
          <input id="insp-search" type="search" placeholder="Search model..." aria-label="Search model" />
          <select id="insp-select" aria-label="Model"></select>
          <button id="insp-prev" type="button">← Prev</button>
          <button id="insp-next" type="button">Next →</button>
        </div>
      </header>

      <aside class="insp-panel" id="insp-panel">
        <div class="insp-header-line">
          <div class="insp-name" id="insp-name">Loading…</div>
          <span class="badge" id="insp-status">…</span>
        </div>
        <div class="insp-file" id="insp-file"></div>
        <div class="insp-kv" id="insp-kv"></div>
        <div class="insp-missing" id="insp-missing" hidden></div>

        <div class="insp-section">
          <div class="insp-label">Facing correction (align front to bright +Z arrow)</div>
          <div class="insp-btn-group" id="insp-yaw-btns"></div>
          <code class="insp-snippet" id="insp-snippet">yawOffsetRad: 0</code>
        </div>

        <div class="insp-section">
          <div class="insp-label">Material lighting preview</div>
          <div class="insp-btn-group" id="insp-light-btns">
            <button type="button" data-mode="standard" class="active">Standard</button>
            <button type="button" data-mode="lambert">Lambert</button>
            <button type="button" data-mode="original">Original</button>
          </div>
        </div>

        <div class="insp-section insp-toggles">
          <label><input type="checkbox" id="insp-turntable" /> Spin turntable</label>
          <label><input type="checkbox" id="insp-wheels" checked /> Test wheels</label>
          <label><input type="checkbox" id="insp-bbox" checked /> Bounding box</label>
        </div>

        <div class="insp-mem" id="insp-mem"></div>
      </aside>

      <div class="insp-legend">
        <span class="dot-z"></span> +Z forward arrow &nbsp;·&nbsp; Drag to orbit · Scroll to zoom · ←/→ switch
      </div>
    </div>
  `;

  const canvasHost = container.querySelector<HTMLDivElement>('#insp-canvas')!;
  const catSelect = container.querySelector<HTMLSelectElement>('#insp-cat')!;
  const searchInput = container.querySelector<HTMLInputElement>('#insp-search')!;
  const modelSelect = container.querySelector<HTMLSelectElement>('#insp-select')!;
  const prevBtn = container.querySelector<HTMLButtonElement>('#insp-prev')!;
  const nextBtn = container.querySelector<HTMLButtonElement>('#insp-next')!;
  const countEl = container.querySelector<HTMLSpanElement>('#insp-count')!;
  const nameEl = container.querySelector<HTMLDivElement>('#insp-name')!;
  const statusEl = container.querySelector<HTMLSpanElement>('#insp-status')!;
  const fileEl = container.querySelector<HTMLDivElement>('#insp-file')!;
  const kvEl = container.querySelector<HTMLDivElement>('#insp-kv')!;
  const missingEl = container.querySelector<HTMLDivElement>('#insp-missing')!;
  const yawBtnsEl = container.querySelector<HTMLDivElement>('#insp-yaw-btns')!;
  const snippetEl = container.querySelector<HTMLElement>('#insp-snippet')!;
  const lightBtnsEl = container.querySelector<HTMLDivElement>('#insp-light-btns')!;
  const turntableCb = container.querySelector<HTMLInputElement>('#insp-turntable')!;
  const wheelsCb = container.querySelector<HTMLInputElement>('#insp-wheels')!;
  const bboxCb = container.querySelector<HTMLInputElement>('#insp-bbox')!;
  const memEl = container.querySelector<HTMLDivElement>('#insp-mem')!;

  // Scene setup
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#111827');

  const camera = new THREE.PerspectiveCamera(45, canvasHost.clientWidth / Math.max(1, canvasHost.clientHeight), 0.05, 500);
  camera.position.set(6, 4, 8);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'default' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(canvasHost.clientWidth, Math.max(1, canvasHost.clientHeight));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  canvasHost.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.maxPolarAngle = Math.PI * 0.495;

  // Lighting
  const hemi = new THREE.HemisphereLight('#dbeafe', '#1f2937', 1.15);
  scene.add(hemi);
  const key = new THREE.DirectionalLight('#fff7ed', 2.0);
  key.position.set(10, 16, 12);
  scene.add(key);
  const rim = new THREE.DirectionalLight('#93c5fd', 0.85);
  rim.position.set(-10, 8, -10);
  scene.add(rim);

  // Ground grid at y = 0
  const grid = new THREE.GridHelper(60, 60, '#475569', '#1e293b');
  scene.add(grid);

  const stage = new THREE.Group();
  scene.add(stage);

  // Bright +Z forward arrow
  const zArrow = new THREE.ArrowHelper(
    new THREE.Vector3(0, 0, 1),
    new THREE.Vector3(0, 0.06, 0),
    4,
    0x22d3ee,
    0.75,
    0.42,
  );
  scene.add(zArrow);

  let boxHelper: THREE.BoxHelper | null = null;
  let activeHandle: LoadedModelHandle | null = null;
  let activeYawRad = 0;
  let lightingMode: MaterialLightingMode = 'standard';
  let loadToken = 0;
  const yawOverrides = new Map<string, number>();

  // Populate category filter
  const counts = new Map<'all' | AssetCategory, number>([['all', MODEL_MANIFEST.length]]);
  for (const entry of MODEL_MANIFEST) {
    counts.set(entry.category, (counts.get(entry.category) ?? 0) + 1);
  }
  (['all', 'race', 'kart', 'street', 'road', 'landmark', 'prop', 'part'] as const).forEach((cat) => {
    const opt = document.createElement('option');
    opt.value = cat;
    opt.textContent = `${CATEGORY_LABELS[cat]} (${counts.get(cat) ?? 0})`;
    catSelect.appendChild(opt);
  });

  // Yaw preset buttons
  for (const preset of YAW_PRESETS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.dataset.deg = String(preset.deg);
    btn.textContent = `${preset.deg}°`;
    btn.addEventListener('click', () => {
      activeYawRad = preset.rad;
      if (activeHandle) {
        yawOverrides.set(activeHandle.entry.id, activeYawRad);
        activeHandle.setYawOffset(activeYawRad);
        updateHelpers();
      }
      updateYawUI();
    });
    yawBtnsEl.appendChild(btn);
  }

  function updateYawUI(): void {
    const activeDeg = Math.round((activeYawRad * 180) / Math.PI);
    yawBtnsEl.querySelectorAll('button').forEach((btn) => {
      const d = Number(btn.dataset.deg);
      btn.classList.toggle('active', d === activeDeg);
    });
    snippetEl.textContent = `"yawOffsetRad": ${formatRad(activeYawRad)}  // ${activeDeg}°`;
  }

  function updateHelpers(): void {
    if (boxHelper) {
      scene.remove(boxHelper);
      boxHelper.geometry.dispose();
      (boxHelper.material as THREE.Material).dispose();
      boxHelper = null;
    }
    if (!activeHandle) return;
    activeHandle.root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(activeHandle.root);
    const size = new THREE.Vector3();
    box.getSize(size);

    if (bboxCb.checked) {
      boxHelper = new THREE.BoxHelper(activeHandle.root, 0xfbbf24);
      scene.add(boxHelper);
    }

    const arrowLen = Math.max(2.2, box.max.z + Math.max(1.2, size.z * 0.45));
    const headLen = Math.min(1.2, Math.max(0.35, arrowLen * 0.18));
    zArrow.position.set(0, 0.06, 0);
    zArrow.setLength(arrowLen, headLen, headLen * 0.58);
  }

  function frameModel(handle: LoadedModelHandle): void {
    handle.root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(handle.root);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxDim = Math.max(size.x, size.y, size.z, 1);
    const dist = maxDim * 1.9;
    controls.target.copy(center);
    camera.position.set(center.x + dist * 0.72, center.y + dist * 0.48, center.z + dist * 0.85);
    camera.near = Math.max(0.05, maxDim * 0.01);
    camera.far = Math.max(250, maxDim * 30);
    camera.updateProjectionMatrix();
    controls.update();

    const gridScale = Math.max(1, Math.ceil((maxDim * 3) / 60));
    grid.scale.setScalar(gridScale);
  }

  function updateMemoryUI(): void {
    const info = renderer.info.memory;
    const cacheStats = modelLoader.getCacheStats();
    memEl.textContent =
      `GPU mem: ${info.geometries} geom · ${info.textures} tex | ` +
      `Cache: ${cacheStats.cachedModels} model(s), ${cacheStats.activeRefs} ref(s)`;
  }

  let filtered: ModelAssetEntry[] = [...MODEL_MANIFEST];
  let currentIndex = 0;

  function rebuildFilter(preserveId?: string): void {
    const cat = catSelect.value as 'all' | AssetCategory;
    const q = searchInput.value.trim().toLowerCase();
    filtered = MODEL_MANIFEST.filter((e) => {
      if (cat !== 'all' && e.category !== cat) return false;
      if (q && !e.displayName.toLowerCase().includes(q) && !e.path.toLowerCase().includes(q) && !e.id.includes(q)) {
        return false;
      }
      return true;
    });

    modelSelect.innerHTML = '';
    filtered.forEach((e, i) => {
      const opt = document.createElement('option');
      opt.value = String(i);
      opt.textContent = `${e.displayName} [${e.category}]`;
      modelSelect.appendChild(opt);
    });

    if (filtered.length === 0) {
      countEl.textContent = '0 / 0';
      return;
    }

    let nextIdx = 0;
    if (preserveId) {
      const found = filtered.findIndex((e) => e.id === preserveId);
      if (found >= 0) nextIdx = found;
    }
    currentIndex = nextIdx;
    modelSelect.value = String(currentIndex);
    void showCurrentModel();
  }

  async function showCurrentModel(): Promise<void> {
    if (filtered.length === 0) return;
    const entry = filtered[currentIndex];
    const token = ++loadToken;
    countEl.textContent = `${currentIndex + 1} / ${filtered.length}`;
    modelSelect.value = String(currentIndex);
    nameEl.textContent = entry.displayName;
    fileEl.textContent = entry.path;

    const handle = await modelLoader.acquire(entry, {
      lightingMode,
      castShadow: false,
      receiveShadow: false,
    });

    if (token !== loadToken) {
      handle.release();
      return;
    }

    if (activeHandle) {
      stage.remove(activeHandle.root);
      activeHandle.release();
      activeHandle = null;
    }

    activeHandle = handle;
    stage.rotation.y = 0;
    activeYawRad = yawOverrides.get(entry.id) ?? entry.yawOffsetRad;
    handle.setYawOffset(activeYawRad);
    stage.add(handle.root);

    const badge = statusBadge(handle.status);
    statusEl.textContent = badge.text;
    statusEl.className = `badge ${badge.cls}`;

    const m = handle.metrics;
    const wheelsText = handle.wheelRig
      ? handle.wheelRig.wheels.map((w) => w.name).join(', ')
      : entry.wheelNodeNames.length
        ? entry.wheelNodeNames.join(', ')
        : '—';

    kvEl.innerHTML = `
      <div><span>Category</span><strong>${CATEGORY_LABELS[entry.category]}</strong></div>
      <div><span>Size (W×H×L)</span><strong>${m.width.toFixed(2)} × ${m.height.toFixed(2)} × ${m.length.toFixed(2)} m</strong></div>
      <div><span>Raw GLB</span><strong>${m.rawWidth.toFixed(2)} × ${m.rawHeight.toFixed(2)} × ${m.rawLength.toFixed(2)} (minY ${m.rawMinY.toFixed(3)})</strong></div>
      <div><span>Verts / Tris</span><strong>${m.vertices.toLocaleString()} / ${m.triangles.toLocaleString()}</strong></div>
      <div><span>Meshes</span><strong>${m.meshes}</strong></div>
      <div><span>Wheels</span><strong class="insp-wrap">${wheelsText}</strong></div>
    `;

    if (handle.status === 'missing-texture') {
      missingEl.hidden = false;
      missingEl.textContent = `Missing: ${handle.missingTextures.join(', ')} — showing fallback tint.`;
    } else if (handle.status === 'error') {
      missingEl.hidden = false;
      missingEl.textContent = `Load error: ${handle.errorMessage ?? 'unknown'}`;
    } else {
      missingEl.hidden = true;
      missingEl.textContent = '';
    }

    const url = new URL(window.location.href);
    url.searchParams.set('inspect', '1');
    url.searchParams.set('model', entry.id);
    window.history.replaceState({}, '', url);

    updateYawUI();
    updateHelpers();
    frameModel(handle);
    updateMemoryUI();
  }

  // Event wiring
  catSelect.addEventListener('change', () => rebuildFilter());
  searchInput.addEventListener('input', () => rebuildFilter(filtered[currentIndex]?.id));
  modelSelect.addEventListener('change', () => {
    currentIndex = Number(modelSelect.value) || 0;
    void showCurrentModel();
  });
  prevBtn.addEventListener('click', () => {
    if (!filtered.length) return;
    currentIndex = (currentIndex - 1 + filtered.length) % filtered.length;
    void showCurrentModel();
  });
  nextBtn.addEventListener('click', () => {
    if (!filtered.length) return;
    currentIndex = (currentIndex + 1) % filtered.length;
    void showCurrentModel();
  });
  bboxCb.addEventListener('change', updateHelpers);
  lightBtnsEl.querySelectorAll('button').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.getAttribute('data-mode') as MaterialLightingMode;
      lightingMode = mode;
      lightBtnsEl.querySelectorAll('button').forEach((b) => b.classList.toggle('active', b === btn));
      void showCurrentModel();
    });
  });

  const onKeyDown = (e: KeyboardEvent): void => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
    if (e.key === 'ArrowLeft') {
      prevBtn.click();
    } else if (e.key === 'ArrowRight') {
      nextBtn.click();
    } else if (e.key.toLowerCase() === 'r' && activeHandle) {
      stage.rotation.y = 0;
      frameModel(activeHandle);
    }
  };
  window.addEventListener('keydown', onKeyDown);

  const onResize = (): void => {
    const w = canvasHost.clientWidth;
    const h = Math.max(1, canvasHost.clientHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };
  window.addEventListener('resize', onResize);

  // Render loop
  let rafId = 0;
  let lastTs = performance.now();
  let lastMemUpdate = 0;
  let wheelPhase = 0;
  const tick = (now: number): void => {
    rafId = requestAnimationFrame(tick);
    const dt = Math.min(0.05, Math.max(0, (now - lastTs) / 1000));
    lastTs = now;

    if (turntableCb.checked) {
      stage.rotation.y += dt * 0.5;
    }
    if (wheelsCb.checked && activeHandle?.wheelRig) {
      wheelPhase += dt * 1.4;
      activeHandle.updateWheels(8.0, Math.sin(wheelPhase) * 0.35, dt);
    }
    if (boxHelper) {
      boxHelper.update();
    }
    controls.update();
    renderer.render(scene, camera);
    if (now - lastMemUpdate > 500) {
      lastMemUpdate = now;
      updateMemoryUI();
    }
  };
  rafId = requestAnimationFrame(tick);

  // Initial selection
  rebuildFilter(initialModelId ?? 'roads-race-car-red');

  return () => {
    cancelAnimationFrame(rafId);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('resize', onResize);
    if (activeHandle) {
      stage.remove(activeHandle.root);
      activeHandle.release();
      activeHandle = null;
    }
    if (boxHelper) {
      boxHelper.geometry.dispose();
      (boxHelper.material as THREE.Material).dispose();
    }
    controls.dispose();
    renderer.dispose();
    renderer.domElement.remove();
  };
}
