import * as THREE from 'three';
import {
  getAssetsByCategory,
  getVehicleAssets,
  type AssetCategory,
  type ModelAssetEntry,
} from '../assets/modelManifest';
import { modelLoader, type LoadedModelHandle } from '../assets/modelLoader';
import { soundManager } from '../audio/sfx';
import { createTrackBase } from '../game/trackCurve';
import type { RaceMode } from '../game/createRaceGame';

export type VehicleClass = Extract<AssetCategory, 'race' | 'kart' | 'street'>;

export interface RaceLaunchConfig {
  mode: RaceMode;
  playerVehicleId: string;
  aiVehicleIds: string[];
  chaosGrid: boolean;
}

export interface GarageOptions {
  onStartRace: (config: RaceLaunchConfig) => void;
}

interface GarageMemoryReport {
  baseline: { geometries: number; textures: number; cachedModels: number; activeRefs: number };
  sameCarSwaps: { iterations: number; start: { geometries: number; textures: number }; end: { geometries: number; textures: number }; maxGeometries: number; maxTextures: number };
  distinctSelections: { count: number; afterRelease: { geometries: number; textures: number; cachedModels: number; activeRefs: number }; maxDuringSwap: { geometries: number; textures: number } };
  returnedToBaseline: boolean;
}

declare global {
  interface Window {
    __runGarageMemoryAudit?: () => Promise<GarageMemoryReport>;
  }
}

const CLASS_TABS: Array<{ id: VehicleClass; label: string }> = [
  { id: 'race', label: 'Race Cars' },
  { id: 'kart', label: 'Karts' },
  { id: 'street', label: 'Street & Fun' },
];

