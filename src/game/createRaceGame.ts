import * as THREE from 'three';
import type { InputAdapter } from '../input/types';
import { createKeyboardInputAdapter } from '../input/keyboard';
import { createTouchInputAdapter, combineInputAdapters } from '../input/touch';
import { modelLoader, type LoadedModelHandle } from '../assets/modelLoader';
import { soundManager } from '../audio/sfx';
import { createTrackBase } from './trackCurve';
import { buildDressedTrack, type DressedTrackHandle, type VehicleCollider } from './trackDressing';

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

interface RacerState {
  id: string;
  handle: LoadedModelHandle;
  isPlayer: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  yaw: number;
  speed: number;
  radius: number;
  // Progress & lap tracking
  progressT: number;
  prevProgressT: number;
  checkpointReached: boolean;
  lap: number;
  totalProgress: number;
  finished: boolean;
  finishTime: number;
  // AI parameters
  laneOffset: number;
  targetSpeed: number;
  aiT: number;
}

const GRID_SLOTS: ReadonlyArray<{ laneOffset: number; zOffset: number }> = [
  { laneOffset: -2.6, zOffset: -4.2 },
  { laneOffset: 2.6, zOffset: -7.5 },
  { laneOffset: -2.6, zOffset: -11.4 },
  { laneOffset: 2.6, zOffset: -14.7 },
];

export function isTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return 'ontouchstart' in window || navigator.maxTouchPoints > 0 || window.matchMedia?.('(pointer: coarse)').matches;
}

export function detectDefaultQuality(): QualityPreset {
  if (typeof window === 'undefined') return 'high';
  const touch = isTouchDevice();
  const smallViewport = Math.min(window.innerWidth, window.innerHeight) < 760;
  const lowCores = typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 4;
  return touch || smallViewport || lowCores ? 'low' : 'high';
}

/**
 * Exact pixel ratio policy:
 * - Low quality: 1.0
 * - High quality: 1.25 on touch devices, 1.25 on 1080p and larger, up to 1.5 on smaller non-touch viewports.
 */
export function computePixelRatio(
  quality: QualityPreset,
  viewportW: number,
  viewportH: number,
  touch: boolean,
): number {
  const native = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
  if (quality === 'low') return 1.0;
  if (touch) return Math.min(native, 1.25);
  const is1080pOrLarger = Math.max(viewportW, viewportH) >= 1920 || Math.min(viewportW, viewportH) >= 1080;
  const cap = is1080pOrLarger ? 1.25 : 1.5;
  return Math.min(native, cap);
}

function formatTime(seconds: number): string {
  const clamped = Math.max(0, seconds);
  const mins = Math.floor(clamped / 60);
  const secs = Math.floor(clamped % 60);
  const ms = Math.floor((clamped - Math.floor(clamped)) * 100);
  return `${mins}:${String(secs).padStart(2, '0')}.${String(ms).padStart(2, '0')}`;
}

