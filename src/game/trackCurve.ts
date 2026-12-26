import * as THREE from 'three';
import { createRng } from './rng';

export interface TrackFrame {
  t: number;
  position: THREE.Vector3;
  tangent: THREE.Vector3;
  /** Unit vector pointing right of driving direction (+X when tangent is +Z). */
  right: THREE.Vector3;
  /** Signed curvature: positive turns right, negative turns left. */
  curvature: number;
}

export interface TrackDefinition {
  curve: THREE.CatmullRomCurve3;
  length: number;
  roadWidth: number;
  shoulderWidth: number;
  /** Parameter t in [0, 1) where the start/finish line and spawn grid sit. */
  startT: number;
  sampleFrame(t: number): TrackFrame;
  /** Finds nearest spline sample (position, tangent, lateral offset, progress t). */
  projectPoint(pos: THREE.Vector3): {
    t: number;
    distance: number;
    signedLateral: number;
    closest: THREE.Vector3;
    tangent: THREE.Vector3;
    right: THREE.Vector3;
  };
  dispose(): void;
  group: THREE.Group;
}

const CONTROL_POINTS: ReadonlyArray<[number, number, number]> = [
  [0, 0, 0],
  [0, 0, 62],
  [18, 0, 112],
  [66, 0, 126],
  [112, 0, 96],
  [118, 0, 44],
  [84, 0, 10],
  [92, 0, -34],
  [120, 0, -76],
  [90, 0, -118],
  [36, 0, -120],
  [6, 0, -82],
];

const UP = new THREE.Vector3(0, 1, 0);

