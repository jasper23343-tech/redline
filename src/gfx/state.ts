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
