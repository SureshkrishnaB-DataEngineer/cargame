import * as THREE from 'three';
import type { InputAdapter } from '../input/types';
import { createKeyboardInputAdapter } from '../input/keyboard';
import { modelLoader, type LoadedModelHandle } from '../assets/modelLoader';
import { createTrackBase } from './trackCurve';

export type RaceMode = 'quick-race' | 'time-trial';
export type QualityPreset = 'low' | 'high';

export interface RaceGameOptions {
  /** Initial input source (keyboard, touch, or future remote phone adapter). */
  input?: InputAdapter;
  mode?: RaceMode;
  playerVehicleId?: string;
  aiVehicleIds?: string[];
  quality?: QualityPreset;
  onExitToGarage?: () => void;
}

export interface RaceGameHandle {
  start(): void;
  pause(): void;
  resume(): void;
  restart(): void;
  setInputAdapter(adapter: InputAdapter): void;
  dispose(): void;
}

const GRID_SLOTS: ReadonlyArray<{ laneOffset: number; zOffset: number }> = [
  { laneOffset: -2.4, zOffset: 0 },
  { laneOffset: 2.4, zOffset: -3.2 },
  { laneOffset: -2.4, zOffset: -7.5 },
  { laneOffset: 2.4, zOffset: -10.7 },
];

/**
 * Public race game factory preserved as the integration seam for keyboard,
 * touch, and future remote phone controllers.
 * Phase 4 loads only the player's car and chosen rivals onto the start grid.
 * Phase 5 upgrades this with dressed props, AI racing, laps, cones, and quality/stats HUD.
 */
