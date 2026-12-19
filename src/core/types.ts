import type * as THREE from 'three';
import type { TrackData } from '../world/TrackData';
import type { Settings } from './settings';

/** Driver controls after keyboard smoothing. All 0..1 except steer (-1 left .. +1 right). */
export interface DriverInput {
  throttle: number;
  brake: number;
  steer: number;
  shiftUp: boolean;    // edge-triggered: true for exactly one update after the key press
  shiftDown: boolean;
  lookBack: boolean;
  lookLeft: boolean;
  lookRight: boolean;
}

export type CameraMode = 'cockpit' | 'bonnet' | 'chase';

/** What the car reports every frame (UI, audio, timing read this). */
export interface CarTelemetry {
  speed: number;          // m/s, forward
  rpm: number;
  maxRpm: number;         // rev limiter
  shiftRpm: number;       // ideal upshift point (shift lights full)
  gear: number;           // -1 reverse, 0 neutral, 1..n
  gearCount: number;
  throttle: number;
  brake: number;
  steer: number;          // -1..1 as applied
  absActive: boolean;
  tcActive: boolean;
  gLat: number;           // lateral g (+ right)
  gLong: number;          // longitudinal g (+ accelerating)
  wheelSlip: number[];    // 0..1+ per wheel (FL, FR, RL, RR), 1 = at peak grip
  wheelSurface: string[]; // 'asphalt' | 'kerb' | 'concrete' | 'verge' per wheel
  s: number;              // track distance of the car (wrapped)
  t: number;              // lateral offset (+ right)
  position: THREE.Vector3;
  heading: number;        // radians, atan2 of forward vector in x/z (0 = east, + toward south)
  onTrack: boolean;       // false when off the asphalt/kerbs
  pitLimiter: boolean;    // in the pit lane, speed held by the limiter
  impact: number;         // barrier impact speed this frame (m/s), 0 if none
}

/** Shared handles every world builder receives. */
export interface WorldContext {
  scene: THREE.Scene;
  renderer: THREE.WebGLRenderer;
  camera: THREE.PerspectiveCamera;
  track: TrackData;
  dataBase: string;               // e.g. './data/nordschleife/'
  settings: Settings;
  progress: (label: string, frac: number) => void;
  /** set by the environment once the terrain is loaded; world/track uses it to meet the terrain */
  terrainHeight?: (x: number, z: number) => number;
}

/** Anything in the world that wants a per-frame tick (LOD, culling, wind, shadows following the camera). */
export interface Updatable {
  update(dt: number, camera: THREE.PerspectiveCamera, focus: THREE.Vector3): void;
}
