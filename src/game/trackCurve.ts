import * as THREE from 'three';

export interface TrackDefinition {
  curve: THREE.CatmullRomCurve3;
  length: number;
  roadWidth: number;
  shoulderWidth: number;
  /** Parameter t in [0, 1) where the start/finish line and spawn grid sit. */
  startT: number;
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

  const up = new THREE.Vector3(0, 1, 0);
  const point = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const side = new THREE.Vector3();

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    curve.getPointAt(t, point);
    curve.getTangentAt(t, tangent).normalize();
    // Right-hand side perpendicular on XZ plane
    side.crossVectors(tangent, up).normalize();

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
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#2d333b';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle asphalt grain
  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  for (let i = 0; i < 650; i++) {
    const x = (i * 73) % 256;
    const y = (i * 137) % 256;
    ctx.fillRect(x, y, 2, 2);
  }

  // White edge lines
  ctx.fillStyle = '#e5e7eb';
  ctx.fillRect(8, 0, 6, 256);
  ctx.fillRect(242, 0, 6, 256);

  // Dashed center line
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.fillRect(125, 24, 6, 84);
  ctx.fillRect(125, 152, 6, 84);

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

export function createTrackBase(): TrackDefinition {
  const pts = CONTROL_POINTS.map(([x, y, z]) => new THREE.Vector3(x, y, z));
  const curve = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.5);
  const length = curve.getLength();
  const roadWidth = 14;
  const shoulderWidth = 2.8;
  const startT = 0;

  const group = new THREE.Group();
  group.name = 'track_base';

  const disposables: Array<{ dispose(): void }> = [];

  // Ground plane
  const groundGeo = new THREE.PlaneGeometry(760, 760);
  groundGeo.rotateX(-Math.PI / 2);
  const groundMat = new THREE.MeshStandardMaterial({
    color: '#3f6b3c',
    roughness: 0.96,
    metalness: 0.0,
  });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.position.set(55, -0.05, 0);
  ground.receiveShadow = true;
  group.add(ground);
  disposables.push(groundGeo, groundMat);

  // Runoff shoulder ribbon
  const shoulderGeo = buildRibbonGeometry(curve, 220, roadWidth / 2 + shoulderWidth, 0.0, 1);
  const shoulderMat = new THREE.MeshStandardMaterial({
    color: '#5b724f',
    roughness: 0.95,
    metalness: 0.0,
  });
  const shoulder = new THREE.Mesh(shoulderGeo, shoulderMat);
  shoulder.receiveShadow = true;
  group.add(shoulder);
  disposables.push(shoulderGeo, shoulderMat);

  // Smooth tarmac road ribbon
  const roadTex = createRoadTexture();
  const roadGeo = buildRibbonGeometry(curve, 260, roadWidth / 2, 0.03, Math.round(length / 10));
  const roadMat = new THREE.MeshStandardMaterial({
    map: roadTex,
    roughness: 0.88,
    metalness: 0.05,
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

  return {
    curve,
    length,
    roadWidth,
    shoulderWidth,
    startT,
    group,
    dispose() {
      for (const d of disposables) d.dispose();
    },
  };
}
