// Auto-generated from Phase 1 GLB audit (162 assets).
// Original files in Public/models/ are untouched.
// Paths preserve exact upper/lower case for GitHub Pages compatibility.

export type AssetCategory =
  | 'race'
  | 'kart'
  | 'street'
  | 'road'
  | 'landmark'
  | 'prop'
  | 'part';

export interface VehicleStats {
  /** 1..5 relative top speed rating. */
  speed: number;
  /** 1..5 relative acceleration rating. */
  accel: number;
  /** 1..5 relative handling rating. */
  handling: number;
  tags: string[];
}

export interface ModelAssetEntry {
  readonly id: string;
  /** Path relative to Vite BASE_URL (exact case preserved). */
  readonly path: string;
  /** Full URL resolved against import.meta.env.BASE_URL. */
  readonly url: string;
  readonly category: AssetCategory;
  readonly displayName: string;
  /** Desired length along Z after scaling (meters). */
  readonly targetLength?: number;
  /** Desired height along Y after scaling (meters). */
  readonly targetHeight?: number;
  /** Yaw correction in radians so vehicles face +Z (tuned in ?inspect=1). */
  readonly yawOffsetRad: number;
  /** Separate driving wheel node names (excludes spare wheel-back on suv.glb). */
  readonly wheelNodeNames: readonly string[];
  readonly stats?: VehicleStats;
  readonly isKnockable?: boolean;
  /** True when the GLB references external Textures/colormap.png. */
  readonly hasExternalColormap?: boolean;
  /** True when the GLB was exported with KHR_materials_unlit. */
  readonly unlitSource?: boolean;
  /** Set false for elevated decks such as roadStraightBridgeMid.glb. */
  readonly groundToZero?: boolean;
  /** Tint color used if external colormap.png is missing or load fails. */
  readonly fallbackColor: string;
}

type RawAssetEntry = Omit<ModelAssetEntry, 'url'>;

export function resolveAssetUrl(relativePath: string): string {
  const base = import.meta.env.BASE_URL || './';
  const normalizedBase = base.endsWith('/') ? base : base + '/';
  return normalizedBase + relativePath.replace(/^\/+/, '');
}