export function createRaceGame(container: HTMLElement, options: RaceGameOptions = {}): RaceGameHandle {
  const mode: RaceMode = options.mode ?? 'quick-race';
  const playerVehicleId = options.playerVehicleId ?? 'roads-race-car-red';
  const aiVehicleIds = mode === 'time-trial' ? [] : (options.aiVehicleIds ?? []).slice(0, 3);
  let activeInput: InputAdapter = options.input ?? createKeyboardInputAdapter();
  const ownsDefaultInput = !options.input;

  let disposed = false;
  let paused = false;
  let started = false;
  let rafId = 0;

  let scene: THREE.Scene | null = null;
  let camera: THREE.PerspectiveCamera | null = null;
  let renderer: THREE.WebGLRenderer | null = null;
  let track: ReturnType<typeof createTrackBase> | null = null;
  let loadedHandles: LoadedModelHandle[] = [];
  let playerHandle: LoadedModelHandle | null = null;
  let onResizeRef: (() => void) | null = null;

  // Player kinematic state on XZ plane
  const playerPos = new THREE.Vector3();
  let playerYaw = 0;
  let playerSpeed = 0;

  const resetPlayerToGrid = (): void => {
    if (!track || !playerHandle) return;
    const sp = track.curve.getPointAt(track.startT);
    const st = track.curve.getTangentAt(track.startT).normalize();
    const right = new THREE.Vector3().crossVectors(st, new THREE.Vector3(0, 1, 0)).normalize();
    const slot = GRID_SLOTS[0];
    playerPos.copy(sp).addScaledVector(right, slot.laneOffset).addScaledVector(st, slot.zOffset);
    playerYaw = Math.atan2(st.x, st.z);
    playerSpeed = 0;
    playerHandle.root.position.set(playerPos.x, 0.04, playerPos.z);
    playerHandle.root.rotation.y = playerYaw;
  };

  const cleanupScene = (): void => {
    cancelAnimationFrame(rafId);
    if (onResizeRef) {
      window.removeEventListener('resize', onResizeRef);
      onResizeRef = null;
    }
    for (const h of loadedHandles) {
      h.release();
    }
    loadedHandles = [];
    playerHandle = null;
    if (track) {
      track.dispose();
      track = null;
    }
    if (renderer) {
      renderer.dispose();
      renderer.domElement.remove();
      renderer = null;
    }
    scene = null;
    camera = null;
  };

  const bootRace = async (): Promise<void> => {
    container.innerHTML = `
      <div class="boot-status">
        <h2>Loading Grid…</h2>
        <div class="boot-progress"><div id="race-load-bar"></div></div>
        <div class="boot-meta" id="race-load-meta">Loading ${1 + aiVehicleIds.length} vehicle(s)…</div>
      </div>
    `;

    const bar = container.querySelector<HTMLDivElement>('#race-load-bar');
    const meta = container.querySelector<HTMLDivElement>('#race-load-meta');
    const unsub = modelLoader.onProgress(({ loaded, total }) => {
      if (bar && total > 0) bar.style.width = `${Math.min(100, Math.round((loaded / total) * 100))}%`;
      if (meta) meta.textContent = `Loaded ${loaded} / ${total}`;
    });

    // Load ONLY the chosen player car and rival cars.
    const requestedIds = [playerVehicleId, ...aiVehicleIds];
    const handles = await Promise.all(
      requestedIds.map((id) => modelLoader.acquire(id, { lightingMode: 'standard', castShadow: false, receiveShadow: false })),
    );
    unsub();

    if (disposed) {
      for (const h of handles) h.release();
      return;
    }

    loadedHandles = handles;
    playerHandle = handles[0];

    container.innerHTML = `
      <div class="race-root">
        <div class="race-canvas-host" id="race-canvas"></div>
        <div class="race-hud-top">
          <div class="hud-chip">${mode === 'time-trial' ? 'Time Trial' : 'Quick Race · 3 Laps'}</div>
          <div class="hud-chip" id="hud-grid">Grid: ${handles.length} car(s)</div>
          <div class="hud-chip" id="hud-speed">0 km/h</div>
          <button type="button" class="hud-btn" id="hud-back">← Garage</button>
        </div>
        <div class="race-hud-bottom">WASD / Arrows to drive · R reset · Phase 5 adds props, AI &amp; laps</div>
      </div>
    `;

    const canvasHost = container.querySelector<HTMLDivElement>('#race-canvas')!;
    const speedEl = container.querySelector<HTMLDivElement>('#hud-speed')!;
    const backBtn = container.querySelector<HTMLButtonElement>('#hud-back')!;
    backBtn.addEventListener('click', () => {
      options.onExitToGarage?.();
    });

    scene = new THREE.Scene();
    scene.background = new THREE.Color('#7db4ea');
    scene.fog = new THREE.Fog('#9ac5ee', 120, 340);

    camera = new THREE.PerspectiveCamera(55, canvasHost.clientWidth / Math.max(1, canvasHost.clientHeight), 0.1, 600);
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'default' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
    renderer.setSize(canvasHost.clientWidth, Math.max(1, canvasHost.clientHeight));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    canvasHost.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight('#eff6ff', '#4b6b43', 1.25));
    const sun = new THREE.DirectionalLight('#fffbeb', 2.2);
    sun.position.set(42, 65, 36);
    scene.add(sun);

    track = createTrackBase();
    scene.add(track.group);

    const sp = track.curve.getPointAt(track.startT);
    const st = track.curve.getTangentAt(track.startT).normalize();
    const right = new THREE.Vector3().crossVectors(st, new THREE.Vector3(0, 1, 0)).normalize();
    const startYaw = Math.atan2(st.x, st.z);

    handles.forEach((h, i) => {
      const slot = GRID_SLOTS[i] ?? GRID_SLOTS[0];
      const pos = sp.clone().addScaledVector(right, slot.laneOffset).addScaledVector(st, slot.zOffset);
      h.root.position.set(pos.x, 0.04, pos.z);
      h.root.rotation.y = startYaw;
      scene!.add(h.root);
    });

    resetPlayerToGrid();

    const onResize = (): void => {
      if (!camera || !renderer) return;
      const w = canvasHost.clientWidth;
      const h = Math.max(1, canvasHost.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    onResizeRef = onResize;
    window.addEventListener('resize', onResize);

    const camOffset = new THREE.Vector3();
    const lookAtPos = new THREE.Vector3();
    let lastTs = performance.now();

    const tick = (now: number): void => {
      if (disposed) return;
      rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.05, Math.max(0, (now - lastTs) / 1000));
      lastTs = now;

      if (!paused && playerHandle) {
        const input = activeInput.read();
        if (input.restart) resetPlayerToGrid();

        const accel = input.throttle * 26 - input.brake * 30;
        playerSpeed += accel * dt;
        playerSpeed *= Math.pow(0.45, dt);
        playerSpeed = THREE.MathUtils.clamp(playerSpeed, -12, 42);

        const steerStrength = 1.9 * Math.min(1, Math.abs(playerSpeed) / 6);
        const dirSign = playerSpeed >= -0.2 ? 1 : -1;
        playerYaw -= input.steer * steerStrength * dirSign * dt;

        playerPos.x += Math.sin(playerYaw) * playerSpeed * dt;
        playerPos.z += Math.cos(playerYaw) * playerSpeed * dt;
        playerHandle.root.position.set(playerPos.x, 0.04, playerPos.z);
        playerHandle.root.rotation.y = playerYaw;
        playerHandle.updateWheels(playerSpeed, -input.steer * 0.42, dt);

        speedEl.textContent = `${Math.round(Math.abs(playerSpeed) * 3.6)} km/h`;

        const behind = 10.5;
        camOffset.set(
          playerPos.x - Math.sin(playerYaw) * behind,
          4.6,
          playerPos.z - Math.cos(playerYaw) * behind,
        );
        camera!.position.lerp(camOffset, Math.min(1, dt * 6));
        lookAtPos.set(
          playerPos.x + Math.sin(playerYaw) * 5,
          1.2,
          playerPos.z + Math.cos(playerYaw) * 5,
        );
        camera!.lookAt(lookAtPos);
      }

      renderer!.render(scene!, camera!);
    };
    rafId = requestAnimationFrame(tick);
    container.dataset.gameState = 'running';
  };

  return {
    start() {
      if (disposed || started) return;
      started = true;
      container.dataset.gameState = 'loading';
      void bootRace();
    },
    pause() {
      if (disposed) return;
      paused = true;
      container.dataset.gameState = 'paused';
    },
    resume() {
      if (disposed) return;
      paused = false;
      container.dataset.gameState = 'running';
    },
    restart() {
      if (disposed) return;
      activeInput.reset?.();
      resetPlayerToGrid();
      paused = false;
      container.dataset.gameState = 'running';
    },
    setInputAdapter(adapter: InputAdapter) {
      if (disposed) return;
      activeInput = adapter;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      cleanupScene();
      if (ownsDefaultInput) {
        activeInput.dispose?.();
      }
      delete container.dataset.gameState;
    },
  };
}