function buildRibbonGeometry(
  curve: THREE.CatmullRomCurve3,
  segments: number,
  halfWidth: number,
  yOffset: number,
  uRepeat: number,
): THREE.BufferGeometry {
  const positions = new Float32Array((segments + 1) * 2 * 3);
  const normals = new Float32Array((segments + 1) * 2 * 3);
  const uvs = new Float32Array((segments + 1) * 2 * 2);
  const indices: number[] = [];

  const point = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const side = new THREE.Vector3();

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    curve.getPointAt(t, point);
    curve.getTangentAt(t, tangent).normalize();
    side.crossVectors(tangent, UP).normalize();

    const lx = point.x - side.x * halfWidth;
    const lz = point.z - side.z * halfWidth;
    const rx = point.x + side.x * halfWidth;
    const rz = point.z + side.z * halfWidth;

    const vi = i * 2;
    positions[vi * 3 + 0] = lx;
    positions[vi * 3 + 1] = yOffset;
    positions[vi * 3 + 2] = lz;
    positions[(vi + 1) * 3 + 0] = rx;
    positions[(vi + 1) * 3 + 1] = yOffset;
    positions[(vi + 1) * 3 + 2] = rz;

    normals[vi * 3 + 1] = 1;
    normals[(vi + 1) * 3 + 1] = 1;

    const vCoord = t * uRepeat;
    uvs[vi * 2 + 0] = 0;
    uvs[vi * 2 + 1] = vCoord;
    uvs[(vi + 1) * 2 + 0] = 1;
    uvs[(vi + 1) * 2 + 1] = vCoord;

    if (i < segments) {
      const a = vi;
      const b = vi + 1;
      const c = vi + 2;
      const d = vi + 3;
      // CCW winding when viewed from +Y so FrontSide faces upward.
      indices.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

function createRoadTexture(): THREE.CanvasTexture {
  const rng = createRng(4049);
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#2d333b';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle seeded asphalt noise (no diagonal modulo pattern).
  for (let i = 0; i < 2400; i++) {
    const x = Math.floor(rng() * 256);
    const y = Math.floor(rng() * 256);
    const shade = rng() > 0.5 ? 'rgba(255,255,255,0.032)' : 'rgba(0,0,0,0.06)';
    ctx.fillStyle = shade;
    ctx.fillRect(x, y, 2, 2);
  }

  // Slight tire groove darkening along racing lanes.
  ctx.fillStyle = 'rgba(0,0,0,0.09)';
  ctx.fillRect(46, 0, 44, 256);
  ctx.fillRect(166, 0, 44, 256);

  // Red/white subtle shoulder edge kerb stripe hints + crisp white edge line.
  ctx.fillStyle = '#e5e7eb';
  ctx.fillRect(8, 0, 6, 256);
  ctx.fillRect(242, 0, 6, 256);

  // Dashed center line.
  ctx.fillStyle = 'rgba(255,255,255,0.42)';
  ctx.fillRect(125, 22, 6, 86);
  ctx.fillRect(125, 150, 6, 86);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createCheckerTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const cols = 16;
  const rows = 4;
  const cw = canvas.width / cols;
  const ch = canvas.height / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#f8fafc' : '#111827';
      ctx.fillRect(c * cw, r * ch, cw, ch);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGrassTexture(): THREE.CanvasTexture {
  const rng = createRng(9901);
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#3f6d3a';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle mowed stripes + natural grain
  ctx.fillStyle = 'rgba(255,255,255,0.035)';
  ctx.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 1800; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(130,190,90,0.06)' : 'rgba(20,50,20,0.08)';
    ctx.fillRect(Math.floor(rng() * 256), Math.floor(rng() * 256), 3, 3);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(28, 28);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createTrackBase(): TrackDefinition {
  const pts = CONTROL_POINTS.map(([x, y, z]) => new THREE.Vector3(x, y, z));
  const curve = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.5);
  const length = curve.getLength();
  const roadWidth = 14;
  const shoulderWidth = 3.0;
  const startT = 0;

  // Pre-sample lookup table for fast O(N) projection & curvature queries without allocations.
  const SAMPLE_COUNT = 240;
  const samplePos: THREE.Vector3[] = [];
  const sampleTan: THREE.Vector3[] = [];
  const sampleRight: THREE.Vector3[] = [];
  const sampleCurv: number[] = [];

  for (let i = 0; i < SAMPLE_COUNT; i++) {
    const t = i / SAMPLE_COUNT;
    const p = curve.getPointAt(t);
    const tan = curve.getTangentAt(t).normalize();
    const right = new THREE.Vector3().crossVectors(tan, UP).normalize();
    samplePos.push(p);
    sampleTan.push(tan);
    sampleRight.push(right);
  }
  for (let i = 0; i < SAMPLE_COUNT; i++) {
    const prev = sampleTan[(i - 2 + SAMPLE_COUNT) % SAMPLE_COUNT];
    const next = sampleTan[(i + 2) % SAMPLE_COUNT];
    // Signed turning angle across 4 sample steps
    const crossY = prev.z * next.x - prev.x * next.z;
    const dot = THREE.MathUtils.clamp(prev.dot(next), -1, 1);
    const angle = Math.atan2(crossY, dot);
    // Positive = turning toward +right (clockwise on XZ looking from +Y)
    sampleCurv.push(-angle);
  }

  const group = new THREE.Group();
  group.name = 'track_base';
  const disposables: Array<{ dispose(): void }> = [];

  // Ground plane with subtle grass stripes
  const grassTex = createGrassTexture();
  const groundGeo = new THREE.PlaneGeometry(800, 800);
  groundGeo.rotateX(-Math.PI / 2);
  const groundMat = new THREE.MeshStandardMaterial({
    map: grassTex,
    roughness: 0.96,
    metalness: 0.0,
  });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.position.set(55, -0.05, 0);
  ground.receiveShadow = true;
  group.add(ground);
  disposables.push(grassTex, groundGeo, groundMat);

  // Runoff shoulder ribbon (gravel/turf edge)
  const shoulderGeo = buildRibbonGeometry(curve, 240, roadWidth / 2 + shoulderWidth, 0.0, 1);
  const shoulderMat = new THREE.MeshStandardMaterial({
    color: '#6b7a59',
    roughness: 0.95,
    metalness: 0.0,
  });
  const shoulder = new THREE.Mesh(shoulderGeo, shoulderMat);
  shoulder.receiveShadow = true;
  group.add(shoulder);
  disposables.push(shoulderGeo, shoulderMat);

  // Smooth tarmac road ribbon
  const roadTex = createRoadTexture();
  const roadGeo = buildRibbonGeometry(curve, 280, roadWidth / 2, 0.03, Math.round(length / 10));
  const roadMat = new THREE.MeshStandardMaterial({
    map: roadTex,
    roughness: 0.88,
    metalness: 0.04,
  });
  const road = new THREE.Mesh(roadGeo, roadMat);
  road.receiveShadow = true;
  group.add(road);
  disposables.push(roadTex, roadGeo, roadMat);

  // Start / Finish checkered strip
  const startPos = curve.getPointAt(startT);
  const startTan = curve.getTangentAt(startT).normalize();
  const startYaw = Math.atan2(startTan.x, startTan.z);
  const checkerTex = createCheckerTexture();
  const checkerGeo = new THREE.PlaneGeometry(roadWidth - 0.6, 3.0);
  checkerGeo.rotateX(-Math.PI / 2);
  const checkerMat = new THREE.MeshStandardMaterial({
    map: checkerTex,
    roughness: 0.72,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const checker = new THREE.Mesh(checkerGeo, checkerMat);
  checker.position.set(startPos.x, 0.045, startPos.z);
  checker.rotation.y = startYaw;
  checker.receiveShadow = true;
  group.add(checker);
  disposables.push(checkerTex, checkerGeo, checkerMat);

  const sampleFrame = (t: number): TrackFrame => {
    const wrapped = ((t % 1) + 1) % 1;
    const position = curve.getPointAt(wrapped);
    const tangent = curve.getTangentAt(wrapped).normalize();
    const right = new THREE.Vector3().crossVectors(tangent, UP).normalize();
    const idx = Math.floor(wrapped * SAMPLE_COUNT) % SAMPLE_COUNT;
    return { t: wrapped, position, tangent, right, curvature: sampleCurv[idx] };
  };

  const diffVec = new THREE.Vector3();
  const projectPoint = (pos: THREE.Vector3) => {
    let bestIdx = 0;
    let bestDistSq = Infinity;
    for (let i = 0; i < SAMPLE_COUNT; i++) {
      const dx = pos.x - samplePos[i].x;
      const dz = pos.z - samplePos[i].z;
      const dSq = dx * dx + dz * dz;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestIdx = i;
      }
    }
    const closest = samplePos[bestIdx];
    const tangent = sampleTan[bestIdx];
    const right = sampleRight[bestIdx];
    diffVec.set(pos.x - closest.x, 0, pos.z - closest.z);
    const signedLateral = diffVec.dot(right);
    return {
      t: bestIdx / SAMPLE_COUNT,
      distance: Math.sqrt(bestDistSq),
      signedLateral,
      closest,
      tangent,
      right,
    };
  };

  return {
    curve,
    length,
    roadWidth,
    shoulderWidth,
    startT,
    sampleFrame,
    projectPoint,
    group,
    dispose() {
      for (const d of disposables) d.dispose();
    },
  };
}