const RAW_ASSETS: readonly RawAssetEntry[] = [
  {
    "id": "props-box",
    "path": "models/Props/box.glb",
    "category": "prop",
    "displayName": "Box",
    "targetHeight": 0.85,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "isKnockable": true,
    "hasExternalColormap": true,
    "fallbackColor": "#b45309"
  },
  {
    "id": "props-cone-flat",
    "path": "models/Props/cone-flat.glb",
    "category": "prop",
    "displayName": "Cone Flat",
    "targetHeight": 0.45,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "isKnockable": true,
    "hasExternalColormap": true,
    "fallbackColor": "#f97316"
  },
  {
    "id": "props-cone",
    "path": "models/Props/cone.glb",
    "category": "prop",
    "displayName": "Cone",
    "targetHeight": 0.78,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "isKnockable": true,
    "hasExternalColormap": true,
    "fallbackColor": "#f97316"
  },
  {
    "id": "props-debris-bolt",
    "path": "models/Props/debris-bolt.glb",
    "category": "part",
    "displayName": "Debris Bolt",
    "targetHeight": 0.26,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "hasExternalColormap": true,
    "fallbackColor": "#94a3b8"
  },
  {
    "id": "props-debris-bumper",
    "path": "models/Props/debris-bumper.glb",
    "category": "part",
    "displayName": "Debris Bumper",
    "targetHeight": 0.4,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "hasExternalColormap": true,
    "fallbackColor": "#94a3b8"
  },
  {
    "id": "props-debris-door-window",
    "path": "models/Props/debris-door-window.glb",
    "category": "part",
    "displayName": "Debris Door Window",
    "targetHeight": 0.9,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "hasExternalColormap": true,
    "fallbackColor": "#94a3b8"
  },
  {
    "id": "props-debris-door",
    "path": "models/Props/debris-door.glb",
    "category": "part",
    "displayName": "Debris Door",
    "targetHeight": 0.9,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "hasExternalColormap": true,
    "fallbackColor": "#94a3b8"
  },
  {
    "id": "props-debris-drivetrain-axle",
    "path": "models/Props/debris-drivetrain-axle.glb",
    "category": "part",
    "displayName": "Debris Drivetrain Axle",
    "targetHeight": 0.3,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "hasExternalColormap": true,
    "fallbackColor": "#94a3b8"
  },
  {
    "id": "props-debris-drivetrain",
    "path": "models/Props/debris-drivetrain.glb",
    "category": "part",
    "displayName": "Debris Drivetrain",
    "targetHeight": 0.3,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "hasExternalColormap": true,
    "fallbackColor": "#94a3b8"
  },
  {
    "id": "props-debris-nut",
    "path": "models/Props/debris-nut.glb",
    "category": "part",
    "displayName": "Debris Nut",
    "targetHeight": 0.2,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "hasExternalColormap": true,
    "fallbackColor": "#94a3b8"
  },
  {
    "id": "props-debris-plate-a",
    "path": "models/Props/debris-plate-a.glb",
    "category": "part",
    "displayName": "Debris Plate A",
    "targetHeight": 0.2,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "hasExternalColormap": true,
    "fallbackColor": "#94a3b8"
  },
  {
    "id": "props-debris-plate-b",
    "path": "models/Props/debris-plate-b.glb",
    "category": "part",
    "displayName": "Debris Plate B",
    "targetHeight": 0.2,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "hasExternalColormap": true,
    "fallbackColor": "#94a3b8"
  },
  {
    "id": "props-debris-plate-small-a",
    "path": "models/Props/debris-plate-small-a.glb",
    "category": "part",
    "displayName": "Debris Plate Small A",
    "targetHeight": 0.2,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "hasExternalColormap": true,
    "fallbackColor": "#94a3b8"
  },
  {
    "id": "props-debris-plate-small-b",
    "path": "models/Props/debris-plate-small-b.glb",
    "category": "part",
    "displayName": "Debris Plate Small B",
    "targetHeight": 0.2,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "hasExternalColormap": true,
    "fallbackColor": "#94a3b8"
  },
  {
    "id": "props-debris-spoiler-a",
    "path": "models/Props/debris-spoiler-a.glb",
    "category": "part",
    "displayName": "Debris Spoiler A",
    "targetHeight": 0.3,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "hasExternalColormap": true,
    "fallbackColor": "#94a3b8"
  },
  {
    "id": "props-debris-spoiler-b",
    "path": "models/Props/debris-spoiler-b.glb",
    "category": "part",
    "displayName": "Debris Spoiler B",
    "targetHeight": 0.35,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "hasExternalColormap": true,
    "fallbackColor": "#94a3b8"
  },
  {
    "id": "props-debris-tire",
    "path": "models/Props/debris-tire.glb",
    "category": "part",
    "displayName": "Debris Tire",
    "targetHeight": 0.6,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "hasExternalColormap": true,
    "fallbackColor": "#1f2937"
  },
  {
    "id": "props-wheel-dark",
    "path": "models/Props/wheel-dark.glb",
    "category": "part",
    "displayName": "Wheel Dark",
    "targetHeight": 0.6,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "hasExternalColormap": true,
    "fallbackColor": "#1f2937"
  },
  {
    "id": "props-wheel-default",
    "path": "models/Props/wheel-default.glb",
    "category": "part",
    "displayName": "Wheel Default",
    "targetHeight": 0.6,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "hasExternalColormap": true,
    "fallbackColor": "#1f2937"
  },
  {
    "id": "props-wheel-racing",
    "path": "models/Props/wheel-racing.glb",
    "category": "part",
    "displayName": "Wheel Racing",
    "targetHeight": 0.6,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "hasExternalColormap": true,
    "fallbackColor": "#1f2937"
  },
  {
    "id": "props-wheel-tractor-back",
    "path": "models/Props/wheel-tractor-back.glb",
    "category": "part",
    "displayName": "Wheel Tractor Back",
    "targetHeight": 0.88,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "hasExternalColormap": true,
    "fallbackColor": "#1f2937"
  },
  {
    "id": "props-wheel-tractor-dark-back",
    "path": "models/Props/wheel-tractor-dark-back.glb",
    "category": "part",
    "displayName": "Wheel Tractor Dark Back",
    "targetHeight": 0.88,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "hasExternalColormap": true,
    "fallbackColor": "#1f2937"
  },
  {
    "id": "props-wheel-tractor-dark-front",
    "path": "models/Props/wheel-tractor-dark-front.glb",
    "category": "part",
    "displayName": "Wheel Tractor Dark Front",
    "targetHeight": 0.54,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "hasExternalColormap": true,
    "fallbackColor": "#1f2937"
  },
  {
    "id": "props-wheel-tractor-front",
    "path": "models/Props/wheel-tractor-front.glb",
    "category": "part",
    "displayName": "Wheel Tractor Front",
    "targetHeight": 0.54,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "hasExternalColormap": true,
    "fallbackColor": "#1f2937"
  },
  {
    "id": "props-wheel-truck",
    "path": "models/Props/wheel-truck.glb",
    "category": "part",
    "displayName": "Wheel Truck",
    "targetHeight": 0.6,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "hasExternalColormap": true,
    "fallbackColor": "#1f2937"
  },
  {
    "id": "cars-ambulance",
    "path": "models/cars/ambulance.glb",
    "category": "street",
    "displayName": "Ambulance",
    "targetLength": 5.8,
    "yawOffsetRad": 0,
    "wheelNodeNames": [
      "wheel-front-right",
      "wheel-front-left",
      "wheel-back-right",
      "wheel-back-left"
    ],
    "stats": {
      "speed": 4,
      "accel": 3,
      "handling": 2,
      "tags": [
        "Emergency",
        "Heavy"
      ]
    },
    "hasExternalColormap": true,
    "fallbackColor": "#f8fafc"
  },
  {
    "id": "cars-delivery-flat",
    "path": "models/cars/delivery-flat.glb",
    "category": "street",
    "displayName": "Delivery Flat",
    "targetLength": 5.5,
    "yawOffsetRad": 0,
    "wheelNodeNames": [
      "wheel-back-left",
      "wheel-front-left",
      "wheel-back-right",
      "wheel-front-right"
    ],
    "stats": {
      "speed": 3,
      "accel": 2,
      "handling": 2,
      "tags": [
        "Flatbed",
        "Wide"
      ]
    },
    "hasExternalColormap": true,
    "fallbackColor": "#9ca3af"
  },
  {
    "id": "cars-delivery",
    "path": "models/cars/delivery.glb",
    "category": "street",
    "displayName": "Delivery",
    "targetLength": 5.5,
    "yawOffsetRad": 0,
    "wheelNodeNames": [
      "wheel-front-right",
      "wheel-front-left",
      "wheel-back-right",
      "wheel-back-left"
    ],
    "stats": {
      "speed": 3,
      "accel": 2,
      "handling": 2,
      "tags": [
        "Cargo",
        "Heavy"
      ]
    },
    "hasExternalColormap": true,
    "fallbackColor": "#94a3b8"
  },
  {
    "id": "cars-firetruck",
    "path": "models/cars/firetruck.glb",
    "category": "street",
    "displayName": "Firetruck",
    "targetLength": 6.8,
    "yawOffsetRad": 0,
    "wheelNodeNames": [
      "wheel-front-right",
      "wheel-front-left",
      "wheel-back-right",
      "wheel-back-left"
    ],
    "stats": {
      "speed": 3,
      "accel": 2,
      "handling": 1,
      "tags": [
        "Rig",
        "Massive"
      ]
    },
    "hasExternalColormap": true,
    "fallbackColor": "#b91c1c"
  },
  {
    "id": "cars-garbage-truck",
    "path": "models/cars/garbage-truck.glb",
    "category": "street",
    "displayName": "Garbage Truck",
    "targetLength": 6.6,
    "yawOffsetRad": 0,
    "wheelNodeNames": [
      "wheel-front-left",
      "wheel-front-right",
      "wheel-back-right",
      "wheel-back-left"
    ],
    "stats": {
      "speed": 2,
      "accel": 2,
      "handling": 1,
      "tags": [
        "Rig",
        "Chaos"
      ]
    },
    "hasExternalColormap": true,
    "fallbackColor": "#4d7c0f"
  },
  {
    "id": "cars-hatchback-sports",
    "path": "models/cars/hatchback-sports.glb",
    "category": "street",
    "displayName": "Hatchback Sports",
    "targetLength": 4.3,
    "yawOffsetRad": 0,
    "wheelNodeNames": [
      "wheel-front-right",
      "wheel-front-left",
      "wheel-back-right",
      "wheel-back-left"
    ],
    "stats": {
      "speed": 4,
      "accel": 4,
      "handling": 4,
      "tags": [
        "Hot Hatch",
        "Agile"
      ]
    },
    "hasExternalColormap": true,
    "fallbackColor": "#06b6d4"
  },
  {
    "id": "cars-kart-oobi",
    "path": "models/cars/kart-oobi.glb",
    "category": "kart",
    "displayName": "Kart Oobi",
    "targetLength": 2.1,
    "yawOffsetRad": 0,
    "wheelNodeNames": [
      "wheel-back-right",
      "wheel-front-left",
      "wheel-front-right",
      "wheel-back-left"
    ],
    "stats": {
      "speed": 3,
      "accel": 5,
      "handling": 5,
      "tags": [
        "Kart",
        "Nimble"
      ]
    },
    "hasExternalColormap": true,
    "fallbackColor": "#ef4444"
  },
  {
    "id": "cars-kart-oodi",
    "path": "models/cars/kart-oodi.glb",
    "category": "kart",
    "displayName": "Kart Oodi",
    "targetLength": 2.1,
    "yawOffsetRad": 0,
    "wheelNodeNames": [
      "wheel-back-right",
      "wheel-back-left",
      "wheel-front-left",
      "wheel-front-right"
    ],
    "stats": {
      "speed": 3,
      "accel": 4,
      "handling": 5,
      "tags": [
        "Kart",
        "Cornering"
      ]
    },
    "hasExternalColormap": true,
    "fallbackColor": "#3b82f6"
  },
  {
    "id": "cars-kart-ooli",
    "path": "models/cars/kart-ooli.glb",
    "category": "kart",
    "displayName": "Kart Ooli",
    "targetLength": 2.1,
    "yawOffsetRad": 0,
    "wheelNodeNames": [
      "wheel-back-right",
      "wheel-front-left",
      "wheel-front-right",
      "wheel-back-left"
    ],
    "stats": {
      "speed": 3,
      "accel": 5,
      "handling": 4,
      "tags": [
        "Kart",
        "Light"
      ]
    },
    "hasExternalColormap": true,
    "fallbackColor": "#22c55e"
  },
  {
    "id": "cars-kart-oopi",
    "path": "models/cars/kart-oopi.glb",
    "category": "kart",
    "displayName": "Kart Oopi",
    "targetLength": 2.1,
    "yawOffsetRad": 0,
    "wheelNodeNames": [
      "wheel-back-left",
      "wheel-front-right",
      "wheel-front-left",
      "wheel-back-right"
    ],
    "stats": {
      "speed": 3,
      "accel": 4,
      "handling": 5,
      "tags": [
        "Kart",
        "Balanced"
      ]
    },
    "hasExternalColormap": true,
    "fallbackColor": "#eab308"
  },
  {
    "id": "cars-kart-oozi",
    "path": "models/cars/kart-oozi.glb",
    "category": "kart",
    "displayName": "Kart Oozi",
    "targetLength": 2.1,
    "yawOffsetRad": 0,
    "wheelNodeNames": [
      "wheel-front-right",
      "wheel-front-left",
      "wheel-back-right",
      "wheel-back-left"
    ],
    "stats": {
      "speed": 4,
      "accel": 4,
      "handling": 4,
      "tags": [
        "Kart",
        "Zippy"
      ]
    },
    "hasExternalColormap": true,
    "fallbackColor": "#a855f7"
  },
  {
    "id": "cars-police",
    "path": "models/cars/police.glb",
    "category": "street",
    "displayName": "Police",
    "targetLength": 4.7,
    "yawOffsetRad": 0,
    "wheelNodeNames": [
      "wheel-back-left",
      "wheel-front-left",
      "wheel-back-right",
      "wheel-front-right"
    ],
    "stats": {
      "speed": 4,
      "accel": 4,
      "handling": 3,
      "tags": [
        "Interceptor",
        "Fast"
      ]
    },
    "hasExternalColormap": true,
    "fallbackColor": "#1e3a8a"
  },
  {
    "id": "cars-race-future",
    "path": "models/cars/race-future.glb",
    "category": "race",
    "displayName": "Race Future",
    "targetLength": 4.9,
    "yawOffsetRad": 0,
    "wheelNodeNames": [
      "wheel-back-left",
      "wheel-back-right",
      "wheel-front-left",
      "wheel-front-right"
    ],
    "stats": {
      "speed": 5,
      "accel": 5,
      "handling": 4,
      "tags": [
        "Concept",
        "Top Speed"
      ]
    },
    "hasExternalColormap": true,
    "fallbackColor": "#38bdf8"
  },
  {
    "id": "cars-race",
    "path": "models/cars/race.glb",
    "category": "race",
    "displayName": "Race",
    "targetLength": 4.8,
    "yawOffsetRad": 0,
    "wheelNodeNames": [
      "wheel-front-left",
      "wheel-front-right",
      "wheel-back-left",
      "wheel-back-right"
    ],
    "stats": {
      "speed": 5,
      "accel": 5,
      "handling": 5,
      "tags": [
        "Formula",
        "Apex"
      ]
    },
    "hasExternalColormap": true,
    "fallbackColor": "#e63946"
  },
  {
    "id": "cars-sedan-sports",
    "path": "models/cars/sedan-sports.glb",
    "category": "street",
    "displayName": "Sedan Sports",
    "targetLength": 4.5,
    "yawOffsetRad": 0,
    "wheelNodeNames": [
      "wheel-back-right",
      "wheel-back-left",
      "wheel-front-left",
      "wheel-front-right"
    ],
    "stats": {
      "speed": 4,
      "accel": 4,
      "handling": 4,
      "tags": [
        "Sport",
        "Balanced"
      ]
    },
    "hasExternalColormap": true,
    "fallbackColor": "#ef4444"
  },
  {
    "id": "cars-sedan",
    "path": "models/cars/sedan.glb",
    "category": "street",
    "displayName": "Sedan",
    "targetLength": 4.5,
    "yawOffsetRad": 0,
    "wheelNodeNames": [
      "wheel-front-right",
      "wheel-back-left",
      "wheel-back-right",
      "wheel-front-left"
    ],
    "stats": {
      "speed": 3,
      "accel": 3,
      "handling": 3,
      "tags": [
        "Street",
        "Steady"
      ]
    },
    "hasExternalColormap": true,
    "fallbackColor": "#60a5fa"
  },
  {
    "id": "cars-suv-luxury",
    "path": "models/cars/suv-luxury.glb",
    "category": "street",
    "displayName": "SUV Luxury",
    "targetLength": 4.9,
    "yawOffsetRad": 0,
    "wheelNodeNames": [
      "wheel-back-right",
      "wheel-front-right",
      "wheel-front-left",
      "wheel-back-left"
    ],
    "stats": {
      "speed": 4,
      "accel": 3,
      "handling": 3,
      "tags": [
        "SUV",
        "Luxury"
      ]
    },
    "hasExternalColormap": true,
    "fallbackColor": "#475569"
  },
  {
    "id": "cars-suv",
    "path": "models/cars/suv.glb",
    "category": "street",
    "displayName": "SUV",
    "targetLength": 4.8,
    "yawOffsetRad": 0,
    "wheelNodeNames": [
      "wheel-back-left",
      "wheel-back-right",
      "wheel-front-left",
      "wheel-front-right"
    ],
    "stats": {
      "speed": 3,
      "accel": 3,
      "handling": 3,
      "tags": [
        "SUV",
        "Sturdy"
      ]
    },
    "hasExternalColormap": true,
    "fallbackColor": "#0f766e"
  },
  {
    "id": "cars-taxi",
    "path": "models/cars/taxi.glb",
    "category": "street",
    "displayName": "Taxi",
    "targetLength": 4.6,
    "yawOffsetRad": 0,
    "wheelNodeNames": [
      "wheel-front-right",
      "wheel-front-left",
      "wheel-back-left",
      "wheel-back-right"
    ],
    "stats": {
      "speed": 3,
      "accel": 3,
      "handling": 3,
      "tags": [
        "Street",
        "City"
      ]
    },
    "hasExternalColormap": true,
    "fallbackColor": "#facc15"
  },
  {
    "id": "cars-tractor-police",
    "path": "models/cars/tractor-police.glb",
    "category": "street",
    "displayName": "Tractor Police",
    "targetLength": 4,
    "yawOffsetRad": 0,
    "wheelNodeNames": [
      "wheel-front-right",
      "wheel-front-left",
      "wheel-back-right",
      "wheel-back-left"
    ],
    "stats": {
      "speed": 2,
      "accel": 3,
      "handling": 3,
      "tags": [
        "Tractor",
        "Patrol"
      ]
    },
    "hasExternalColormap": true,
    "fallbackColor": "#1d4ed8"
  },
  {
    "id": "cars-tractor-shovel",
    "path": "models/cars/tractor-shovel.glb",
    "category": "street",
    "displayName": "Tractor Shovel",
    "targetLength": 4.4,
    "yawOffsetRad": 0,
    "wheelNodeNames": [
      "wheel-back-left",
      "wheel-back-right",
      "wheel-front-left",
      "wheel-front-right"
    ],
    "stats": {
      "speed": 2,
      "accel": 2,
      "handling": 2,
      "tags": [
        "Loader",
        "Heavy"
      ]
    },
    "hasExternalColormap": true,
    "fallbackColor": "#d97706"
  },
  {
    "id": "cars-tractor",
    "path": "models/cars/tractor.glb",
    "category": "street",
    "displayName": "Tractor",
    "targetLength": 3.9,
    "yawOffsetRad": 0,
    "wheelNodeNames": [
      "wheel-front-right",
      "wheel-front-left",
      "wheel-back-right",
      "wheel-back-left"
    ],
    "stats": {
      "speed": 2,
      "accel": 3,
      "handling": 3,
      "tags": [
        "Tractor",
        "Torque"
      ]
    },
    "hasExternalColormap": true,
    "fallbackColor": "#15803d"
  },
  {
    "id": "cars-truck-flat",
    "path": "models/cars/truck-flat.glb",
    "category": "street",
    "displayName": "Truck Flat",
    "targetLength": 5.5,
    "yawOffsetRad": 0,
    "wheelNodeNames": [
      "wheel-front-left",
      "wheel-front-right",
      "wheel-back-right",
      "wheel-back-left"
    ],
    "stats": {
      "speed": 3,
      "accel": 2,
      "handling": 2,
      "tags": [
        "Truck",
        "Utility"
      ]
    },
    "hasExternalColormap": true,
    "fallbackColor": "#78716c"
  },
  {
    "id": "cars-truck",
    "path": "models/cars/truck.glb",
    "category": "street",
    "displayName": "Truck",
    "targetLength": 5.6,
    "yawOffsetRad": 0,
    "wheelNodeNames": [
      "wheel-front-right",
      "wheel-front-left",
      "wheel-back-right",
      "wheel-back-left"
    ],
    "stats": {
      "speed": 3,
      "accel": 2,
      "handling": 2,
      "tags": [
        "Truck",
        "Heavy"
      ]
    },
    "hasExternalColormap": true,
    "fallbackColor": "#b45309"
  },
  {
    "id": "cars-van",
    "path": "models/cars/van.glb",
    "category": "street",
    "displayName": "Van",
    "targetLength": 5.1,
    "yawOffsetRad": 0,
    "wheelNodeNames": [
      "wheel-front-right",
      "wheel-front-left",
      "wheel-back-right",
      "wheel-back-left"
    ],
    "stats": {
      "speed": 3,
      "accel": 2,
      "handling": 2,
      "tags": [
        "Van",
        "Heavy"
      ]
    },
    "hasExternalColormap": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-banner-tower-green",
    "path": "models/roads/bannerTowerGreen.glb",
    "category": "landmark",
    "displayName": "Banner Tower Green",
    "targetHeight": 11,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-banner-tower-red",
    "path": "models/roads/bannerTowerRed.glb",
    "category": "landmark",
    "displayName": "Banner Tower Red",
    "targetHeight": 11,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-barrier-red",
    "path": "models/roads/barrierRed.glb",
    "category": "prop",
    "displayName": "Barrier Red",
    "targetHeight": 1,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-barrier-wall",
    "path": "models/roads/barrierWall.glb",
    "category": "prop",
    "displayName": "Barrier Wall",
    "targetLength": 6,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-barrier-white",
    "path": "models/roads/barrierWhite.glb",
    "category": "prop",
    "displayName": "Barrier White",
    "targetHeight": 1,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-billboard",
    "path": "models/roads/billboard.glb",
    "category": "prop",
    "displayName": "Billboard",
    "targetHeight": 8,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-billboard-double-exclusive",
    "path": "models/roads/billboardDouble_exclusive.glb",
    "category": "prop",
    "displayName": "Billboard Double",
    "targetHeight": 8,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-billboard-low",
    "path": "models/roads/billboardLow.glb",
    "category": "prop",
    "displayName": "Billboard Low",
    "targetHeight": 8,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-billboard-lower",
    "path": "models/roads/billboardLower.glb",
    "category": "prop",
    "displayName": "Billboard Lower",
    "targetHeight": 2.2,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-camera-exclusive",
    "path": "models/roads/camera_exclusive.glb",
    "category": "prop",
    "displayName": "Camera",
    "targetHeight": 2.8,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-fence-curved",
    "path": "models/roads/fenceCurved.glb",
    "category": "prop",
    "displayName": "Fence Curved",
    "targetHeight": 3.2,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-fence-straight",
    "path": "models/roads/fenceStraight.glb",
    "category": "prop",
    "displayName": "Fence Straight",
    "targetHeight": 3.2,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-flag-checkers",
    "path": "models/roads/flagCheckers.glb",
    "category": "prop",
    "displayName": "Flag Checkers",
    "targetHeight": 6.5,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-flag-checkers-small",
    "path": "models/roads/flagCheckersSmall.glb",
    "category": "prop",
    "displayName": "Flag Checkers Small",
    "targetHeight": 4,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-flag-green",
    "path": "models/roads/flagGreen.glb",
    "category": "prop",
    "displayName": "Flag Green",
    "targetHeight": 6.5,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-flag-red",
    "path": "models/roads/flagRed.glb",
    "category": "prop",
    "displayName": "Flag Red",
    "targetHeight": 6.5,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-flag-tankco",
    "path": "models/roads/flagTankco.glb",
    "category": "prop",
    "displayName": "Flag Tankco",
    "targetHeight": 6.5,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-grand-stand",
    "path": "models/roads/grandStand.glb",
    "category": "landmark",
    "displayName": "Grand Stand",
    "targetLength": 14,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-grand-stand-awning",
    "path": "models/roads/grandStandAwning.glb",
    "category": "landmark",
    "displayName": "Grand Stand Awning",
    "targetLength": 14,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-grand-stand-covered",
    "path": "models/roads/grandStandCovered.glb",
    "category": "landmark",
    "displayName": "Grand Stand Covered",
    "targetLength": 14,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-grand-stand-covered-round",
    "path": "models/roads/grandStandCoveredRound.glb",
    "category": "landmark",
    "displayName": "Grand Stand Covered Round",
    "targetLength": 14,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-grand-stand-round",
    "path": "models/roads/grandStandRound.glb",
    "category": "landmark",
    "displayName": "Grand Stand Round",
    "targetLength": 14,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-grass",
    "path": "models/roads/grass.glb",
    "category": "road",
    "displayName": "Grass",
    "targetLength": 12,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-light-colored",
    "path": "models/roads/lightColored.glb",
    "category": "prop",
    "displayName": "Light Colored",
    "targetHeight": 4.5,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-light-post-large",
    "path": "models/roads/lightPostLarge.glb",
    "category": "prop",
    "displayName": "Light Post Large",
    "targetHeight": 9,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-light-post-modern",
    "path": "models/roads/lightPostModern.glb",
    "category": "prop",
    "displayName": "Light Post Modern",
    "targetHeight": 9,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-light-post-exclusive",
    "path": "models/roads/lightPost_exclusive.glb",
    "category": "prop",
    "displayName": "Light Post",
    "targetHeight": 9,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-light-red",
    "path": "models/roads/lightRed.glb",
    "category": "prop",
    "displayName": "Light Red",
    "targetHeight": 4.5,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-light-red-double",
    "path": "models/roads/lightRedDouble.glb",
    "category": "prop",
    "displayName": "Light Red Double",
    "targetHeight": 4.5,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-overhead",
    "path": "models/roads/overhead.glb",
    "category": "landmark",
    "displayName": "Overhead",
    "targetHeight": 8,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-overhead-lights",
    "path": "models/roads/overheadLights.glb",
    "category": "landmark",
    "displayName": "Overhead Lights",
    "targetHeight": 8,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-overhead-round",
    "path": "models/roads/overheadRound.glb",
    "category": "landmark",
    "displayName": "Overhead Round",
    "targetHeight": 8,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-overhead-round-colored",
    "path": "models/roads/overheadRoundColored.glb",
    "category": "landmark",
    "displayName": "Overhead Round Colored",
    "targetHeight": 8,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-pits-garage",
    "path": "models/roads/pitsGarage.glb",
    "category": "landmark",
    "displayName": "Pits Garage",
    "targetLength": 12,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-pits-garage-closed",
    "path": "models/roads/pitsGarageClosed.glb",
    "category": "landmark",
    "displayName": "Pits Garage Closed",
    "targetLength": 12,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-pits-garage-corner",
    "path": "models/roads/pitsGarageCorner.glb",
    "category": "landmark",
    "displayName": "Pits Garage Corner",
    "targetLength": 12,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-pits-office",
    "path": "models/roads/pitsOffice.glb",
    "category": "landmark",
    "displayName": "Pits Office",
    "targetLength": 12,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-pits-office-corner",
    "path": "models/roads/pitsOfficeCorner.glb",
    "category": "landmark",
    "displayName": "Pits Office Corner",
    "targetLength": 12,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-pits-office-roof",
    "path": "models/roads/pitsOfficeRoof.glb",
    "category": "landmark",
    "displayName": "Pits Office Roof",
    "targetLength": 12,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-pylon",
    "path": "models/roads/pylon.glb",
    "category": "prop",
    "displayName": "Pylon",
    "targetHeight": 0.9,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-race-car-green",
    "path": "models/roads/raceCarGreen.glb",
    "category": "race",
    "displayName": "Race Car Green",
    "targetLength": 4.6,
    "yawOffsetRad": 0,
    "wheelNodeNames": [
      "wheelBackLeft",
      "wheelBackRight",
      "wheelFrontLeft",
      "wheelFrontRight"
    ],
    "stats": {
      "speed": 5,
      "accel": 4,
      "handling": 5,
      "tags": [
        "Open Wheel",
        "Grip"
      ]
    },
    "unlitSource": true,
    "fallbackColor": "#16a34a"
  },
  {
    "id": "roads-race-car-orange",
    "path": "models/roads/raceCarOrange.glb",
    "category": "race",
    "displayName": "Race Car Orange",
    "targetLength": 4.6,
    "yawOffsetRad": 0,
    "wheelNodeNames": [
      "wheelBackLeft",
      "wheelBackRight",
      "wheelFrontLeft",
      "wheelFrontRight"
    ],
    "stats": {
      "speed": 5,
      "accel": 5,
      "handling": 4,
      "tags": [
        "Open Wheel",
        "Punchy"
      ]
    },
    "unlitSource": true,
    "fallbackColor": "#f97316"
  },
  {
    "id": "roads-race-car-red",
    "path": "models/roads/raceCarRed.glb",
    "category": "race",
    "displayName": "Race Car Red",
    "targetLength": 4.6,
    "yawOffsetRad": 0,
    "wheelNodeNames": [
      "wheelBackLeft",
      "wheelBackRight",
      "wheelFrontLeft",
      "wheelFrontRight"
    ],
    "stats": {
      "speed": 5,
      "accel": 4,
      "handling": 5,
      "tags": [
        "Open Wheel",
        "Balanced"
      ]
    },
    "unlitSource": true,
    "fallbackColor": "#dc2626"
  },
  {
    "id": "roads-race-car-white",
    "path": "models/roads/raceCarWhite.glb",
    "category": "race",
    "displayName": "Race Car White",
    "targetLength": 4.6,
    "yawOffsetRad": 0,
    "wheelNodeNames": [
      "wheelBackLeft",
      "wheelBackRight",
      "wheelFrontLeft",
      "wheelFrontRight"
    ],
    "stats": {
      "speed": 5,
      "accel": 4,
      "handling": 5,
      "tags": [
        "Open Wheel",
        "Clean"
      ]
    },
    "unlitSource": true,
    "fallbackColor": "#f1f5f9"
  },
  {
    "id": "roads-radar-equipment",
    "path": "models/roads/radarEquipment.glb",
    "category": "prop",
    "displayName": "Radar Equipment",
    "targetHeight": 3.8,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-rail",
    "path": "models/roads/rail.glb",
    "category": "prop",
    "displayName": "Rail",
    "targetHeight": 1.1,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-rail-double",
    "path": "models/roads/railDouble.glb",
    "category": "prop",
    "displayName": "Rail Double",
    "targetHeight": 1.1,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-ramp",
    "path": "models/roads/ramp.glb",
    "category": "road",
    "displayName": "Ramp",
    "targetLength": 8.76,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-road-bump",
    "path": "models/roads/roadBump.glb",
    "category": "road",
    "displayName": "Road Bump",
    "targetLength": 24,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-road-corner-bridge-large",
    "path": "models/roads/roadCornerBridgeLarge.glb",
    "category": "road",
    "displayName": "Road Corner Bridge Large",
    "targetLength": 24,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-road-corner-bridge-larger",
    "path": "models/roads/roadCornerBridgeLarger.glb",
    "category": "road",
    "displayName": "Road Corner Bridge Larger",
    "targetLength": 36,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-road-corner-bridge-small",
    "path": "models/roads/roadCornerBridgeSmall.glb",
    "category": "road",
    "displayName": "Road Corner Bridge Small",
    "targetLength": 12,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-road-corner-large",
    "path": "models/roads/roadCornerLarge.glb",
    "category": "road",
    "displayName": "Road Corner Large",
    "targetLength": 24,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-road-corner-large-border",
    "path": "models/roads/roadCornerLargeBorder.glb",
    "category": "road",
    "displayName": "Road Corner Large Border",
    "targetLength": 26.52,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-road-corner-large-border-inner",
    "path": "models/roads/roadCornerLargeBorderInner.glb",
    "category": "road",
    "displayName": "Road Corner Large Border Inner",
    "targetLength": 12,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-road-corner-large-sand",
    "path": "models/roads/roadCornerLargeSand.glb",
    "category": "road",
    "displayName": "Road Corner Large Sand",
    "targetLength": 30.36,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-road-corner-large-sand-inner",
    "path": "models/roads/roadCornerLargeSandInner.glb",
    "category": "road",
    "displayName": "Road Corner Large Sand Inner",
    "targetLength": 12,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-road-corner-large-wall",
    "path": "models/roads/roadCornerLargeWall.glb",
    "category": "road",
    "displayName": "Road Corner Large Wall",
    "targetLength": 30.96,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-road-corner-large-wall-inner",
    "path": "models/roads/roadCornerLargeWallInner.glb",
    "category": "road",
    "displayName": "Road Corner Large Wall Inner",
    "targetLength": 5.64,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-road-corner-larger",
    "path": "models/roads/roadCornerLarger.glb",
    "category": "road",
    "displayName": "Road Corner Larger",
    "targetLength": 36,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-road-corner-larger-border",
    "path": "models/roads/roadCornerLargerBorder.glb",
    "category": "road",
    "displayName": "Road Corner Larger Border",
    "targetLength": 38.52,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-road-corner-larger-border-inner",
    "path": "models/roads/roadCornerLargerBorderInner.glb",
    "category": "road",
    "displayName": "Road Corner Larger Border Inner",
    "targetLength": 24,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-road-corner-larger-sand",
    "path": "models/roads/roadCornerLargerSand.glb",
    "category": "road",
    "displayName": "Road Corner Larger Sand",
    "targetLength": 42.36,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-road-corner-larger-sand-inner",
    "path": "models/roads/roadCornerLargerSandInner.glb",
    "category": "road",
    "displayName": "Road Corner Larger Sand Inner",
    "targetLength": 24,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-road-corner-larger-wall",
    "path": "models/roads/roadCornerLargerWall.glb",
    "category": "road",
    "displayName": "Road Corner Larger Wall",
    "targetLength": 42.96,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-road-corner-larger-wall-inner",
    "path": "models/roads/roadCornerLargerWallInner.glb",
    "category": "road",
    "displayName": "Road Corner Larger Wall Inner",
    "targetLength": 17.64,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-road-corner-small",
    "path": "models/roads/roadCornerSmall.glb",
    "category": "road",
    "displayName": "Road Corner Small",
    "targetLength": 12,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-road-corner-small-border",
    "path": "models/roads/roadCornerSmallBorder.glb",
    "category": "road",
    "displayName": "Road Corner Small Border",
    "targetLength": 14.52,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-road-corner-small-sand",
    "path": "models/roads/roadCornerSmallSand.glb",
    "category": "road",
    "displayName": "Road Corner Small Sand",
    "targetLength": 18.36,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-road-corner-small-square",
    "path": "models/roads/roadCornerSmallSquare.glb",
    "category": "road",
    "displayName": "Road Corner Small Square",
    "targetLength": 12,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-road-corner-small-wall",
    "path": "models/roads/roadCornerSmallWall.glb",
    "category": "road",
    "displayName": "Road Corner Small Wall",
    "targetLength": 18.96,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-road-crossing",
    "path": "models/roads/roadCrossing.glb",
    "category": "road",
    "displayName": "Road Crossing",
    "targetLength": 24,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-road-curved",
    "path": "models/roads/roadCurved.glb",
    "category": "road",
    "displayName": "Road Curved",
    "targetLength": 24,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-road-curved-split",
    "path": "models/roads/roadCurvedSplit.glb",
    "category": "road",
    "displayName": "Road Curved Split",
    "targetLength": 24,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-road-end",
    "path": "models/roads/roadEnd.glb",
    "category": "road",
    "displayName": "Road End",
    "targetLength": 18,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-road-pit-entry",
    "path": "models/roads/roadPitEntry.glb",
    "category": "road",
    "displayName": "Road Pit Entry",
    "targetLength": 24,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-road-pit-garage",
    "path": "models/roads/roadPitGarage.glb",
    "category": "road",
    "displayName": "Road Pit Garage",
    "targetLength": 12,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-road-pit-straight",
    "path": "models/roads/roadPitStraight.glb",
    "category": "road",
    "displayName": "Road Pit Straight",
    "targetLength": 12,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-road-pit-straight-long",
    "path": "models/roads/roadPitStraightLong.glb",
    "category": "road",
    "displayName": "Road Pit Straight Long",
    "targetLength": 24,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-road-ramp",
    "path": "models/roads/roadRamp.glb",
    "category": "road",
    "displayName": "Road Ramp",
    "targetLength": 12,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-road-ramp-long",
    "path": "models/roads/roadRampLong.glb",
    "category": "road",
    "displayName": "Road Ramp Long",
    "targetLength": 24,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-road-ramp-long-curved",
    "path": "models/roads/roadRampLongCurved.glb",
    "category": "road",
    "displayName": "Road Ramp Long Curved",
    "targetLength": 24,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-road-ramp-long-curved-wall",
    "path": "models/roads/roadRampLongCurvedWall.glb",
    "category": "road",
    "displayName": "Road Ramp Long Curved Wall",
    "targetLength": 24,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-road-ramp-long-wall",
    "path": "models/roads/roadRampLongWall.glb",
    "category": "road",
    "displayName": "Road Ramp Long Wall",
    "targetLength": 24,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-road-ramp-wall",
    "path": "models/roads/roadRampWall.glb",
    "category": "road",
    "displayName": "Road Ramp Wall",
    "targetLength": 12,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-road-side",
    "path": "models/roads/roadSide.glb",
    "category": "road",
    "displayName": "Road Side",
    "targetLength": 24,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-road-split",
    "path": "models/roads/roadSplit.glb",
    "category": "road",
    "displayName": "Road Split",
    "targetLength": 24,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-road-split-large",
    "path": "models/roads/roadSplitLarge.glb",
    "category": "road",
    "displayName": "Road Split Large",
    "targetLength": 24,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-road-split-larger",
    "path": "models/roads/roadSplitLarger.glb",
    "category": "road",
    "displayName": "Road Split Larger",
    "targetLength": 36,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-road-split-round",
    "path": "models/roads/roadSplitRound.glb",
    "category": "road",
    "displayName": "Road Split Round",
    "targetLength": 24,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-road-split-round-large",
    "path": "models/roads/roadSplitRoundLarge.glb",
    "category": "road",
    "displayName": "Road Split Round Large",
    "targetLength": 36,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-road-split-small",
    "path": "models/roads/roadSplitSmall.glb",
    "category": "road",
    "displayName": "Road Split Small",
    "targetLength": 12,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-road-start",
    "path": "models/roads/roadStart.glb",
    "category": "road",
    "displayName": "Road Start",
    "targetLength": 24,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-road-start-positions",
    "path": "models/roads/roadStartPositions.glb",
    "category": "road",
    "displayName": "Road Start Positions",
    "targetLength": 24,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-road-straight",
    "path": "models/roads/roadStraight.glb",
    "category": "road",
    "displayName": "Road Straight",
    "targetLength": 12,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-road-straight-arrow",
    "path": "models/roads/roadStraightArrow.glb",
    "category": "road",
    "displayName": "Road Straight Arrow",
    "targetLength": 12,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-road-straight-bridge",
    "path": "models/roads/roadStraightBridge.glb",
    "category": "road",
    "displayName": "Road Straight Bridge",
    "targetLength": 12,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-road-straight-bridge-mid",
    "path": "models/roads/roadStraightBridgeMid.glb",
    "category": "road",
    "displayName": "Road Straight Bridge Mid",
    "targetLength": 12,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "groundToZero": false,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-road-straight-bridge-start",
    "path": "models/roads/roadStraightBridgeStart.glb",
    "category": "road",
    "displayName": "Road Straight Bridge Start",
    "targetLength": 12,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-road-straight-long",
    "path": "models/roads/roadStraightLong.glb",
    "category": "road",
    "displayName": "Road Straight Long",
    "targetLength": 24,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-road-straight-long-bump",
    "path": "models/roads/roadStraightLongBump.glb",
    "category": "road",
    "displayName": "Road Straight Long Bump",
    "targetLength": 24,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-road-straight-long-bump-round",
    "path": "models/roads/roadStraightLongBumpRound.glb",
    "category": "road",
    "displayName": "Road Straight Long Bump Round",
    "targetLength": 24,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-road-straight-long-mid",
    "path": "models/roads/roadStraightLongMid.glb",
    "category": "road",
    "displayName": "Road Straight Long Mid",
    "targetLength": 24,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-road-straight-skew",
    "path": "models/roads/roadStraightSkew.glb",
    "category": "road",
    "displayName": "Road Straight Skew",
    "targetLength": 24,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-tent",
    "path": "models/roads/tent.glb",
    "category": "landmark",
    "displayName": "Tent",
    "targetLength": 10,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-tent-closed",
    "path": "models/roads/tentClosed.glb",
    "category": "landmark",
    "displayName": "Tent Closed",
    "targetLength": 10,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-tent-closed-long",
    "path": "models/roads/tentClosedLong.glb",
    "category": "landmark",
    "displayName": "Tent Closed Long",
    "targetLength": 10,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-tent-long",
    "path": "models/roads/tentLong.glb",
    "category": "landmark",
    "displayName": "Tent Long",
    "targetLength": 10,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-tent-roof",
    "path": "models/roads/tentRoof.glb",
    "category": "landmark",
    "displayName": "Tent Roof",
    "targetLength": 10,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-tent-roof-double",
    "path": "models/roads/tentRoofDouble.glb",
    "category": "landmark",
    "displayName": "Tent Roof Double",
    "targetLength": 10,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-tree-large",
    "path": "models/roads/treeLarge.glb",
    "category": "prop",
    "displayName": "Tree Large",
    "targetHeight": 11,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  },
  {
    "id": "roads-tree-small",
    "path": "models/roads/treeSmall.glb",
    "category": "prop",
    "displayName": "Tree Small",
    "targetHeight": 7.5,
    "yawOffsetRad": 0,
    "wheelNodeNames": [],
    "unlitSource": true,
    "fallbackColor": "#cbd5e1"
  }
];

export const MODEL_MANIFEST: readonly ModelAssetEntry[] = RAW_ASSETS.map((entry) => ({
  ...entry,
  url: resolveAssetUrl(entry.path),
}));

export const MODEL_BY_ID: ReadonlyMap<string, ModelAssetEntry> = new Map(
  MODEL_MANIFEST.map((entry) => [entry.id, entry]),
);

export function getAssetsByCategory(category: AssetCategory): ModelAssetEntry[] {
  return MODEL_MANIFEST.filter((entry) => entry.category === category);
}

export function getVehicleAssets(): ModelAssetEntry[] {
  return MODEL_MANIFEST.filter(
    (entry) => entry.category === 'race' || entry.category === 'kart' || entry.category === 'street',
  );
}