export function createRaceGame(container: HTMLElement, options: RaceGameOptions = {}): RaceGameHandle {
  const mode: RaceMode = options.mode ?? 'quick-race';
  const totalLaps = mode === 'quick-race' ? 3 : Infinity;
  const playerVehicleId = options.playerVehicleId ?? 'roads-race-car-red';
  const aiVehicleIds = mode === 'time-trial' ? [] : (options.aiVehicleIds ?? []).slice(0, 3);
  const touch = isTouchDevice();
  let quality: QualityPreset = options.quality ?? detectDefaultQuality();

  const urlParams = new URLSearchParams(window.location.search);
  const shotMode = urlParams.get('shot'); // optional: start | corner | farside
  let statsVisible = urlParams.get('stats') === '1';

  const touchControl = !options.input && touch ? createTouchInputAdapter() : null;
  let activeInput: InputAdapter = options.input
    ? options.input
    : touchControl
      ? combineInputAdapters([createKeyboardInputAdapter(), touchControl.adapter])
      : createKeyboardInputAdapter();
  const ownsDefaultInput = !options.input;

  let disposed = false;
  let manualPaused = false;
  let hiddenPaused = false;
  let started = false;
  let rafId = 0;

  let scene: THREE.Scene | null = null;
  let camera: THREE.PerspectiveCamera | null = null;
  let renderer: THREE.WebGLRenderer | null = null;
  let sunLight: THREE.DirectionalLight | null = null;
  let track: ReturnType<typeof createTrackBase> | null = null;
  let dressedTrack: DressedTrackHandle | null = null;
  let loadedHandles: LoadedModelHandle[] = [];
  let racers: RacerState[] = [];
  let colliders: VehicleCollider[] = [];
  let raceElapsed = 0;
  let lapStartTime = 0;
  let bestLapTime: number | null = null;
  let lastTs = 0;
  let switchingQuality = false;

  let onResizeRef: (() => void) | null = null;
  let onVisRef: (() => void) | null = null;

  const isPaused = (): boolean => manualPaused || hiddenPaused;

  const placeRacersOnGrid = (): void => {
    if (!track) return;
    const halfLength = track.length;
    racers.forEach((r, idx) => {
      const slot = GRID_SLOTS[idx] ?? GRID_SLOTS[0];
      const spawnT = (((track!.startT + slot.zOffset / halfLength) % 1) + 1) % 1;
      const frame = track!.sampleFrame(spawnT);
      r.pos.copy(frame.position).addScaledVector(frame.right, slot.laneOffset);
      r.vel.set(0, 0, 0);
      r.yaw = Math.atan2(frame.tangent.x, frame.tangent.z);
      r.speed = 0;
      r.progressT = spawnT;
      r.prevProgressT = spawnT;
      r.checkpointReached = false;
      r.lap = 1;
      r.totalProgress = slot.zOffset / halfLength;
      r.finished = false;
      r.finishTime = 0;
      r.aiT = spawnT;
      r.handle.root.position.set(r.pos.x, 0.04, r.pos.z);
      r.handle.root.rotation.y = r.yaw;
    });
    raceElapsed = 0;
    lapStartTime = 0;
    bestLapTime = null;
    dressedTrack?.resetKnockables();
  };

  const applyShadowQuality = (): void => {
    if (!renderer || !sunLight) return;
    const enableShadows = quality === 'high';
    renderer.shadowMap.enabled = enableShadows;
    sunLight.castShadow = enableShadows;
    for (const r of racers) {
      r.handle.root.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.castShadow = enableShadows;
          obj.receiveShadow = enableShadows;
        }
      });
    }
  };

  const applyPixelRatio = (w: number, h: number): number => {
    const dpr = computePixelRatio(quality, w, h, touch);
    renderer?.setPixelRatio(dpr);
    return dpr;
  };

  const cleanupScene = (): void => {
    cancelAnimationFrame(rafId);
    if (onResizeRef) {
      window.removeEventListener('resize', onResizeRef);
      onResizeRef = null;
    }
    if (onVisRef) {
      document.removeEventListener('visibilitychange', onVisRef);
      onVisRef = null;
    }
    if (dressedTrack) {
      dressedTrack.dispose();
      dressedTrack = null;
    }
    for (const h of loadedHandles) {
      h.release();
    }
    loadedHandles = [];
    racers = [];
    colliders = [];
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
    sunLight = null;
  };

  const bootRace = async (): Promise<void> => {
    container.innerHTML = `
      <div class="boot-status">
        <h2>Loading Track &amp; Grid…</h2>
        <div class="boot-progress"><div id="race-load-bar"></div></div>
        <div class="boot-meta" id="race-load-meta">Preparing ${1 + aiVehicleIds.length} vehicle(s) and track props…</div>
      </div>
    `;

    const bar = container.querySelector<HTMLDivElement>('#race-load-bar');
    const meta = container.querySelector<HTMLDivElement>('#race-load-meta');
    const unsub = modelLoader.onProgress(({ loaded, total }) => {
      if (bar && total > 0) bar.style.width = `${Math.min(100, Math.round((loaded / total) * 100))}%`;
      if (meta) meta.textContent = `Loaded ${loaded} / ${total}`;
    });

    track = createTrackBase();
    const requestedIds = [playerVehicleId, ...aiVehicleIds];

    const [handles, builtDressing] = await Promise.all([
      Promise.all(
        requestedIds.map((id) =>
          modelLoader.acquire(id, {
            lightingMode: quality === 'low' ? 'lambert' : 'standard',
            castShadow: quality === 'high',
            receiveShadow: true,
          }),
        ),
      ),
      buildDressedTrack(track, quality),
    ]);
    unsub();

    if (disposed) {
      builtDressing.dispose();
      track.dispose();
      for (const h of handles) h.release();
      return;
    }

    loadedHandles = handles;
    dressedTrack = builtDressing;

    container.innerHTML = `
      <div class="race-root">
        <div class="race-canvas-host" id="race-canvas"></div>

        <div class="race-hud-top">
          <div class="hud-chip" id="hud-pos">P1/${handles.length}</div>
          <div class="hud-chip" id="hud-lap">${mode === 'time-trial' ? 'Lap 1' : 'Lap 1/3'}</div>
          <div class="hud-chip hud-time" id="hud-time">0:00.00</div>
          <div class="hud-chip" id="hud-speed">0 km/h</div>

          <div class="hud-actions">
            <button type="button" class="hud-btn" id="hud-quality">Quality: ${quality === 'high' ? 'High' : 'Low'}</button>
            <button type="button" class="hud-btn" id="hud-stats-toggle">Stats</button>
            <button type="button" class="hud-btn" id="hud-mute">${soundManager.isMuted() ? '🔇' : '🔊'}</button>
            <button type="button" class="hud-btn" id="hud-restart">↻ Reset</button>
            <button type="button" class="hud-btn" id="hud-back">← Garage</button>
          </div>
        </div>

        <div class="stats-panel" id="hud-stats" ${statsVisible ? '' : 'hidden'}></div>
        <div class="pause-banner" id="hud-pause" hidden>Paused — return to tab to resume</div>
        <div class="finish-overlay" id="hud-finish" hidden>
          <div class="finish-card">
            <h2 id="finish-title">Race Complete!</h2>
            <p id="finish-summary"></p>
            <div class="finish-actions">
              <button type="button" class="start-btn" id="finish-restart">Race Again</button>
              <button type="button" class="hud-btn" id="finish-garage">← Garage</button>
            </div>
          </div>
        </div>

        <div class="race-hud-bottom" id="hud-hint">WASD / Arrows to drive · Space handbrake · R restart</div>
      </div>
    `;

    const raceRoot = container.querySelector<HTMLDivElement>('.race-root')!;
    if (touchControl) {
      raceRoot.appendChild(touchControl.element);
    }

    const canvasHost = container.querySelector<HTMLDivElement>('#race-canvas')!;
    const posEl = container.querySelector<HTMLDivElement>('#hud-pos')!;
    const lapEl = container.querySelector<HTMLDivElement>('#hud-lap')!;
    const timeEl = container.querySelector<HTMLDivElement>('#hud-time')!;
    const speedEl = container.querySelector<HTMLDivElement>('#hud-speed')!;
    const qualityBtn = container.querySelector<HTMLButtonElement>('#hud-quality')!;
    const statsBtn = container.querySelector<HTMLButtonElement>('#hud-stats-toggle')!;
    const statsEl = container.querySelector<HTMLDivElement>('#hud-stats')!;
    const muteBtn = container.querySelector<HTMLButtonElement>('#hud-mute')!;
    const restartBtn = container.querySelector<HTMLButtonElement>('#hud-restart')!;
    const backBtn = container.querySelector<HTMLButtonElement>('#hud-back')!;
    const pauseEl = container.querySelector<HTMLDivElement>('#hud-pause')!;
    const finishEl = container.querySelector<HTMLDivElement>('#hud-finish')!;
    const finishTitle = container.querySelector<HTMLHeadingElement>('#finish-title')!;
    const finishSummary = container.querySelector<HTMLParagraphElement>('#finish-summary')!;
    const finishRestart = container.querySelector<HTMLButtonElement>('#finish-restart')!;
    const finishGarage = container.querySelector<HTMLButtonElement>('#finish-garage')!;

    scene = new THREE.Scene();
    scene.background = new THREE.Color('#7db4ea');
    scene.fog = new THREE.Fog('#a2cbf2', 135, 390);

    camera = new THREE.PerspectiveCamera(56, canvasHost.clientWidth / Math.max(1, canvasHost.clientHeight), 0.15, 650);
    renderer = new THREE.WebGLRenderer({ antialias: quality === 'high', powerPreference: 'default' });
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    let activeDpr = applyPixelRatio(canvasHost.clientWidth, Math.max(1, canvasHost.clientHeight));
    renderer.setSize(canvasHost.clientWidth, Math.max(1, canvasHost.clientHeight));
    canvasHost.appendChild(renderer.domElement);

    const hemi = new THREE.HemisphereLight('#eff6ff', '#4b6b43', 1.15);
    scene.add(hemi);

    sunLight = new THREE.DirectionalLight('#fffbeb', 2.15);
    sunLight.position.set(60, 88, 45);
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.camera.near = 10;
    sunLight.shadow.camera.far = 260;
    const sc = 90;
    sunLight.shadow.camera.left = -sc;
    sunLight.shadow.camera.right = sc;
    sunLight.shadow.camera.top = sc;
    sunLight.shadow.camera.bottom = -sc;
    sunLight.shadow.bias = -0.0005;
    scene.add(sunLight);

    scene.add(track.group);
    scene.add(dressedTrack.group);

    racers = handles.map((h, i) => {
      const spdStat = h.entry.stats?.speed ?? 3;
      const maxSpeed = 30 + spdStat * 3.8; // ~37..49 m/s (~133..176 km/h)
      const radius = Math.max(1.0, Math.min(2.2, Math.max(h.metrics.width, h.metrics.length) * 0.34));
      scene!.add(h.root);
      return {
        id: h.entry.id,
        handle: h,
        isPlayer: i === 0,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        yaw: 0,
        speed: 0,
        radius,
        progressT: 0,
        prevProgressT: 0,
        checkpointReached: false,
        lap: 1,
        totalProgress: 0,
        finished: false,
        finishTime: 0,
        laneOffset: (i === 0 ? -2.6 : i % 2 === 1 ? 2.8 : -2.8) * (0.85 + (i % 3) * 0.15),
        targetSpeed: maxSpeed * (0.76 + ((i * 37) % 10) * 0.015),
        aiT: 0,
      };
    });
    colliders = racers.map((r) => ({ position: r.pos, velocity: r.vel, radius: r.radius }));

    applyShadowQuality();
    placeRacersOnGrid();

    const doRestart = (): void => {
      finishEl.hidden = true;
      placeRacersOnGrid();
      manualPaused = false;
      pauseEl.hidden = true;
      activeInput.reset?.();
      lastTs = performance.now();
    };

    restartBtn.addEventListener('click', doRestart);
    finishRestart.addEventListener('click', doRestart);
    backBtn.addEventListener('click', () => options.onExitToGarage?.());
    finishGarage.addEventListener('click', () => options.onExitToGarage?.());

    muteBtn.addEventListener('click', () => {
      const m = soundManager.toggleMute();
      muteBtn.textContent = m ? '🔇' : '🔊';
    });

    statsBtn.addEventListener('click', () => {
      statsVisible = !statsVisible;
      statsEl.hidden = !statsVisible;
    });

    qualityBtn.addEventListener('click', async () => {
      if (switchingQuality || !track || !scene) return;
      switchingQuality = true;
      quality = quality === 'high' ? 'low' : 'high';
      qualityBtn.textContent = `Quality: ${quality === 'high' ? 'High' : 'Low'}`;
      activeDpr = applyPixelRatio(canvasHost.clientWidth, Math.max(1, canvasHost.clientHeight));
      renderer?.setSize(canvasHost.clientWidth, Math.max(1, canvasHost.clientHeight));
      applyShadowQuality();

      const oldDressing = dressedTrack;
      const newDressing = await buildDressedTrack(track, quality);
      if (disposed || !scene) {
        newDressing.dispose();
        return;
      }
      if (oldDressing) {
        scene.remove(oldDressing.group);
        oldDressing.dispose();
      }
      dressedTrack = newDressing;
      scene.add(newDressing.group);
      switchingQuality = false;
    });

    const onResize = (): void => {
      if (!camera || !renderer) return;
      const w = canvasHost.clientWidth;
      const h = Math.max(1, canvasHost.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      activeDpr = applyPixelRatio(w, h);
      renderer.setSize(w, h);
    };
    onResizeRef = onResize;
    window.addEventListener('resize', onResize);

    const onVisChange = (): void => {
      hiddenPaused = document.hidden;
      pauseEl.hidden = !isPaused();
      if (!hiddenPaused) {
        // Reset clock so car and lap timer never jump after switching back to this tab.
        lastTs = performance.now();
        activeInput.reset?.();
      }
    };
    onVisRef = onVisChange;
    document.addEventListener('visibilitychange', onVisChange);

    // Optional deterministic viewpoint camera for screenshot inspection.
    const applyShotCamera = (): boolean => {
      if (!shotMode || !track || !dressedTrack || !camera) return false;
      if (shotMode === 'start') {
        const f = track.sampleFrame(track.startT);
        camera.position.set(
          f.position.x + f.right.x * 16 - f.tangent.x * 30,
          12.5,
          f.position.z + f.right.z * 16 - f.tangent.z * 30,
        );
        camera.lookAt(f.position.x, 2.2, f.position.z + 6);
        return true;
      }
      if (shotMode === 'corner') {
        const f = track.sampleFrame(dressedTrack.viewpoints.cornerT);
        camera.position.set(
          f.position.x - f.tangent.x * 26 + f.right.x * 6,
          9.5,
          f.position.z - f.tangent.z * 26 + f.right.z * 6,
        );
        camera.lookAt(f.position.x + f.tangent.x * 10, 1.5, f.position.z + f.tangent.z * 10);
        return true;
      }
      if (shotMode === 'farside') {
        const f = track.sampleFrame(dressedTrack.viewpoints.farSideT);
        camera.position.set(
          f.position.x - f.tangent.x * 28 - f.right.x * 12,
          11.0,
          f.position.z - f.tangent.z * 28 - f.right.z * 12,
        );
        camera.lookAt(f.position.x + f.tangent.x * 16, 1.8, f.position.z + f.tangent.z * 16);
        return true;
      }
      return false;
    };

    const camOffset = new THREE.Vector3();
    const lookAtPos = new THREE.Vector3();
    const halfRoad = track.roadWidth / 2;
    const barrierLimit = halfRoad + track.shoulderWidth - 0.5;

    let fpsFrames = 0;
    let fpsAccum = 0;
    let fpsDisplay = 0;
    let statsAccum = 0;

    lastTs = performance.now();

    const updateRacerProgress = (r: RacerState): void => {
      const proj = track!.projectPoint(r.pos);
      r.prevProgressT = r.progressT;
      r.progressT = proj.t;

      if (r.progressT > 0.35 && r.progressT < 0.72) {
        r.checkpointReached = true;
      }
      // Detect forward crossing of start/finish line t = 0
      if (r.checkpointReached && r.prevProgressT > 0.8 && r.progressT < 0.2) {
        r.checkpointReached = false;
        const lapDuration = raceElapsed - lapStartTime;
        if (r.isPlayer) {
          if (bestLapTime === null || lapDuration < bestLapTime) bestLapTime = lapDuration;
          lapStartTime = raceElapsed;
        }
        r.lap++;
        if (mode === 'quick-race' && r.lap > totalLaps && !r.finished) {
          r.finished = true;
          r.finishTime = raceElapsed;
          if (r.isPlayer) {
            const place = racers.filter((o) => o.finished && o.finishTime <= r.finishTime).length;
            finishTitle.textContent = place === 1 ? 'Victory!' : `Finished P${place}`;
            finishSummary.textContent =
              `Time: ${formatTime(r.finishTime)} · Best Lap: ${bestLapTime ? formatTime(bestLapTime) : '—'}`;
            finishEl.hidden = false;
          }
        }
      }

      const lapBase = Math.max(0, r.lap - 1);
      const frac = !r.checkpointReached && r.progressT > 0.82 ? r.progressT - 1 : r.progressT;
      r.totalProgress = lapBase + frac;

      // Keep car inside barriers & apply grass drag off-tarmac.
      const absLat = Math.abs(proj.signedLateral);
      if (absLat > halfRoad + 0.35) {
        r.speed *= Math.pow(0.55, 0.016);
      }
      if (absLat > barrierLimit) {
        const clamped = Math.sign(proj.signedLateral) * barrierLimit;
        r.pos.x = proj.closest.x + proj.right.x * clamped;
        r.pos.z = proj.closest.z + proj.right.z * clamped;
        r.speed *= 0.82;
      }
    };

    const tick = (now: number): void => {
      if (disposed) return;
      rafId = requestAnimationFrame(tick);

      const rawDt = Math.max(0, (now - lastTs) / 1000);
      lastTs = now;
      const dt = Math.min(0.05, rawDt);

      fpsFrames++;
      fpsAccum += rawDt;
      statsAccum += rawDt;
      if (fpsAccum >= 0.5) {
        fpsDisplay = Math.round(fpsFrames / fpsAccum);
        fpsFrames = 0;
        fpsAccum = 0;
      }

      if (!isPaused() && !shotMode && track && dressedTrack) {
        const player = racers[0];
        if (!player.finished) {
          raceElapsed += dt;
        }

        const input = activeInput.read();
        if (input.pause) {
          manualPaused = !manualPaused;
          pauseEl.hidden = !isPaused();
        }
        if (input.restart) {
          doRestart();
        }

        // Update player
        if (!player.finished) {
          const spdStat = player.handle.entry.stats?.speed ?? 3;
          const hndStat = player.handle.entry.stats?.handling ?? 3;
          const accStat = player.handle.entry.stats?.accel ?? 3;
          const maxSpeed = 30 + spdStat * 4.0;
          const accelPower = 20 + accStat * 3.0;
          const brakePower = 32;
          const drag = input.handbrake ? 0.14 : 0.42;

          const accel = input.throttle * accelPower - input.brake * brakePower;
          player.speed += accel * dt;
          player.speed *= Math.pow(drag, dt);
          player.speed = THREE.MathUtils.clamp(player.speed, -12, maxSpeed);

          const steerFactor = (1.55 + hndStat * 0.16) * (input.handbrake ? 1.25 : 1.0);
          const steerScale = Math.min(1, Math.abs(player.speed) / 6.5);
          const dirSign = player.speed >= -0.2 ? 1 : -1;
          player.yaw -= input.steer * steerFactor * steerScale * dirSign * dt;

          const vx = Math.sin(player.yaw) * player.speed;
          const vz = Math.cos(player.yaw) * player.speed;
          player.vel.set(vx, 0, vz);
          player.pos.x += vx * dt;
          player.pos.z += vz * dt;
          player.handle.root.position.set(player.pos.x, 0.04, player.pos.z);
          player.handle.root.rotation.y = player.yaw;
          player.handle.updateWheels(player.speed, -input.steer * 0.42, dt);
          updateRacerProgress(player);
        }

        // Update AI rivals
        for (let i = 1; i < racers.length; i++) {
          const ai = racers[i];
          if (ai.finished) continue;
          const lookT = (ai.aiT + 14 / track.length) % 1;
          const lookFrame = track.sampleFrame(lookT);
          const cornerSlow = Math.max(0.56, 1.0 - Math.abs(lookFrame.curvature) * 1.15);
          const desired = ai.targetSpeed * cornerSlow;
          ai.speed += (desired - ai.speed) * Math.min(1, dt * 1.8);

          const targetX = lookFrame.position.x + lookFrame.right.x * ai.laneOffset;
          const targetZ = lookFrame.position.z + lookFrame.right.z * ai.laneOffset;
          const desiredYaw = Math.atan2(targetX - ai.pos.x, targetZ - ai.pos.z);
          let diff = desiredYaw - ai.yaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          ai.yaw += THREE.MathUtils.clamp(diff, -2.5 * dt, 2.5 * dt);

          const vx = Math.sin(ai.yaw) * ai.speed;
          const vz = Math.cos(ai.yaw) * ai.speed;
          ai.vel.set(vx, 0, vz);
          ai.pos.x += vx * dt;
          ai.pos.z += vz * dt;
          ai.aiT = track.projectPoint(ai.pos).t;
          ai.handle.root.position.set(ai.pos.x, 0.04, ai.pos.z);
          ai.handle.root.rotation.y = ai.yaw;
          ai.handle.updateWheels(ai.speed, THREE.MathUtils.clamp(-diff * 0.6, -0.38, 0.38), dt);
          updateRacerProgress(ai);
        }

        // Soft car-to-car bumper separation
        for (let i = 0; i < racers.length; i++) {
          for (let j = i + 1; j < racers.length; j++) {
            const a = racers[i];
            const b = racers[j];
            const dx = b.pos.x - a.pos.x;
            const dz = b.pos.z - a.pos.z;
            const minD = a.radius + b.radius;
            const dSq = dx * dx + dz * dz;
            if (dSq < minD * minD && dSq > 1e-6) {
              const d = Math.sqrt(dSq);
              const nx = dx / d;
              const nz = dz / d;
              const push = (minD - d) * 0.5;
              a.pos.x -= nx * push;
              a.pos.z -= nz * push;
              b.pos.x += nx * push;
              b.pos.z += nz * push;
              a.speed *= 0.94;
              b.speed *= 0.94;
            }
          }
        }

        // Update knockable cones & boxes (instanced)
        dressedTrack.updateKnockables(colliders, dt, () => {
          soundManager.playClatter();
        });

        // Update HUD
        const place =
          1 + racers.filter((r) => !r.isPlayer && r.totalProgress > player.totalProgress).length;
        posEl.textContent = `P${place}/${racers.length}`;
        lapEl.textContent =
          mode === 'time-trial'
            ? `Lap ${player.lap}`
            : `Lap ${Math.min(player.lap, totalLaps)}/${totalLaps}`;
        timeEl.textContent = formatTime(raceElapsed);
        speedEl.textContent = `${Math.round(Math.abs(player.speed) * 3.6)} km/h`;

        // Smooth chase camera
        const behind = 10.6;
        camOffset.set(
          player.pos.x - Math.sin(player.yaw) * behind,
          4.7,
          player.pos.z - Math.cos(player.yaw) * behind,
        );
        camera!.position.lerp(camOffset, Math.min(1, dt * 6.5));
        lookAtPos.set(
          player.pos.x + Math.sin(player.yaw) * 6,
          1.3,
          player.pos.z + Math.cos(player.yaw) * 6,
        );
        camera!.lookAt(lookAtPos);
      } else if (shotMode) {
        applyShotCamera();
      }

      renderer!.render(scene!, camera!);

      if (statsVisible && statsAccum >= 0.25) {
        statsAccum = 0;
        const r = renderer!.info.render;
        const m = renderer!.info.memory;
        statsEl.innerHTML =
          `<div>FPS: <strong>${fpsDisplay}</strong></div>` +
          `<div>Draw calls: <strong>${r.calls}</strong> / 150</div>` +
          `<div>Triangles: <strong>${r.triangles.toLocaleString()}</strong> / 150k</div>` +
          `<div>Geometries: <strong>${m.geometries}</strong></div>` +
          `<div>Textures: <strong>${m.textures}</strong></div>` +
          `<div>Props: <strong>${dressedTrack?.propInstanceCount ?? 0}</strong> (${dressedTrack?.knockableCount ?? 0} knock)</div>` +
          `<div>Quality: <strong>${quality}</strong> · DPR <strong>${activeDpr.toFixed(2)}</strong></div>`;
      }
    };

    // Snap chase camera on frame 0 so start frame is framed immediately.
    if (!applyShotCamera() && racers[0]) {
      const p = racers[0];
      camera.position.set(p.pos.x - Math.sin(p.yaw) * 10.6, 4.7, p.pos.z - Math.cos(p.yaw) * 10.6);
      camera.lookAt(p.pos.x + Math.sin(p.yaw) * 6, 1.3, p.pos.z + Math.cos(p.yaw) * 6);
    }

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
      manualPaused = true;
    },
    resume() {
      if (disposed) return;
      manualPaused = false;
      lastTs = performance.now();
    },
    restart() {
      if (disposed) return;
      activeInput.reset?.();
      placeRacersOnGrid();
      manualPaused = false;
      lastTs = performance.now();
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
