import type { CameraMode } from './types';

export type Quality = 'low' | 'medium' | 'high';

export interface Settings {
  quality: Quality;          // drives shadow size, draw distance, tree density, post effects
  renderScale: number;       // multiplier on devicePixelRatio (capped), 0.5..1
  fov: number;               // vertical FOV in cockpit, degrees
  shadows: boolean;
  bloom: boolean;
  units: 'kmh' | 'mph';
  volume: number;            // 0..1
  transmission: 'auto' | 'manual';
  abs: boolean;
  tc: boolean;
  steeringAssist: boolean;   // keyboard steering filter + countersteer help
  racingLine: boolean;       // ideal line painted on the road, coloured by how much the car must slow
  camera: CameraMode;
  timeOfDay: number;         // hours, 6..20
}

export const DEFAULT_SETTINGS: Settings = {
  quality: 'high',
  renderScale: 1,
  fov: 58,
  shadows: true,
  bloom: true,
  units: 'kmh',
  volume: 0.8,
  transmission: 'auto',
  abs: true,
  tc: true,
  steeringAssist: true,
  racingLine: true,
  camera: 'cockpit',
  timeOfDay: 17.5,
};

const KEY = 'redline.settings.v1';

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch { /* ignore */ }
  return { ...DEFAULT_SETTINGS };
}

export function saveSettings(s: Settings) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* ignore */ }
}

export type AAMode = 'taa' | 'msaa' | 'fxaa';

const AA_MODES: readonly AAMode[] = ['taa', 'msaa', 'fxaa'];

/**
 * How the frame is anti-aliased. Temporal AA on every tier: the scene renders single-sampled and the resolve
 * pass also calms specular and thin-geometry shimmer, which MSAA leaves alone. Frame cost is about the same
 * as 4x MSAA (work/bench-aa.js). `?aa=msaa` or `?aa=fxaa` in the URL selects an older path for comparison.
 */
export function aaMode(): AAMode {
  const asked = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('aa');
  return AA_MODES.find((m) => m === asked) ?? 'taa';
}

/** Per-quality budgets that world/gfx modules read. */
export function budget(q: Quality) {
  return {
    low:    { shadowMap: 1024, shadowRange: 50,  treeDistance: 900,  grassDistance: 0,   terrainLodNear: 500,  maxPixelRatio: 0.85, bloom: false },
    medium: { shadowMap: 2048, shadowRange: 70,  treeDistance: 1400, grassDistance: 70,  terrainLodNear: 800,  maxPixelRatio: 1.0,  bloom: true },
    high:   { shadowMap: 2048, shadowRange: 90,  treeDistance: 2000, grassDistance: 120, terrainLodNear: 1100, maxPixelRatio: 1.25, bloom: true },
  }[q];
}
