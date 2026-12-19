import * as THREE from 'three';

/** Values the lighting publishes for the post chain (written by SunLighting.setTime). */
export const gfxState = {
  /** scene exposure for the tone mapper: partial auto exposure across the day */
  exposure: 1,
  /** world unit vector toward the sun */
  sunDir: new THREE.Vector3(0, 1, 0),
  /** normalized sun color (linear) */
  sunColor: new THREE.Color(1, 1, 1),
};

/**
 * Night lighting, written by the environment whenever the hour, weather or settings change: how far the track lamps
 * and the car's lights are on, and `rig`, whether the night's real lights (headlights, cabin glow, lamp followers)
 * are in the scene at all. A light entering or leaving changes every material's program, so `rig` flips rarely and
 * the other state is compiled ahead (env prewarm).
 */
export const lightState = { lamps: 0, head: 0, beam: 0, rig: false };
/** names of the lights `rig` switches */
export const RIG_LIGHTS = new Set(['headlight', 'cabin-glow', 'lamp-follow']);

export const LAMP_SLOTS = 16;
/** the nearest track lamps for the track surface shaders: view-space position (w = 1 when used), colour x intensity, view-space down */
export const lampUniforms = {
  uLampPos: { value: Array.from({ length: LAMP_SLOTS }, () => new THREE.Vector4()) },
  uLampCol: { value: new THREE.Color(0, 0, 0) },
  uLampDown: { value: new THREE.Vector3(0, -1, 0) },
};

/** Weather values shared by surface shaders (written from the weather setting). */
export const weatherUniforms = {
  /** road wetness 0..1: darker, glossier asphalt and kerbs */
  uWet: { value: 0 },
  /** standing water (0..1) from the weather, 0 when reflections are off */
  uPuddle: { value: 0 },
  /** planar capture of the scenery mirrored in the road plane under the car, and its world -> clip matrix */
  uMirror: { value: null as THREE.Texture | null },
  uMirrorMat: { value: new THREE.Matrix4() },
  uMirrorOn: { value: 0 },
  /** debug view: 0 off, 1 puddle mask, 2 mirror capture alone */
  uPuddleDebug: { value: 0 },
  /** the player's car on the road: x, z, forward x, forward z (contact shade + tail-light streaks, it is not in the capture) */
  uCarPos: { value: new THREE.Vector4(0, 0, 0, 1) },
  /** tail-light glow 0..1 (lights on) */
  uCarLight: { value: 0 },
};