function seededShuffle<T>(items: T[], seed: number): T[] {
  const out = [...items];
  let s = seed >>> 0;
  for (let i = out.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

export function selectRivalVehicleIds(
  playerEntry: ModelAssetEntry,
  count: number,
  chaosGrid: boolean,
  seed = 1337,
): string[] {
  if (count <= 0) return [];
  const pool = chaosGrid
    ? getVehicleAssets().filter((v) => v.id !== playerEntry.id)
    : getAssetsByCategory(playerEntry.category).filter((v) => v.id !== playerEntry.id);

  if (chaosGrid) {
    // Ensure Chaos Grid visibly mixes classes whenever count >= 2.
    const others = getVehicleAssets().filter((v) => v.id !== playerEntry.id);
    const byClass: Record<VehicleClass, ModelAssetEntry[]> = {
      race: seededShuffle(others.filter((v) => v.category === 'race'), seed + 1),
      kart: seededShuffle(others.filter((v) => v.category === 'kart'), seed + 2),
      street: seededShuffle(others.filter((v) => v.category === 'street'), seed + 3),
    };
    const classOrder: VehicleClass[] = ['race', 'kart', 'street'];
    const picks: string[] = [];
    for (let round = 0; picks.length < count && round < 10; round++) {
      for (const cls of classOrder) {
        if (picks.length >= count) break;
        const next = byClass[cls][round];
        if (next) picks.push(next.id);
      }
    }
    return picks;
  }

  const shuffled = seededShuffle(pool, seed);
  const picks: string[] = [];
  for (let i = 0; i < count; i++) {
    picks.push(shuffled[i % Math.max(1, shuffled.length)]?.id ?? playerEntry.id);
  }
  return picks;
}

function statBar(label: string, value: number): string {
  const pct = Math.max(10, Math.min(100, (value / 5) * 100));
  return `
    <div class="stat-row">
      <span>${label}</span>
      <div class="stat-track"><div class="stat-fill" style="width:${pct}%"></div></div>
    </div>
  `;
}

export function mountGarageScreen(container: HTMLElement, options: GarageOptions): () => void {
  const availableTabs = CLASS_TABS.filter((tab) => getAssetsByCategory(tab.id).length > 0);
  let activeClass: VehicleClass = availableTabs[0]?.id ?? 'race';
  let activeVehicle: ModelAssetEntry =
    getAssetsByCategory('race').find((v) => v.id === 'roads-race-car-red') ??
    getAssetsByCategory(activeClass)[0];
  let mode: RaceMode = 'quick-race';
  let rivalCount = 3;
  let chaosGrid = false;
  let disposed = false;
  let loadToken = 0;
  let activePreview: LoadedModelHandle | null = null;

  container.innerHTML = `
    <div class="garage-root">
      <div class="garage-canvas-host" id="garage-canvas"></div>
      <div class="garage-vignette"></div>

      <header class="garage-top">
        <div class="brand">
          <span class="brand-badge">APEX</span>
          <div>
            <h1>Circuit Racer</h1>
            <div class="brand-sub">Select your ride · Ready on the grid</div>
          </div>
        </div>
        <div class="garage-top-actions">
          <button type="button" id="btn-mute" class="icon-btn" title="Toggle audio"></button>
          <a href="?inspect=1" class="ghost-link">Inspector</a>
        </div>
      </header>

      <aside class="garage-panel">
        <div class="class-tabs" id="garage-tabs"></div>
        <div class="car-list" id="garage-car-list"></div>
      </aside>

      <section class="garage-car-card" id="garage-car-card">
        <div class="car-card-title">
          <h2 id="selected-name"></h2>
          <span class="car-class-pill" id="selected-class"></span>
        </div>
        <div class="car-tags" id="selected-tags"></div>
        <div class="car-stats" id="selected-stats"></div>
        <div class="car-note" id="selected-note" hidden></div>
        <div class="car-rivals-preview" id="rivals-preview"></div>
      </section>

      <footer class="garage-bottom">
        <div class="config-group" id="mode-group">
          <button type="button" data-mode="quick-race" class="pill active">Quick Race · 3 Laps</button>
          <button type="button" data-mode="time-trial" class="pill">Time Trial</button>
        </div>

        <div class="config-group" id="rivals-group">
          <span class="cfg-label">AI</span>
          <button type="button" data-rivals="0" class="pill pill-sm">0</button>
          <button type="button" data-rivals="1" class="pill pill-sm">1</button>
          <button type="button" data-rivals="2" class="pill pill-sm">2</button>
          <button type="button" data-rivals="3" class="pill pill-sm active">3</button>
          <button type="button" id="btn-chaos" class="pill pill-chaos">Chaos Grid</button>
        </div>

        <button type="button" id="btn-start" class="start-btn">START RACE</button>
      </footer>
    </div>
  `;

  const canvasHost = container.querySelector<HTMLDivElement>('#garage-canvas')!;
  const tabsEl = container.querySelector<HTMLDivElement>('#garage-tabs')!;
  const carListEl = container.querySelector<HTMLDivElement>('#garage-car-list')!;
  const selectedNameEl = container.querySelector<HTMLHeadingElement>('#selected-name')!;
  const selectedClassEl = container.querySelector<HTMLSpanElement>('#selected-class')!;
  const selectedTagsEl = container.querySelector<HTMLDivElement>('#selected-tags')!;
  const selectedStatsEl = container.querySelector<HTMLDivElement>('#selected-stats')!;
  const selectedNoteEl = container.querySelector<HTMLDivElement>('#selected-note')!;
  const rivalsPreviewEl = container.querySelector<HTMLDivElement>('#rivals-preview')!;
  const modeGroupEl = container.querySelector<HTMLDivElement>('#mode-group')!;
  const rivalsGroupEl = container.querySelector<HTMLDivElement>('#rivals-group')!;
  const chaosBtn = container.querySelector<HTMLButtonElement>('#btn-chaos')!;
  const muteBtn = container.querySelector<HTMLButtonElement>('#btn-mute')!;
  const startBtn = container.querySelector<HTMLButtonElement>('#btn-start')!;

  // Three.js live track preview scene
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#7db4ea');
  scene.fog = new THREE.Fog('#9ac5ee', 120, 340);

  const camera = new THREE.PerspectiveCamera(42, canvasHost.clientWidth / Math.max(1, canvasHost.clientHeight), 0.1, 600);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'default' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
  renderer.setSize(canvasHost.clientWidth, Math.max(1, canvasHost.clientHeight));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  canvasHost.appendChild(renderer.domElement);

  const hemi = new THREE.HemisphereLight('#eff6ff', '#4b6b43', 1.25);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fffbeb', 2.2);
  sun.position.set(42, 65, 36);
  scene.add(sun);
  const fill = new THREE.DirectionalLight('#bfdbfe', 0.7);
  fill.position.set(-30, 18, -28);
  scene.add(fill);

  const track = createTrackBase();
  scene.add(track.group);

  // Turntable pedestal placed on the start straight for showcasing the selected ride.
  const startPoint = track.curve.getPointAt(track.startT);
  const pedestalGroup = new THREE.Group();
  pedestalGroup.position.set(startPoint.x, 0.04, startPoint.z + 6);
  scene.add(pedestalGroup);

  const ringGeo = new THREE.CylinderGeometry(3.7, 3.9, 0.18, 36);
  const ringMat = new THREE.MeshStandardMaterial({
    color: '#1e293b',
    roughness: 0.45,
    metalness: 0.35,
  });
  const ringMesh = new THREE.Mesh(ringGeo, ringMat);
  ringMesh.position.y = 0.09;
  pedestalGroup.add(ringMesh);

  const trimGeo = new THREE.RingGeometry(3.5, 3.72, 36);
  trimGeo.rotateX(-Math.PI / 2);
  const trimMat = new THREE.MeshBasicMaterial({ color: '#38bdf8' });
  const trimMesh = new THREE.Mesh(trimGeo, trimMat);
  trimMesh.position.y = 0.185;
  pedestalGroup.add(trimMesh);

  const turntable = new THREE.Group();
  turntable.position.y = 0.18;
  turntable.rotation.y = Math.PI * 0.18;
  pedestalGroup.add(turntable);

  // Position camera looking slightly past the pedestal down the live track preview.
  camera.position.set(pedestalGroup.position.x + 8.8, 3.6, pedestalGroup.position.z + 8.6);
  camera.lookAt(pedestalGroup.position.x - 1.0, 1.05, pedestalGroup.position.z - 1.5);

  // Render one frame immediately to establish true WebGL baseline memory.
  renderer.render(scene, camera);

  function updateMuteUI(): void {
    const muted = soundManager.isMuted();
    muteBtn.textContent = muted ? '🔇 Muted' : '🔊 Sound';
    muteBtn.classList.toggle('muted', muted);
  }

  function updateConfigUI(): void {
    modeGroupEl.querySelectorAll<HTMLButtonElement>('button[data-mode]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.mode === mode);
    });
    const isTT = mode === 'time-trial';
    rivalsGroupEl.classList.toggle('disabled', isTT);
    rivalsGroupEl.querySelectorAll<HTMLButtonElement>('button[data-rivals]').forEach((btn) => {
      btn.disabled = isTT;
      btn.classList.toggle('active', !isTT && Number(btn.dataset.rivals) === rivalCount);
    });
    chaosBtn.disabled = isTT;
    chaosBtn.classList.toggle('active', !isTT && chaosGrid);

    const rivals = isTT ? [] : selectRivalVehicleIds(activeVehicle, rivalCount, chaosGrid);
    if (isTT) {
      rivalsPreviewEl.textContent = 'Solo hot-lap run · no AI traffic';
    } else if (rivals.length === 0) {
      rivalsPreviewEl.textContent = 'Open track · 0 AI rivals';
    } else {
      const names = rivals
        .map((id) => getVehicleAssets().find((v) => v.id === id)?.displayName ?? id)
        .join(' · ');
      rivalsPreviewEl.textContent = `${chaosGrid ? 'Chaos Grid' : 'Class Rivals'}: ${names}`;
    }
  }

  function renderTabs(): void {
    tabsEl.innerHTML = '';
    for (const tab of availableTabs) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `tab-btn${tab.id === activeClass ? ' active' : ''}`;
      btn.textContent = tab.label;
      btn.addEventListener('click', () => {
        if (activeClass === tab.id) return;
        soundManager.playClick();
        activeClass = tab.id;
        renderTabs();
        renderCarList();
        const first = getAssetsByCategory(activeClass)[0];
        if (first) void selectVehicle(first);
      });
      tabsEl.appendChild(btn);
    }
  }

  function renderCarList(): void {
    carListEl.innerHTML = '';
    const cars = getAssetsByCategory(activeClass);
    for (const car of cars) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `car-item${car.id === activeVehicle.id ? ' active' : ''}`;
      btn.dataset.carId = car.id;
      btn.innerHTML = `
        <span class="car-swatch" style="background:${car.fallbackColor}"></span>
        <span class="car-item-name">${car.displayName}</span>
        ${car.hasExternalColormap ? '<span class="car-warn-dot" title="Missing colormap.png (fallback tint)"></span>' : ''}
      `;
      btn.addEventListener('click', () => {
        soundManager.playClick();
        void selectVehicle(car);
      });
      carListEl.appendChild(btn);
    }
  }

  function updateCarCard(entry: ModelAssetEntry, handleStatus?: LoadedModelHandle['status']): void {
    selectedNameEl.textContent = entry.displayName;
    selectedClassEl.textContent =
      entry.category === 'race' ? 'Race Car' : entry.category === 'kart' ? 'Kart' : 'Street & Fun';
    selectedTagsEl.innerHTML = (entry.stats?.tags ?? [])
      .map((t) => `<span class="tag">${t}</span>`)
      .join('');
    selectedStatsEl.innerHTML =
      statBar('SPD', entry.stats?.speed ?? 3) +
      statBar('ACC', entry.stats?.accel ?? 3) +
      statBar('HND', entry.stats?.handling ?? 3);

    if (handleStatus === 'missing-texture' || entry.hasExternalColormap) {
      selectedNoteEl.hidden = false;
      selectedNoteEl.textContent = 'Fallback tint active (Textures/colormap.png not uploaded yet)';
    } else if (handleStatus === 'error') {
      selectedNoteEl.hidden = false;
      selectedNoteEl.textContent = 'Failed to load model — showing fallback box';
    } else {
      selectedNoteEl.hidden = true;
      selectedNoteEl.textContent = '';
    }
  }

  async function selectVehicle(entry: ModelAssetEntry): Promise<void> {
    activeVehicle = entry;
    const token = ++loadToken;
    carListEl.querySelectorAll<HTMLButtonElement>('.car-item').forEach((el) => {
      el.classList.toggle('active', el.dataset.carId === entry.id);
    });
    updateCarCard(entry);
    updateConfigUI();

    const handle = await modelLoader.acquire(entry, {
      lightingMode: 'standard',
      castShadow: false,
      receiveShadow: false,
    });

    if (disposed || token !== loadToken) {
      handle.release();
      return;
    }

    if (activePreview) {
      turntable.remove(activePreview.root);
      activePreview.release();
      activePreview = null;
    }

    activePreview = handle;
    turntable.add(handle.root);
    updateCarCard(entry, handle.status);
    renderer.render(scene, camera);
  }

  // Controls
  modeGroupEl.querySelectorAll<HTMLButtonElement>('button[data-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      soundManager.playClick();
      mode = btn.dataset.mode as RaceMode;
      updateConfigUI();
    });
  });

  rivalsGroupEl.querySelectorAll<HTMLButtonElement>('button[data-rivals]').forEach((btn) => {
    btn.addEventListener('click', () => {
      soundManager.playClick();
      rivalCount = Number(btn.dataset.rivals);
      updateConfigUI();
    });
  });

  chaosBtn.addEventListener('click', () => {
    soundManager.playClick();
    chaosGrid = !chaosGrid;
    updateConfigUI();
  });

  muteBtn.addEventListener('click', () => {
    soundManager.toggleMute();
    updateMuteUI();
    if (!soundManager.isMuted()) soundManager.playClick();
  });

  startBtn.addEventListener('click', () => {
    soundManager.playClick();
    const effectiveRivals = mode === 'time-trial' ? 0 : rivalCount;
    const aiVehicleIds = selectRivalVehicleIds(activeVehicle, effectiveRivals, chaosGrid);
    options.onStartRace({
      mode,
      playerVehicleId: activeVehicle.id,
      aiVehicleIds,
      chaosGrid,
    });
  });

  const releaseActivePreview = (): void => {
    if (!activePreview) return;
    turntable.remove(activePreview.root);
    activePreview.release();
    activePreview = null;
  };

  // Automated memory check helper for Phase 4 verification.
  window.__runGarageMemoryAudit = async (): Promise<GarageMemoryReport> => {
    releaseActivePreview();
    renderer.render(scene, camera);
    const baseline = {
      geometries: renderer.info.memory.geometries,
      textures: renderer.info.memory.textures,
      ...modelLoader.getCacheStats(),
    };

    // 1. Repeated swaps between the same 3 cars (12 swaps total).
    const samePool = [
      getVehicleAssets().find((v) => v.id === 'roads-race-car-red')!,
      getVehicleAssets().find((v) => v.id === 'cars-race')!,
      getVehicleAssets().find((v) => v.id === 'cars-kart-oobi')!,
    ];
    let sameStart = { geometries: 0, textures: 0 };
    let maxSameGeom = 0;
    let maxSameTex = 0;
    for (let i = 0; i < 12; i++) {
      await selectVehicle(samePool[i % samePool.length]);
      const mem = renderer.info.memory;
      if (i === 0) sameStart = { geometries: mem.geometries, textures: mem.textures };
      maxSameGeom = Math.max(maxSameGeom, mem.geometries);
      maxSameTex = Math.max(maxSameTex, mem.textures);
    }
    const sameEnd = {
      geometries: renderer.info.memory.geometries,
      textures: renderer.info.memory.textures,
    };

    // 2. 20 distinct car selections across all classes.
    const distinctPool = getVehicleAssets().slice(0, 20);
    let maxDistinctGeom = 0;
    let maxDistinctTex = 0;
    for (const car of distinctPool) {
      await selectVehicle(car);
      const mem = renderer.info.memory;
      maxDistinctGeom = Math.max(maxDistinctGeom, mem.geometries);
      maxDistinctTex = Math.max(maxDistinctTex, mem.textures);
    }

    // Release final preview and check baseline return.
    releaseActivePreview();
    renderer.render(scene, camera);
    const afterRelease = {
      geometries: renderer.info.memory.geometries,
      textures: renderer.info.memory.textures,
      ...modelLoader.getCacheStats(),
    };

    const returnedToBaseline =
      afterRelease.geometries === baseline.geometries &&
      afterRelease.textures === baseline.textures &&
      afterRelease.cachedModels === 0 &&
      afterRelease.activeRefs === 0;

    return {
      baseline,
      sameCarSwaps: {
        iterations: 12,
        start: sameStart,
        end: sameEnd,
        maxGeometries: maxSameGeom,
        maxTextures: maxSameTex,
      },
      distinctSelections: {
        count: distinctPool.length,
        afterRelease,
        maxDuringSwap: { geometries: maxDistinctGeom, textures: maxDistinctTex },
      },
      returnedToBaseline,
    };
  };

  const onResize = (): void => {
    const w = canvasHost.clientWidth;
    const h = Math.max(1, canvasHost.clientHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };
  window.addEventListener('resize', onResize);

  let rafId = 0;
  let lastTs = performance.now();
  const tick = (now: number): void => {
    rafId = requestAnimationFrame(tick);
    const dt = Math.min(0.05, Math.max(0, (now - lastTs) / 1000));
    lastTs = now;
    turntable.rotation.y += dt * 0.45;
    if (activePreview?.wheelRig) {
      activePreview.updateWheels(3.2, Math.sin(now * 0.0011) * 0.14, dt);
    }
    renderer.render(scene, camera);
  };
  rafId = requestAnimationFrame(tick);

  updateMuteUI();
  renderTabs();
  renderCarList();
  updateConfigUI();
  void selectVehicle(activeVehicle);

  if (new URLSearchParams(window.location.search).get('memtest') === '1' && window.__runGarageMemoryAudit) {
    const out = document.createElement('pre');
    out.id = 'memtest-output';
    out.style.cssText =
      'position:fixed;inset:80px 18px auto auto;max-width:460px;padding:12px 14px;border-radius:10px;' +
      'background:rgba(2,6,23,0.92);color:#4ade80;border:1px solid #22c55e;font:12px/1.4 ui-monospace,monospace;z-index:50;white-space:pre-wrap;';
    out.textContent = 'Running memory audit (12 same-car swaps + 20 distinct cars)...';
    container.querySelector('.garage-root')?.appendChild(out);
    void window.__runGarageMemoryAudit().then((report) => {
      out.textContent = JSON.stringify(report, null, 2);
      out.style.color = report.returnedToBaseline ? '#4ade80' : '#f87171';
    });
  }

  return () => {
    disposed = true;
    loadToken++;
    cancelAnimationFrame(rafId);
    window.removeEventListener('resize', onResize);
    delete window.__runGarageMemoryAudit;
    if (activePreview) {
      turntable.remove(activePreview.root);
      activePreview.release();
      activePreview = null;
    }
    ringGeo.dispose();
    ringMat.dispose();
    trimGeo.dispose();
    trimMat.dispose();
    track.dispose();
    renderer.dispose();
    renderer.domElement.remove();
  };
}
