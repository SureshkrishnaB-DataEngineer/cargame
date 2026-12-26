import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  modelLoader,
  bakeMirroredGeometryIfNeeded,
  type LoadedModelHandle,
  type MaterialLightingMode,
} from '../assets/modelLoader';
import type { QualityPreset } from './createRaceGame';
import type { TrackDefinition } from './trackCurve';
import { createRng } from './rng';

export interface VehicleCollider {
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  radius: number;
}

export interface DressedTrackHandle {
  group: THREE.Group;
  sectionCount: number;
  propInstanceCount: number;
  knockableCount: number;
  updateKnockables(vehicles: readonly VehicleCollider[], dt: number, onHit?: () => void): void;
  resetKnockables(): void;
  /** Returns landmark handles whose positions define useful screenshot viewpoints. */
  viewpoints: {
    cornerT: number;
    farSideT: number;
  };
  dispose(): void;
}

interface ExtractedPart {
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  localMatrix: THREE.Matrix4;
  ownsGeometry: boolean;
}

interface InstancePlacement {
  matrix: THREE.Matrix4;
  section: number;
}

interface KnockableRecord {
  pool: KnockablePool;
  index: number;
  restPos: THREE.Vector3;
  restYaw: number;
  scale: number;
  radius: number;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  rot: THREE.Euler;
  rotVel: THREE.Vector3;
  knocked: boolean;
  settled: boolean;
}

interface KnockablePool {
  meshes: Array<{ mesh: THREE.InstancedMesh; localMatrix: THREE.Matrix4 }>;
  count: number;
  dirty: boolean;
}

function extractParts(handle: LoadedModelHandle): ExtractedPart[] {
  handle.root.updateMatrixWorld(true);
  const invRoot = handle.root.matrixWorld.clone().invert();
  const parts: ExtractedPart[] = [];

  handle.root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const localMatrix = new THREE.Matrix4().multiplyMatrices(invRoot, obj.matrixWorld);
    let geometry = obj.geometry;
    let ownsGeometry = false;

    if (localMatrix.determinant() < 0) {
      geometry = bakeMirroredGeometryIfNeeded(geometry, localMatrix);
      localMatrix.identity();
      ownsGeometry = true;
    }

    const material = Array.isArray(obj.material) ? obj.material[0] : obj.material;
    parts.push({ geometry, material, localMatrix, ownsGeometry });
  });
  return parts;
}

function makeTransform(
  x: number,
  y: number,
  z: number,
  yaw: number,
  sx = 1,
  sy = sx,
  sz = sx,
  rollZ = 0,
): THREE.Matrix4 {
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, rollZ, 'YXZ'));
  m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(sx, sy, sz));
  return m;
}

function createChevronTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#111827';
  // Bold chevron arrow pointing right
  ctx.beginPath();
  ctx.moveTo(26, 8);
  ctx.lineTo(66, 8);
  ctx.lineTo(108, 64);
  ctx.lineTo(66, 120);
  ctx.lineTo(26, 120);
  ctx.lineTo(68, 64);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 120, 120);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSignboardGeometry(): {
  boardGeo: THREE.BoxGeometry;
  postGeo: THREE.CylinderGeometry;
  boardMat: THREE.MeshStandardMaterial;
  postMat: THREE.MeshStandardMaterial;
  tex: THREE.CanvasTexture;
} {
  const tex = createChevronTexture();
  const boardGeo = new THREE.BoxGeometry(2.6, 1.5, 0.14);
  boardGeo.translate(0, 2.0, 0);
  const postGeo = new THREE.CylinderGeometry(0.08, 0.1, 1.6, 6);
  postGeo.translate(0, 0.8, 0);
  const boardMat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.55,
    metalness: 0.05,
  });
  const postMat = new THREE.MeshStandardMaterial({
    color: '#475569',
    roughness: 0.7,
    metalness: 0.4,
  });
  return { boardGeo, postGeo, boardMat, postMat, tex };
}

