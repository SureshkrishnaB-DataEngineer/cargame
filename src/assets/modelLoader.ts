import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { MODEL_BY_ID, type ModelAssetEntry } from './modelManifest';

export type ModelLoadStatus = 'ok' | 'missing-texture' | 'error';
export type MaterialLightingMode = 'standard' | 'lambert' | 'original';

export interface LoadProgressEvent {
  loaded: number;
  total: number;
  url: string;
}

export interface ModelMetrics {
  /** World-space dimensions after scaling (meters). */
  width: number;
  height: number;
  length: number;
  /** Original unscaled GLB dimensions. */
  rawWidth: number;
  rawHeight: number;
  rawLength: number;
  /** Lowest Y coordinate in unscaled model space. */
  rawMinY: number;
  vertices: number;
  triangles: number;
  meshes: number;
}

export interface WheelBinding {
  name: string;
  pivot: THREE.Object3D;
  wheel: THREE.Object3D;
  radius: number;
  isFront: boolean;
}

export interface VehicleWheelRig {
  wheels: WheelBinding[];
  frontWheels: WheelBinding[];
  rearWheels: WheelBinding[];
  spinAngle: number;
  steerAngle: number;
}

export interface LoadedModelHandle {
  readonly entry: ModelAssetEntry;
  readonly root: THREE.Group;
  readonly status: ModelLoadStatus;
  readonly metrics: ModelMetrics;
  readonly wheelRig: VehicleWheelRig | null;
  readonly errorMessage?: string;
  readonly missingTextures: readonly string[];
  /** Applies a yaw offset in radians around +Y to the inner normalized model pivot. */
  setYawOffset(radians: number): void;
  /** Advances wheel spin (from speed in m/s) and front-wheel steer angle (radians). */
  updateWheels(speedMps: number, steerRad: number, dt: number): void;
  /** Idempotent release; disposes cached GPU resources when refCount reaches zero. */
  release(): void;
}

export interface AcquireModelOptions {
  /** Material lighting conversion mode for unlit roads/*.glb assets (default: 'standard'). */
  lightingMode?: MaterialLightingMode;
  /** Override centering on X/Z (default: true). */
  centerXZ?: boolean;
  /** Override grounding bottom to y = 0 (default: entry.groundToZero !== false). */
  groundToZero?: boolean;
  /** Optional tint applied only to a cloned material, never mutating cached shared materials. */
  tintColor?: THREE.ColorRepresentation;
  /** Enable castShadow/receiveShadow flags on meshes inside this handle. */
  castShadow?: boolean;
  receiveShadow?: boolean;
}

interface CacheEntry {
  key: string;
  entry: ModelAssetEntry;
  template: THREE.Group;
  metrics: ModelMetrics;
  status: ModelLoadStatus;
  missingTextures: string[];
  errorMessage?: string;
  geometries: Set<THREE.BufferGeometry>;
  materials: Set<THREE.Material>;
  textures: Set<THREE.Texture>;
  litMaterialsByMode: Map<string, Map<THREE.Material, THREE.Material>>;
  refCount: number;
  isFallback: boolean;
}

// 1x1 white PNG data URI so missing external colormap.png doesn't trigger 50 failed 404 requests.
const BLANK_PNG_DATA_URI =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/p9sAAAAASUVORK5CYII=';

const TEXTURE_PROP_KEYS = [
  'map',
  'normalMap',
  'roughnessMap',
  'metalnessMap',
  'emissiveMap',
  'aoMap',
  'alphaMap',
  'bumpMap',
  'envMap',
] as const;

function disposeTextureSafe(tex: THREE.Texture): void {
  const img = tex.image as unknown;
  if (typeof ImageBitmap !== 'undefined' && img instanceof ImageBitmap) {
    img.close();
  }
  tex.dispose();
}

function collectResources(
  root: THREE.Object3D,
  geometries: Set<THREE.BufferGeometry>,
  materials: Set<THREE.Material>,
  textures: Set<THREE.Texture>,
): void {
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    if (obj.geometry) geometries.add(obj.geometry);
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const mat of mats) {
      if (!mat) continue;
      materials.add(mat);
      const record = mat as unknown as Record<string, unknown>;
      for (const key of TEXTURE_PROP_KEYS) {
        const value = record[key];
        if (value instanceof THREE.Texture) {
          textures.add(value);
        }
      }
    }
  });
}