export async function buildDressedTrack(
  track: TrackDefinition,
  quality: QualityPreset,
): Promise<DressedTrackHandle> {
  const rng = createRng(20261226);
  const lightingMode: MaterialLightingMode = quality === 'low' ? 'lambert' : 'standard';
  const group = new THREE.Group();
  group.name = 'track_dressing';

  const ownedHandles: LoadedModelHandle[] = [];
  const ownedDisposables: Array<{ dispose(): void }> = [];
  const instancedMeshes: THREE.InstancedMesh[] = [];
  const sectionGroups: THREE.Group[] = [0, 1, 2, 3].map((i) => {
    const g = new THREE.Group();
    g.name = `track_section_${i}`;
    group.add(g);
    return g;
  });

  const SECTION_COUNT = 4;
  const halfRoad = track.roadWidth / 2; // 7m
  const halfTotal = halfRoad + track.shoulderWidth; // 10m

  const loadAsset = async (id: string): Promise<LoadedModelHandle> => {
    const h = await modelLoader.acquire(id, {
      lightingMode,
      castShadow: false,
      receiveShadow: false,
    });
    ownedHandles.push(h);
    return h;
  };

  // Load compact set of trackside assets in parallel (total ~0.3 MB!).
  const [
    archHandle,
    grandStandCoveredHandle,
    grandStandHandle,
    pitGarageHandle,
    pitGarageClosedHandle,
    tentHandle,
    tentLongHandle,
    bannerRedHandle,
    bannerGreenHandle,
    barrierWallHandle,
    barrierRedHandle,
    barrierWhiteHandle,
    flagCheckersHandle,
    flagGreenHandle,
    flagRedHandle,
    flagTankcoHandle,
    billboardHandle,
    billboardDoubleHandle,
    lightPostHandle,
    treeLargeHandle,
    treeSmallHandle,
    tireHandle,
    coneHandle,
    coneFlatHandle,
    boxHandle,
  ] = await Promise.all([
    loadAsset('roads-overhead-lights'),
    loadAsset('roads-grand-stand-covered'),
    loadAsset('roads-grand-stand'),
    loadAsset('roads-pits-garage'),
    loadAsset('roads-pits-garage-closed'),
    loadAsset('roads-tent'),
    loadAsset('roads-tent-long'),
    loadAsset('roads-banner-tower-red'),
    loadAsset('roads-banner-tower-green'),
    loadAsset('roads-barrier-wall'),
    loadAsset('roads-barrier-red'),
    loadAsset('roads-barrier-white'),
    loadAsset('roads-flag-checkers'),
    loadAsset('roads-flag-green'),
    loadAsset('roads-flag-red'),
    loadAsset('roads-flag-tankco'),
    loadAsset('roads-billboard'),
    loadAsset('roads-billboard-double-exclusive'),
    loadAsset('roads-light-post-large'),
    loadAsset('roads-tree-large'),
    loadAsset('roads-tree-small'),
    loadAsset('props-debris-tire'),
    loadAsset('props-cone'),
    loadAsset('props-cone-flat'),
    loadAsset('props-box'),
  ]);

  let propInstanceCount = 0;

  // Helper: normalize a BufferGeometry for safe mergeGeometries (non-indexed, position+normal+uv).
  const toMergeableGeometry = (src: THREE.BufferGeometry, worldMat: THREE.Matrix4): THREE.BufferGeometry => {
    const g = src.index ? src.toNonIndexed() : src.clone();
    g.applyMatrix4(worldMat);
    // Keep only position, normal, uv so heterogeneous GLBs merge cleanly.
    for (const key of Object.keys(g.attributes)) {
      if (key !== 'position' && key !== 'normal' && key !== 'uv') {
        g.deleteAttribute(key);
      }
    }
    if (!g.getAttribute('normal')) {
      g.computeVertexNormals();
    }
    if (!g.getAttribute('uv')) {
      const count = g.getAttribute('position').count;
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
    }
    return g;
  };

  // Deduplicate static materials by visual signature across the 4 track sections.
  interface MergeBucket {
    material: THREE.Material;
    geometries: THREE.BufferGeometry[];
    receiveShadow: boolean;
    castShadow: boolean;
  }
  const sectionBuckets: Array<Map<string, MergeBucket>> = [
    new Map(),
    new Map(),
    new Map(),
    new Map(),
  ];

  const getMaterialKey = (mat: THREE.Material, castShadow: boolean, receiveShadow: boolean): string => {
    const m = mat as THREE.MeshStandardMaterial & THREE.MeshLambertMaterial;
    const color = m.color ? m.color.getHexString() : 'ffffff';
    const mapKey = m.map ? (m.name || m.map.uuid) : 'nomap';
    const alpha = m.alphaTest ?? 0;
    const side = m.side ?? THREE.FrontSide;
    const rough = m.roughness !== undefined ? m.roughness.toFixed(2) : 'na';
    const metal = m.metalness !== undefined ? m.metalness.toFixed(2) : 'na';
    return `${mat.type}|${color}|${mapKey}|${alpha}|${side}|${rough}|${metal}|c${castShadow ? 1 : 0}|r${receiveShadow ? 1 : 0}`;
  };

  const addToSectionBucket = (
    section: number,
    mat: THREE.Material,
    srcGeo: THREE.BufferGeometry,
    worldMat: THREE.Matrix4,
    castShadow: boolean,
    receiveShadow: boolean,
  ): void => {
    const s = Math.max(0, Math.min(SECTION_COUNT - 1, section));
    const key = getMaterialKey(mat, castShadow, receiveShadow);
    let bucket = sectionBuckets[s].get(key);
    if (!bucket) {
      bucket = { material: mat, geometries: [], castShadow, receiveShadow };
      sectionBuckets[s].set(key, bucket);
    }
    bucket.geometries.push(toMergeableGeometry(srcGeo, worldMat));
  };

  const flushMergedSections = (): void => {
    for (let s = 0; s < SECTION_COUNT; s++) {
      for (const bucket of sectionBuckets[s].values()) {
        if (bucket.geometries.length === 0) continue;
        const merged = mergeGeometries(bucket.geometries, false);
        for (const g of bucket.geometries) g.dispose();
        if (!merged) continue;
        merged.computeBoundingSphere();
        const mesh = new THREE.Mesh(merged, bucket.material);
        mesh.castShadow = bucket.castShadow;
        mesh.receiveShadow = bucket.receiveShadow;
        sectionGroups[s].add(mesh);
        ownedDisposables.push(merged);
      }
      sectionBuckets[s].clear();
    }
  };

  // Helper: place single landmark (start arch / grandstands can cast shadows, merged into section 0).
  const placeLandmark = (
    source: LoadedModelHandle,
    x: number,
    y: number,
    z: number,
    yaw: number,
    sx: number,
    sy: number,
    sz: number,
    castShadow: boolean,
  ): void => {
    const parts = extractParts(source);
    const placementMat = makeTransform(x, y, z, yaw, sx, sy, sz);
    const tmpMat = new THREE.Matrix4();
    const shouldCast = castShadow && quality === 'high';
    for (const p of parts) {
      if (p.ownsGeometry) ownedDisposables.push(p.geometry);
      tmpMat.multiplyMatrices(placementMat, p.localMatrix);
      addToSectionBucket(0, p.material, p.geometry, tmpMat, shouldCast, true);
    }
    propInstanceCount++;
  };

  // Helper: batch repeated static props into 4 spatial track sections merged by material.
  const placeBatched = (
    source: LoadedModelHandle,
    placements: InstancePlacement[],
    receiveShadow = true,
  ): void => {
    if (placements.length === 0) return;
    const parts = extractParts(source);
    for (const p of parts) {
      if (p.ownsGeometry) ownedDisposables.push(p.geometry);
    }
    const tmpMat = new THREE.Matrix4();
    for (const pl of placements) {
      for (const part of parts) {
        tmpMat.multiplyMatrices(pl.matrix, part.localMatrix);
        addToSectionBucket(pl.section, part.material, part.geometry, tmpMat, false, receiveShadow);
      }
    }
    propInstanceCount += placements.length;
  };

  // ---------------------------------------------------------------------------
  // 1. START & PADDOCK (spawn line t = 0)
  // ---------------------------------------------------------------------------
  const startFrame = track.sampleFrame(track.startT);
  const startYaw = Math.atan2(startFrame.tangent.x, startFrame.tangent.z);

  // Start arch exactly over the spawn line, spanning road (14m) + shoulders (2x3m = 20m).
  const archSpanFactor = Math.max(1.36, (track.roadWidth + track.shoulderWidth * 2 + 1.8) / Math.max(1, archHandle.metrics.width));
  placeLandmark(
    archHandle,
    startFrame.position.x,
    0,
    startFrame.position.z,
    startYaw,
    archSpanFactor,
    1.15,
    1.05,
    true,
  );

  // Grandstands on the outer right side facing the road (-right).
  const rightInwardYaw = Math.atan2(-startFrame.right.x, -startFrame.right.z);
  for (const dist of [-22, -2, 18, 38]) {
    const f = track.sampleFrame(((dist / track.length) % 1 + 1) % 1);
    const gx = f.position.x + f.right.x * (halfTotal + 10.5);
    const gz = f.position.z + f.right.z * (halfTotal + 10.5);
    const gsYaw = Math.atan2(-f.right.x, -f.right.z);
    const useCovered = dist === -2 || dist === 18;
    placeLandmark(
      useCovered ? grandStandCoveredHandle : grandStandHandle,
      gx,
      0,
      gz,
      gsYaw,
      1.05,
      1.0,
      1.0,
      true,
    );
  }

  // Pit wall separating track from paddock garages on the left side.
  const pitWallPlacements: InstancePlacement[] = [];
  for (let d = -26; d <= 44; d += 5.8) {
    const f = track.sampleFrame(((d / track.length) % 1 + 1) % 1);
    const px = f.position.x - f.right.x * (halfTotal + 0.6);
    const pz = f.position.z - f.right.z * (halfTotal + 0.6);
    const yaw = Math.atan2(f.tangent.x, f.tangent.z) + Math.PI / 2;
    pitWallPlacements.push({
      matrix: makeTransform(px, 0, pz, yaw, 1.0),
      section: Math.floor(f.t * SECTION_COUNT),
    });
  }

  // Pit garages & paddock tents behind the pit wall facing the road (+right).
  const garagePlacements: InstancePlacement[] = [];
  const garageClosedPlacements: InstancePlacement[] = [];
  const tentPlacements: InstancePlacement[] = [];
  const tentLongPlacements: InstancePlacement[] = [];

  for (const d of [-18, -5, 8, 21]) {
    const f = track.sampleFrame(((d / track.length) % 1 + 1) % 1);
    const px = f.position.x - f.right.x * (halfTotal + 10.2);
    const pz = f.position.z - f.right.z * (halfTotal + 10.2);
    const yaw = Math.atan2(f.right.x, f.right.z);
    const item = { matrix: makeTransform(px, 0, pz, yaw, 1.0), section: 0 };
    if (d === -18 || d === 8) garagePlacements.push(item);
    else garageClosedPlacements.push(item);
  }
  for (const d of [34, -30]) {
    const f = track.sampleFrame(((d / track.length) % 1 + 1) % 1);
    const px = f.position.x - f.right.x * (halfTotal + 9.8);
    const pz = f.position.z - f.right.z * (halfTotal + 9.8);
    const yaw = Math.atan2(f.right.x, f.right.z);
    if (d === 34) tentLongPlacements.push({ matrix: makeTransform(px, 0, pz, yaw, 1.0), section: 0 });
    else tentPlacements.push({ matrix: makeTransform(px, 0, pz, yaw, 1.0), section: 3 });
  }

  // Banner towers flanking the start straight exit.
  const bannerRedPlacements: InstancePlacement[] = [
    {
      matrix: makeTransform(
        startFrame.position.x - startFrame.right.x * (halfTotal + 2.2) + startFrame.tangent.x * 46,
        0,
        startFrame.position.z - startFrame.right.z * (halfTotal + 2.2) + startFrame.tangent.z * 46,
        rightInwardYaw,
      ),
      section: 0,
    },
  ];
  const bannerGreenPlacements: InstancePlacement[] = [
    {
      matrix: makeTransform(
        startFrame.position.x + startFrame.right.x * (halfTotal + 2.2) - startFrame.tangent.x * 32,
        0,
        startFrame.position.z + startFrame.right.z * (halfTotal + 2.2) - startFrame.tangent.z * 32,
        rightInwardYaw,
      ),
      section: 3,
    },
  ];

  // Flags around start arch & paddock
  const flagCheckersPlacements: InstancePlacement[] = [];
  const flagGreenPlacements: InstancePlacement[] = [];
  const flagRedPlacements: InstancePlacement[] = [];
  const flagTankcoPlacements: InstancePlacement[] = [];

  for (const sign of [-1, 1]) {
    flagCheckersPlacements.push({
      matrix: makeTransform(
        startFrame.position.x + startFrame.right.x * sign * (halfTotal + 2.4) + startFrame.tangent.x * 3.5,
        0,
        startFrame.position.z + startFrame.right.z * sign * (halfTotal + 2.4) + startFrame.tangent.z * 3.5,
        startYaw,
      ),
      section: 0,
    });
  }
  for (const d of [-12, 16, 40]) {
    const f = track.sampleFrame(((d / track.length) % 1 + 1) % 1);
    const sec = Math.floor(f.t * SECTION_COUNT);
    flagTankcoPlacements.push({
      matrix: makeTransform(
        f.position.x - f.right.x * (halfTotal + 2.4),
        0,
        f.position.z - f.right.z * (halfTotal + 2.4),
        Math.atan2(f.tangent.x, f.tangent.z),
      ),
      section: sec,
    });
  }

  // ---------------------------------------------------------------------------
  // 2. CORNERS & CHICANES (barriers, tire stacks, chevron boards, marshall flags)
  // ---------------------------------------------------------------------------
  const barrierRedPlacements: InstancePlacement[] = [];
  const barrierWhitePlacements: InstancePlacement[] = [];
  const tirePlacements: InstancePlacement[] = [];
  const chevronPlacements: InstancePlacement[] = [];
  const lightPostPlacements: InstancePlacement[] = [];
  const billboardPlacements: InstancePlacement[] = [];
  const billboardDoublePlacements: InstancePlacement[] = [];
  const treeLargePlacements: InstancePlacement[] = [];
  const treeSmallPlacements: InstancePlacement[] = [];

  // Track knockable placements
  const knockableSpecs: Array<{
    type: 'cone' | 'cone-flat' | 'box';
    pos: THREE.Vector3;
    yaw: number;
    scale: number;
    radius: number;
  }> = [];

  const SAMPLES = 120;
  let bestCornerT = 0.25;
  let bestCornerCurv = 0;
  for (let i = 0; i < SAMPLES; i++) {
    const t = i / SAMPLES;
    const f = track.sampleFrame(t);
    const absCurv = Math.abs(f.curvature);
    const sec = Math.floor(t * SECTION_COUNT);

    if (t > 0.14 && t < 0.45 && absCurv > bestCornerCurv) {
      bestCornerCurv = absCurv;
      bestCornerT = t;
    }

    // Corner outside edge: positive curvature turns right (+right), so outside is -right (-1).
    if (absCurv > 0.13) {
      const outerSign = f.curvature > 0 ? -1 : 1;
      const ox = f.position.x + f.right.x * outerSign * (halfTotal + 0.35);
      const oz = f.position.z + f.right.z * outerSign * (halfTotal + 0.35);
      const yaw = Math.atan2(f.tangent.x, f.tangent.z) + Math.PI / 2;

      if (i % 2 === 0) {
        barrierRedPlacements.push({ matrix: makeTransform(ox, 0, oz, yaw, 2.2, 1.35, 1.2), section: sec });
      } else {
        barrierWhitePlacements.push({ matrix: makeTransform(ox, 0, oz, yaw, 2.2, 1.35, 1.2), section: sec });
      }

      // Chevron turn sign boards spaced along outside edge facing approaching cars.
      if (i % 4 === 0 && (quality === 'high' || i % 8 === 0)) {
        const cx = f.position.x + f.right.x * outerSign * (halfTotal + 2.4);
        const cz = f.position.z + f.right.z * outerSign * (halfTotal + 2.4);
        const faceYaw = Math.atan2(-f.tangent.x, -f.tangent.z);
        chevronPlacements.push({ matrix: makeTransform(cx, 0, cz, faceYaw, 1.0), section: sec });
      }

      // Tire stacks behind the barrier on sharp corners (laid flat in columns).
      if (absCurv > 0.2 && i % 3 === 0 && (quality === 'high' || i % 6 === 0)) {
        const tx = f.position.x + f.right.x * outerSign * (halfTotal + 1.8);
        const tz = f.position.z + f.right.z * outerSign * (halfTotal + 1.8);
        for (let stack = 0; stack < (quality === 'high' ? 3 : 2); stack++) {
          tirePlacements.push({
            matrix: makeTransform(
              tx + (rng() - 0.5) * 0.14,
              0.25 + stack * 0.52,
              tz + (rng() - 0.5) * 0.14,
              rng() * Math.PI,
              1.45,
              1.65,
              1.65,
              Math.PI / 2,
            ),
            section: sec,
          });
        }
      }

      // Purposeful knockable apex & flat cones along the shoulder edge (clear of tarmac center).
      if (i % 5 === 0) {
        const innerSign = -outerSign;
        const coneX = f.position.x + f.right.x * innerSign * (halfRoad + 0.85);
        const coneZ = f.position.z + f.right.z * innerSign * (halfRoad + 0.85);
        knockableSpecs.push({
          type: i % 10 === 0 ? 'cone' : 'cone-flat',
          pos: new THREE.Vector3(coneX, 0, coneZ),
          yaw: rng() * Math.PI * 2,
          scale: 1.05,
          radius: 0.45,
        });
      }

      // Corner marshall flag
      if (i % 14 === 0) {
        const fx = f.position.x + f.right.x * outerSign * (halfTotal + 3.4);
        const fz = f.position.z + f.right.z * outerSign * (halfTotal + 3.4);
        const flagList = absCurv > 0.25 ? flagRedPlacements : flagGreenPlacements;
        flagList.push({ matrix: makeTransform(fx, 0, fz, yaw), section: sec });
      }
    } else {
      // Straights: sponsor billboards cleanly beyond shoulder edge.
      if (i % 11 === 4 && t > 0.08 && t < 0.92) {
        const sideSign = i % 22 < 11 ? 1 : -1;
        const bx = f.position.x + f.right.x * sideSign * (halfTotal + 5.8);
        const bz = f.position.z + f.right.z * sideSign * (halfTotal + 5.8);
        if (track.projectPoint(new THREE.Vector3(bx, 0, bz)).distance >= halfTotal + 4.0) {
          const faceYaw = Math.atan2(-f.tangent.x, -f.tangent.z);
          if (i % 2 === 0) {
            billboardDoublePlacements.push({ matrix: makeTransform(bx, 0, bz, faceYaw, 1.0), section: sec });
          } else {
            billboardPlacements.push({ matrix: makeTransform(bx, 0, bz, faceYaw, 1.0), section: sec });
          }
        }
      }
    }

    // Evenly spaced perimeter light towers
    const lightStride = quality === 'high' ? 8 : 12;
    if (i % lightStride === 2) {
      const sideSign = i % (lightStride * 2) === 2 ? 1 : -1;
      const lx = f.position.x + f.right.x * sideSign * (halfTotal + 3.2);
      const lz = f.position.z + f.right.z * sideSign * (halfTotal + 3.2);
      if (track.projectPoint(new THREE.Vector3(lx, 0, lz)).distance >= halfTotal + 2.2) {
        const yaw = Math.atan2(-f.right.x * sideSign, -f.right.z * sideSign);
        lightPostPlacements.push({ matrix: makeTransform(lx, 0, lz, yaw, 1.05), section: sec });
      }
    }
  }

  // Knockable cones along start/pit entry and small chicane crate boxes on outer shoulder.
  for (const d of [36, 44, 52]) {
    const f = track.sampleFrame(((d / track.length) % 1 + 1) % 1);
    knockableSpecs.push({
      type: 'cone',
      pos: new THREE.Vector3(
        f.position.x - f.right.x * (halfRoad + 0.9),
        0,
        f.position.z - f.right.z * (halfRoad + 0.9),
      ),
      yaw: 0,
      scale: 1.05,
      radius: 0.45,
    });
  }
  for (const tBox of [0.18, 0.56, 0.84]) {
    const f = track.sampleFrame(tBox);
    const side = tBox === 0.56 ? 1 : -1;
    const baseX = f.position.x + f.right.x * side * (halfRoad + 1.45);
    const baseZ = f.position.z + f.right.z * side * (halfRoad + 1.45);
    for (let k = 0; k < 2; k++) {
      knockableSpecs.push({
        type: 'box',
        pos: new THREE.Vector3(
          baseX + f.tangent.x * (k * 1.15),
          0,
          baseZ + f.tangent.z * (k * 1.15),
        ),
        yaw: rng() * Math.PI * 0.5,
        scale: 1.0,
        radius: 0.55,
      });
    }
  }

  // ---------------------------------------------------------------------------
  // 3. INFIELD & PERIMETER SEEDED TREE CLUSTERS (scale 0.85–1.20)
  // ---------------------------------------------------------------------------
  const treeClusters = quality === 'high' ? 46 : 26;
  const testPt = new THREE.Vector3();
  for (let c = 0; c < treeClusters; c++) {
    const t = c / treeClusters + (rng() - 0.5) * 0.015;
    const f = track.sampleFrame(t);
    const side = rng() > 0.42 ? 1 : -1;
    const distFromCenter = halfTotal + 11 + rng() * 26;
    const cx = f.position.x + f.right.x * side * distFromCenter;
    const cz = f.position.z + f.right.z * side * distFromCenter;
    const sec = Math.floor(f.t * SECTION_COUNT);

    const treesInCluster = quality === 'high' ? 2 + Math.floor(rng() * 3) : 1 + Math.floor(rng() * 2);
    for (let k = 0; k < treesInCluster; k++) {
      const tx = cx + (rng() - 0.5) * 14;
      const tz = cz + (rng() - 0.5) * 14;
      testPt.set(tx, 0, tz);
      // Keep well clear of EVERY part of the road & start paddock.
      if (track.projectPoint(testPt).distance < halfTotal + 7.5) continue;
      if (Math.abs(tx) < 30 && tz > -34 && tz < 44) continue;
      const scale = 0.85 + rng() * 0.35;
      const yaw = rng() * Math.PI * 2;
      const target = rng() > 0.45 ? treeLargePlacements : treeSmallPlacements;
      target.push({ matrix: makeTransform(tx, 0, tz, yaw, scale), section: sec });
    }
  }

  // Place all static batched prop groups (each partitioned into 4 spatial track sections!).
  placeBatched(barrierWallHandle, pitWallPlacements);
  placeBatched(pitGarageHandle, garagePlacements);
  placeBatched(pitGarageClosedHandle, garageClosedPlacements);
  placeBatched(tentHandle, tentPlacements);
  placeBatched(tentLongHandle, tentLongPlacements);
  placeBatched(bannerRedHandle, bannerRedPlacements);
  placeBatched(bannerGreenHandle, bannerGreenPlacements);
  placeBatched(barrierRedHandle, barrierRedPlacements);
  placeBatched(barrierWhiteHandle, barrierWhitePlacements);
  placeBatched(tireHandle, tirePlacements);
  placeBatched(flagCheckersHandle, flagCheckersPlacements);
  placeBatched(flagGreenHandle, flagGreenPlacements);
  placeBatched(flagRedHandle, flagRedPlacements);
  placeBatched(flagTankcoHandle, flagTankcoPlacements);
  placeBatched(billboardHandle, billboardPlacements);
  placeBatched(billboardDoubleHandle, billboardDoublePlacements);
  placeBatched(lightPostHandle, lightPostPlacements);
  placeBatched(treeLargeHandle, treeLargePlacements);
  placeBatched(treeSmallHandle, treeSmallPlacements);

  // Procedural chevron boards merged into per-section buckets as well (2 extra draw calls max per section).
  const chevronAssets = createSignboardGeometry();
  ownedDisposables.push(chevronAssets.boardGeo, chevronAssets.postGeo, chevronAssets.boardMat, chevronAssets.postMat, chevronAssets.tex);
  for (const cp of chevronPlacements) {
    addToSectionBucket(cp.section, chevronAssets.boardMat, chevronAssets.boardGeo, cp.matrix, false, true);
    addToSectionBucket(cp.section, chevronAssets.postMat, chevronAssets.postGeo, cp.matrix, false, true);
  }
  propInstanceCount += chevronPlacements.length;

  flushMergedSections();

  // ---------------------------------------------------------------------------
  // 4. KNOCKABLE CONES & BOXES (single InstancedMesh per prop type!)
  // ---------------------------------------------------------------------------
  const knockables: KnockableRecord[] = [];
  const knockablePools: KnockablePool[] = [];

  const buildKnockablePool = (
    type: 'cone' | 'cone-flat' | 'box',
    source: LoadedModelHandle,
  ): void => {
    const items = knockableSpecs.filter((s) => s.type === type);
    if (items.length === 0) return;

    const parts = extractParts(source);
    for (const p of parts) {
      if (p.ownsGeometry) ownedDisposables.push(p.geometry);
    }

    const pool: KnockablePool = {
      meshes: [],
      count: items.length,
      dirty: false,
    };

    for (const part of parts) {
      const im = new THREE.InstancedMesh(part.geometry, part.material, items.length);
      im.castShadow = false;
      im.receiveShadow = true;
      // Generous bounding sphere covering circuit so knocked cones are never wrongly culled.
      im.boundingSphere = new THREE.Sphere(new THREE.Vector3(55, 0, 0), 220);
      im.frustumCulled = false;
      group.add(im);
      instancedMeshes.push(im);
      pool.meshes.push({ mesh: im, localMatrix: part.localMatrix });
    }
    knockablePools.push(pool);

    const tmpObj = new THREE.Matrix4();
    items.forEach((spec, idx) => {
      const rec: KnockableRecord = {
        pool,
        index: idx,
        restPos: spec.pos.clone(),
        restYaw: spec.yaw,
        scale: spec.scale,
        radius: spec.radius,
        pos: spec.pos.clone(),
        vel: new THREE.Vector3(),
        rot: new THREE.Euler(0, spec.yaw, 0),
        rotVel: new THREE.Vector3(),
        knocked: false,
        settled: true,
      };
      knockables.push(rec);

      const m = makeTransform(spec.pos.x, spec.pos.y, spec.pos.z, spec.yaw, spec.scale);
      for (const mp of pool.meshes) {
        tmpObj.multiplyMatrices(m, mp.localMatrix);
        mp.mesh.setMatrixAt(idx, tmpObj);
      }
    });
    for (const mp of pool.meshes) {
      mp.mesh.instanceMatrix.needsUpdate = true;
    }
    propInstanceCount += items.length;
  };

  buildKnockablePool('cone', coneHandle);
  buildKnockablePool('cone-flat', coneFlatHandle);
  buildKnockablePool('box', boxHandle);

  const tmpQuat = new THREE.Quaternion();
  const tmpScale = new THREE.Vector3();
  const tmpMatWorld = new THREE.Matrix4();
  const tmpMatFinal = new THREE.Matrix4();

  const writeKnockableMatrix = (rec: KnockableRecord): void => {
    tmpQuat.setFromEuler(rec.rot);
    tmpScale.setScalar(rec.scale);
    tmpMatWorld.compose(rec.pos, tmpQuat, tmpScale);
    for (const mp of rec.pool.meshes) {
      tmpMatFinal.multiplyMatrices(tmpMatWorld, mp.localMatrix);
      mp.mesh.setMatrixAt(rec.index, tmpMatFinal);
    }
    rec.pool.dirty = true;
  };

  const resetKnockables = (): void => {
    for (const rec of knockables) {
      rec.pos.copy(rec.restPos);
      rec.vel.set(0, 0, 0);
      rec.rot.set(0, rec.restYaw, 0);
      rec.rotVel.set(0, 0, 0);
      rec.knocked = false;
      rec.settled = true;
      writeKnockableMatrix(rec);
    }
    for (const pool of knockablePools) {
      for (const mp of pool.meshes) {
        mp.mesh.instanceMatrix.needsUpdate = true;
        mp.mesh.computeBoundingSphere();
      }
      pool.dirty = false;
    }
  };

  const updateKnockables = (
    vehicles: readonly VehicleCollider[],
    dt: number,
    onHit?: () => void,
  ): void => {
    for (const rec of knockables) {
      // Sphere trigger against each vehicle
      for (const v of vehicles) {
        const dx = rec.pos.x - v.position.x;
        const dz = rec.pos.z - v.position.z;
        const hitDist = rec.radius + v.radius;
        const dSq = dx * dx + dz * dz;
        if (dSq < hitDist * hitDist && dSq > 1e-6) {
          const dist = Math.sqrt(dSq);
          const nx = dx / dist;
          const nz = dz / dist;
          const speed = Math.max(4, v.velocity.length());
          if (!rec.knocked || rec.settled) {
            onHit?.();
          }
          rec.knocked = true;
          rec.settled = false;
          // Push sideways & slightly forward with a crisp hop + tumble
          rec.pos.x = v.position.x + nx * (hitDist + 0.08);
          rec.pos.z = v.position.z + nz * (hitDist + 0.08);
          rec.vel.set(nx * speed * 0.72 + v.velocity.x * 0.3, 3.2 + Math.min(3.0, speed * 0.12), nz * speed * 0.72 + v.velocity.z * 0.3);
          rec.rotVel.set((nz) * 6.5, (rng() - 0.5) * 5, (-nx) * 6.5);
          writeKnockableMatrix(rec);
        }
      }

      if (rec.knocked && !rec.settled) {
        rec.vel.y -= 16 * dt;
        rec.pos.addScaledVector(rec.vel, dt);
        rec.rot.x += rec.rotVel.x * dt;
        rec.rot.y += rec.rotVel.y * dt;
        rec.rot.z += rec.rotVel.z * dt;

        if (rec.pos.y <= 0.12) {
          rec.pos.y = 0.12;
          if (Math.abs(rec.vel.y) > 1.2) {
            rec.vel.y *= -0.35;
          } else {
            rec.vel.y = 0;
          }
          rec.vel.x *= Math.pow(0.08, dt);
          rec.vel.z *= Math.pow(0.08, dt);
          rec.rotVel.multiplyScalar(Math.pow(0.08, dt));
          if (rec.vel.lengthSq() < 0.04 && rec.rotVel.lengthSq() < 0.05) {
            rec.settled = true;
          }
        }
        writeKnockableMatrix(rec);
      }
    }

    for (const pool of knockablePools) {
      if (!pool.dirty) continue;
      for (const mp of pool.meshes) {
        mp.mesh.instanceMatrix.needsUpdate = true;
      }
      pool.dirty = false;
    }
  };

  return {
    group,
    sectionCount: SECTION_COUNT,
    propInstanceCount,
    knockableCount: knockables.length,
    updateKnockables,
    resetKnockables,
    viewpoints: {
      cornerT: bestCornerT,
      farSideT: 0.56,
    },
    dispose() {
      for (const im of instancedMeshes) {
        im.removeFromParent();
        im.dispose();
      }
      for (const d of ownedDisposables) {
        d.dispose();
      }
      for (const h of ownedHandles) {
        h.release();
      }
      group.removeFromParent();
    },
  };
}