function computeGeometryCounts(root: THREE.Object3D): { vertices: number; triangles: number; meshes: number } {
  let vertices = 0;
  let triangles = 0;
  let meshes = 0;
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    meshes++;
    const pos = obj.geometry.getAttribute('position');
    if (pos) vertices += pos.count;
    const idx = obj.geometry.getIndex();
    if (idx) {
      triangles += Math.floor(idx.count / 3);
    } else if (pos) {
      triangles += Math.floor(pos.count / 3);
    }
  });
  return { vertices, triangles, meshes };
}

/**
 * Reverses triangle winding and recomputes normals when baking a negative-scale
 * transform into a BufferGeometry for safe use with InstancedMesh.
 */
export function bakeMirroredGeometryIfNeeded(
  geometry: THREE.BufferGeometry,
  matrix: THREE.Matrix4,
): THREE.BufferGeometry {
  const out = geometry.clone();
  out.applyMatrix4(matrix);
  if (matrix.determinant() < 0) {
    const idx = out.getIndex();
    if (idx) {
      const arr = idx.array as Uint16Array | Uint32Array;
      for (let i = 0; i + 2 < arr.length; i += 3) {
        const tmp = arr[i + 1];
        arr[i + 1] = arr[i + 2];
        arr[i + 2] = tmp;
      }
      idx.needsUpdate = true;
    } else {
      const pos = out.getAttribute('position');
      if (pos) {
        const arr = pos.array as Float32Array;
        for (let i = 0; i + 8 < arr.length; i += 9) {
          for (let c = 0; c < 3; c++) {
            const tmp = arr[i + 3 + c];
            arr[i + 3 + c] = arr[i + 6 + c];
            arr[i + 6 + c] = tmp;
          }
        }
        pos.needsUpdate = true;
      }
      const uv = out.getAttribute('uv');
      if (uv) {
        const arr = uv.array as Float32Array;
        for (let i = 0; i + 5 < arr.length; i += 6) {
          for (let c = 0; c < 2; c++) {
            const tmp = arr[i + 2 + c];
            arr[i + 2 + c] = arr[i + 4 + c];
            arr[i + 4 + c] = tmp;
          }
        }
        uv.needsUpdate = true;
      }
    }
    out.computeVertexNormals();
  }
  return out;
}

class ModelLoaderService {
  private readonly manager: THREE.LoadingManager;
  private readonly gltfLoader: GLTFLoader;
  private readonly cache = new Map<string, CacheEntry>();
  private readonly inflight = new Map<string, Promise<CacheEntry>>();
  private readonly progressListeners = new Set<(ev: LoadProgressEvent) => void>();
  private readonly colormapAvailability = new Map<string, Promise<boolean>>();
  private readonly redirectedMissingTextures = new Map<string, string>();
  private warnedMissingPaths = new Set<string>();

  constructor() {
    this.manager = new THREE.LoadingManager();
    this.manager.onProgress = (url, loaded, total) => {
      for (const listener of this.progressListeners) {
        listener({ url, loaded, total });
      }
    };
    this.manager.setURLModifier((url) => {
      // Redirect known-missing external Textures/colormap.png URLs to a 1x1 blank PNG
      // so we avoid 50 failed network 404s while keeping status='missing-texture' accurate.
      for (const [missingSuffix] of this.redirectedMissingTextures) {
        if (url.endsWith(missingSuffix)) {
          return BLANK_PNG_DATA_URI;
        }
      }
      return url;
    });
    this.gltfLoader = new GLTFLoader(this.manager);
  }

  onProgress(listener: (ev: LoadProgressEvent) => void): () => void {
    this.progressListeners.add(listener);
    return () => {
      this.progressListeners.delete(listener);
    };
  }

  /** Probes once per folder whether external Textures/colormap.png exists and returns an image. */
  private checkColormapExists(entry: ModelAssetEntry): Promise<boolean> {
    if (!entry.hasExternalColormap) return Promise.resolve(true);
    const dir = entry.path.slice(0, entry.path.lastIndexOf('/'));
    const texRel = `${dir}/Textures/colormap.png`;
    const cached = this.colormapAvailability.get(texRel);
    if (cached) return cached;

    const texUrl = entry.url.slice(0, entry.url.lastIndexOf('/')) + '/Textures/colormap.png';
    const check = (async () => {
      try {
        const res = await fetch(texUrl, { method: 'HEAD' });
        const ct = res.headers.get('content-type') || '';
        // Guard against SPA fallback returning 200 text/html for missing files.
        const ok = res.ok && ct.toLowerCase().startsWith('image/');
        if (!ok) {
          this.redirectedMissingTextures.set(texRel, texUrl);
          if (!this.warnedMissingPaths.has(texRel)) {
            this.warnedMissingPaths.add(texRel);
            console.warn(
              `[modelLoader] Missing external texture: ${texUrl}. Using fallback tint until uploaded.`,
            );
          }
        }
        return ok;
      } catch {
        this.redirectedMissingTextures.set(texRel, texUrl);
        return false;
      }
    })();

    this.colormapAvailability.set(texRel, check);
    return check;
  }

  private getOrCreateLitMaterial(
    cacheEntry: CacheEntry,
    source: THREE.Material,
    mode: MaterialLightingMode,
    missingColormap: boolean,
  ): THREE.Material {
    if (!missingColormap && mode === 'original') return source;
    const modeKey = missingColormap ? `${mode}:fallback` : mode;
    let map = cacheEntry.litMaterialsByMode.get(modeKey);
    if (!map) {
      map = new Map<THREE.Material, THREE.Material>();
      cacheEntry.litMaterialsByMode.set(modeKey, map);
    }
    const existing = map.get(source);
    if (existing) return existing;

    let converted: THREE.Material;
    if (missingColormap) {
      converted = new THREE.MeshStandardMaterial({
        name: `${source.name || 'mat'}_fallback`,
        color: new THREE.Color(cacheEntry.entry.fallbackColor),
        roughness: 0.52,
        metalness: 0.1,
        side: source.side,
      });
    } else if (source instanceof THREE.MeshBasicMaterial && cacheEntry.entry.unlitSource) {
      const isNet = /net/i.test(source.name) || source.transparent;
      const common = {
        name: `${source.name || 'mat'}_lit`,
        color: source.color.clone(),
        map: source.map,
        opacity: source.opacity,
        transparent: isNet ? false : source.transparent,
        alphaTest: isNet ? 0.45 : source.alphaTest,
        side: isNet ? THREE.DoubleSide : source.side,
      };
      converted =
        mode === 'lambert'
          ? new THREE.MeshLambertMaterial(common)
          : new THREE.MeshStandardMaterial({
              ...common,
              roughness: source.name === 'glass' ? 0.18 : source.name === 'carTire' ? 0.9 : 0.78,
              metalness: source.name === 'glass' ? 0.35 : 0.05,
            });
    } else {
      return source;
    }

    map.set(source, converted);
    cacheEntry.materials.add(converted);
    return converted;
  }

  private buildFallbackCacheEntry(entry: ModelAssetEntry, errorMessage: string): CacheEntry {
    const template = new THREE.Group();
    const w = entry.targetLength ? entry.targetLength * 0.45 : (entry.targetHeight ?? 1);
    const h = entry.targetHeight ?? (entry.targetLength ? entry.targetLength * 0.32 : 1);
    const l = entry.targetLength ?? (entry.targetHeight ?? 1);
    const geom = new THREE.BoxGeometry(w, h, l);
    geom.translate(0, h / 2, 0);
    const mat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(entry.fallbackColor || '#ef4444'),
      roughness: 0.65,
      metalness: 0.1,
    });
    const mesh = new THREE.Mesh(geom, mat);
    mesh.name = `${entry.id}_fallback`;
    template.add(mesh);

    const geometries = new Set<THREE.BufferGeometry>([geom]);
    const materials = new Set<THREE.Material>([mat]);
    const textures = new Set<THREE.Texture>();

    return {
      key: entry.url,
      entry,
      template,
      metrics: {
        width: w,
        height: h,
        length: l,
        rawWidth: w,
        rawHeight: h,
        rawLength: l,
        rawMinY: 0,
        vertices: geom.getAttribute('position').count,
        triangles: (geom.getIndex()?.count ?? 0) / 3,
        meshes: 1,
      },
      status: 'error',
      missingTextures: [],
      errorMessage,
      geometries,
      materials,
      textures,
      litMaterialsByMode: new Map(),
      refCount: 0,
      isFallback: true,
    };
  }

  private async loadTemplate(entry: ModelAssetEntry): Promise<CacheEntry> {
    const existing = this.cache.get(entry.url);
    if (existing) return existing;

    const pending = this.inflight.get(entry.url);
    if (pending) return pending;

    const promise = (async (): Promise<CacheEntry> => {
      const hasColormap = await this.checkColormapExists(entry);
      const missingTextures: string[] = [];
      if (entry.hasExternalColormap && !hasColormap) {
        const dir = entry.path.slice(0, entry.path.lastIndexOf('/'));
        missingTextures.push(`${dir}/Textures/colormap.png`);
      }

      try {
        const gltf = await new Promise<GLTF>((resolve, reject) => {
          this.gltfLoader.load(entry.url, resolve, undefined, reject);
        });

        const template = gltf.scene;
        template.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(template);
        const rawSize = new THREE.Vector3();
        box.getSize(rawSize);
        const counts = computeGeometryCounts(template);

        const geometries = new Set<THREE.BufferGeometry>();
        const materials = new Set<THREE.Material>();
        const textures = new Set<THREE.Texture>();
        collectResources(template, geometries, materials, textures);

        const metrics: ModelMetrics = {
          width: rawSize.x,
          height: rawSize.y,
          length: rawSize.z,
          rawWidth: rawSize.x,
          rawHeight: rawSize.y,
          rawLength: rawSize.z,
          rawMinY: Number.isFinite(box.min.y) ? box.min.y : 0,
          vertices: counts.vertices,
          triangles: counts.triangles,
          meshes: counts.meshes,
        };

        const cacheEntry: CacheEntry = {
          key: entry.url,
          entry,
          template,
          metrics,
          status: missingTextures.length > 0 ? 'missing-texture' : 'ok',
          missingTextures,
          geometries,
          materials,
          textures,
          litMaterialsByMode: new Map(),
          refCount: 0,
          isFallback: false,
        };
        this.cache.set(entry.url, cacheEntry);
        return cacheEntry;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        console.error(`[modelLoader] Failed to load model: ${entry.url}`, err);
        const fallback = this.buildFallbackCacheEntry(entry, msg);
        this.cache.set(entry.url, fallback);
        return fallback;
      } finally {
        this.inflight.delete(entry.url);
      }
    })();

    this.inflight.set(entry.url, promise);
    return promise;
  }

  private buildWheelRig(modelRoot: THREE.Object3D, entry: ModelAssetEntry): VehicleWheelRig | null {
    if (!entry.wheelNodeNames.length) return null;
    const wheels: WheelBinding[] = [];
    const frontWheels: WheelBinding[] = [];
    const rearWheels: WheelBinding[] = [];

    for (const nodeName of entry.wheelNodeNames) {
      const wheelObj = modelRoot.getObjectByName(nodeName);
      if (!wheelObj || !wheelObj.parent) continue;

      const isFront = /front/i.test(nodeName);
      // Compute world radius from bounding box in current normalized root scale.
      modelRoot.updateMatrixWorld(true);
      const wb = new THREE.Box3().setFromObject(wheelObj);
      const ws = new THREE.Vector3();
      wb.getSize(ws);
      const radius = Math.max(0.12, Math.max(ws.y, ws.z) * 0.5);

      // Wrap wheel in a pivot at the wheel's exact local origin so Y-steer and X-spin stay decoupled.
      const pivot = new THREE.Group();
      pivot.name = `${nodeName}_pivot`;
      pivot.position.copy(wheelObj.position);
      wheelObj.position.set(0, 0, 0);
      const parent = wheelObj.parent;
      parent.add(pivot);
      pivot.add(wheelObj);

      const binding: WheelBinding = { name: nodeName, pivot, wheel: wheelObj, radius, isFront };
      wheels.push(binding);
      if (isFront) frontWheels.push(binding);
      else rearWheels.push(binding);
    }

    if (wheels.length === 0) return null;
    return { wheels, frontWheels, rearWheels, spinAngle: 0, steerAngle: 0 };
  }

  async acquire(
    idOrEntry: string | ModelAssetEntry,
    options: AcquireModelOptions = {},
  ): Promise<LoadedModelHandle> {
    const entry = typeof idOrEntry === 'string' ? MODEL_BY_ID.get(idOrEntry) : idOrEntry;
    if (!entry) {
      throw new Error(`[modelLoader] Unknown model id: ${String(idOrEntry)}`);
    }

    const cacheEntry = await this.loadTemplate(entry);
    cacheEntry.refCount++;

    const lightingMode = options.lightingMode ?? 'standard';
    const centerXZ = options.centerXZ ?? true;
    const groundToZero = options.groundToZero ?? entry.groundToZero !== false;
    const missingColormap = cacheEntry.status === 'missing-texture';

    const root = new THREE.Group();
    root.name = `model_${entry.id}`;
    const yawGroup = new THREE.Group();
    yawGroup.name = `yaw_${entry.id}`;
    const instance = cacheEntry.template.clone(true);

    // Track any per-instance cloned materials (used only when tintColor is explicitly supplied).
    const instanceOwnedMaterials: THREE.Material[] = [];

    if (!cacheEntry.isFallback) {
      instance.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return;
        obj.castShadow = options.castShadow ?? false;
        obj.receiveShadow = options.receiveShadow ?? false;
        const mapOne = (mat: THREE.Material): THREE.Material => {
          const baseMat = this.getOrCreateLitMaterial(cacheEntry, mat, lightingMode, missingColormap);
          if (options.tintColor !== undefined) {
            const tinted = baseMat.clone();
            if ('color' in tinted && tinted.color instanceof THREE.Color) {
              tinted.color.set(options.tintColor);
            }
            instanceOwnedMaterials.push(tinted);
            return tinted;
          }
          return baseMat;
        };
        obj.material = Array.isArray(obj.material)
          ? obj.material.map(mapOne)
          : mapOne(obj.material);
      });
    } else if (options.castShadow || options.receiveShadow) {
      instance.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.castShadow = options.castShadow ?? false;
          obj.receiveShadow = options.receiveShadow ?? false;
        }
      });
    }

    // Normalize scale from Box3, optionally center X/Z and place bottom at y = 0.
    instance.updateMatrixWorld(true);
    const rawBox = new THREE.Box3().setFromObject(instance);
    const rawSize = new THREE.Vector3();
    const rawCenter = new THREE.Vector3();
    rawBox.getSize(rawSize);
    rawBox.getCenter(rawCenter);

    let scale = 1;
    if (entry.targetLength && rawSize.z > 1e-5) {
      scale = entry.targetLength / rawSize.z;
    } else if (entry.targetHeight && rawSize.y > 1e-5) {
      scale = entry.targetHeight / rawSize.y;
    }
    instance.scale.setScalar(scale);

    const offsetX = centerXZ ? -rawCenter.x * scale : 0;
    const offsetZ = centerXZ ? -rawCenter.z * scale : 0;
    const offsetY = groundToZero ? -rawBox.min.y * scale : 0;
    instance.position.set(offsetX, offsetY, offsetZ);

    yawGroup.add(instance);
    yawGroup.rotation.y = entry.yawOffsetRad;
    root.add(yawGroup);
    root.updateMatrixWorld(true);

    const scaledBox = new THREE.Box3().setFromObject(root);
    const scaledSize = new THREE.Vector3();
    scaledBox.getSize(scaledSize);

    const wheelRig = cacheEntry.isFallback ? null : this.buildWheelRig(instance, entry);

    let released = false;
    const handle: LoadedModelHandle = {
      entry,
      root,
      status: cacheEntry.status,
      metrics: {
        ...cacheEntry.metrics,
        width: scaledSize.x,
        height: scaledSize.y,
        length: scaledSize.z,
      },
      wheelRig,
      errorMessage: cacheEntry.errorMessage,
      missingTextures: cacheEntry.missingTextures,
      setYawOffset(radians: number): void {
        yawGroup.rotation.y = radians;
      },
      updateWheels(speedMps: number, steerRad: number, dt: number): void {
        if (!wheelRig) return;
        wheelRig.steerAngle = steerRad;
        for (const fw of wheelRig.frontWheels) {
          fw.pivot.rotation.y = steerRad;
          fw.wheel.rotation.x += (speedMps / fw.radius) * dt;
        }
        for (const rw of wheelRig.rearWheels) {
          rw.wheel.rotation.x += (speedMps / rw.radius) * dt;
        }
      },
      release: (): void => {
        if (released) return;
        released = true;
        if (root.parent) {
          root.parent.remove(root);
        }
        for (const m of instanceOwnedMaterials) {
          m.dispose();
        }
        this.releaseCacheEntry(cacheEntry);
      },
    };

    return handle;
  }

  private releaseCacheEntry(cacheEntry: CacheEntry): void {
    cacheEntry.refCount = Math.max(0, cacheEntry.refCount - 1);
    if (cacheEntry.refCount > 0) return;

    this.cache.delete(cacheEntry.key);
    for (const geo of cacheEntry.geometries) {
      geo.dispose();
    }
    for (const mat of cacheEntry.materials) {
      mat.dispose();
    }
    for (const tex of cacheEntry.textures) {
      disposeTextureSafe(tex);
    }
    cacheEntry.geometries.clear();
    cacheEntry.materials.clear();
    cacheEntry.textures.clear();
    cacheEntry.litMaterialsByMode.clear();
  }

  getCacheStats(): { cachedModels: number; activeRefs: number } {
    let activeRefs = 0;
    for (const c of this.cache.values()) activeRefs += c.refCount;
    return { cachedModels: this.cache.size, activeRefs };
  }
}

export const modelLoader = new ModelLoaderService();
