import * as THREE from 'three';

export type Weather = 'clear' | 'cloudy' | 'overcast' | 'rain' | 'storm' | 'fog';

export interface WeatherLook {
  label: string;
  /** cloud cover of the procedural cloud layer (0..1) */
  cloud: number;
  /** factor on the direct sun */
  sun: number;
  /** how far the sky turns into a flat grey deck (0..1) */
  overcast: number;
  /** brightness of that deck relative to the clear sky it replaces */
  deck: number;
  /** factor on the fog density */
  fog: number;
  /** road wetness (0..1): darker, glossier asphalt and less grip */
  wet: number;
  /** rain streaks (0..1 of the full count) */
  rain: number;
  /** standing water on the asphalt (0..1): puddles that mirror the scenery */
  puddle: number;
  /** lightning strikes (0..1 of the storm rate) */
  lightning: number;
  /** factor on the wind that slants the rain */
  wind: number;
  /** factor on the adapted exposure: a storm stays darker than the eye's adaptation would make it */
  gloom: number;
}

/** One row per weather: what the sky, light, road and car do. */
export const WEATHER: Record<Weather, WeatherLook> = {
  clear: { label: 'Clear', cloud: 0.34, sun: 1, overcast: 0, deck: 1, fog: 1, wet: 0, rain: 0, puddle: 0, lightning: 0, wind: 1, gloom: 1 },
  cloudy: { label: 'Cloudy', cloud: 0.62, sun: 0.82, overcast: 0.12, deck: 1, fog: 1.15, wet: 0, rain: 0, puddle: 0, lightning: 0, wind: 1, gloom: 1 },
  overcast: { label: 'Overcast', cloud: 0.95, sun: 0.12, overcast: 0.82, deck: 0.85, fog: 1.7, wet: 0, rain: 0, puddle: 0, lightning: 0, wind: 1, gloom: 1 },
  rain: { label: 'Rain', cloud: 0.79, sun: 0.54, overcast: 0.51, deck: 0.61, fog: 2.15, wet: 0.9, rain: 0.62, puddle: 0.75, lightning: 0, wind: 1, gloom: 1 },
  storm: { label: 'Thunderstorm', cloud: 1, sun: 0, overcast: 1, deck: 0.36, fog: 4.2, wet: 1, rain: 1, puddle: 1, lightning: 1, wind: 2.4, gloom: 0.6 },
  fog: { label: 'Fog', cloud: 0.9, sun: 0.22, overcast: 0.7, deck: 0.9, fog: 9, wet: 0.35, rain: 0, puddle: 0, lightning: 0, wind: 1, gloom: 1 },
};

export const WEATHER_IDS = Object.keys(WEATHER) as Weather[];

const COUNT = 11000;
const BOX = 36;      // m: side of the rain volume round the camera
const HEIGHT = 22;   // m
const FALL = 9.5;    // m/s


const VERT = /* glsl */ `
attribute vec3 aSeed;
uniform mat4 uClub;
uniform vec3 uCam;
uniform vec3 uWind, uMotion;
uniform float uTime;
uniform float uCount;
varying float vA;
varying vec3 vLocal;
void main() {
	// each drop falls through a box that follows the camera, wrapping round it, so the box never empties
	float id = aSeed.z;
	vec3 p = vec3( aSeed.x * ${BOX.toFixed(1)}, 0.0, aSeed.y * ${BOX.toFixed(1)} );
	float fall = uTime * ${FALL.toFixed(2)} * ( 0.85 + 0.3 * fract( id * 7.13 ) ) + fract( id * 3.71 ) * ${HEIGHT.toFixed(1)};
	p.y = ${HEIGHT.toFixed(1)} * 0.6 - mod( fall, ${HEIGHT.toFixed(1)} );
	p.xz += uWind.xz * ( ${HEIGHT.toFixed(1)} * 0.6 - p.y ) * 0.08;
	p.xz = mod( p.xz - uCam.xz + ${(BOX / 2).toFixed(1)}, ${BOX.toFixed(1)} ) - ${(BOX / 2).toFixed(1)} + uCam.xz;
	p.y += uCam.y;
	// the top vertex trails along the fall direction: a streak, not a dot
	float top = position.y;
	// Relative drop velocity over a short, varying shutter interval.
	float shutter = mix(0.014, 0.044, fract(id * 127.29));
	p += top * (vec3(-uWind.x, 9.5, -uWind.z) + uMotion) * shutter;
	vA = step( id, uCount ) * ( 1.0 - top * 0.7 );
	vLocal = (uClub * vec4(p, 1.0)).xyz;
    vec4 mv = modelViewMatrix * vec4( p, 1.0 );
	// fade the closest drops (they would be huge) and the far edge of the box
	float d = length( mv.xyz );
	vA *= smoothstep( 0.6, 2.2, d ) * ( 1.0 - smoothstep( ${(BOX * 0.32).toFixed(1)}, ${(BOX * 0.5).toFixed(1)}, d ) );
	gl_Position = projectionMatrix * mv;
}`;

const FRAG = /* glsl */ `
uniform vec3 uColor;
varying float vA;
varying vec3 vLocal;
void main() {
	if ( vA < 0.01 ) discard;
    // Clip each fragment so wind-blown streaks stop exactly at the roof and windows.
    if (vLocal.z > -6.08 && vLocal.z < 7.15 && vLocal.x < 11.12 &&
        ((vLocal.x > -8.12 && vLocal.y < 4.7) || (vLocal.x > -23.15 && vLocal.y < .12))) discard;
	gl_FragColor = vec4( uColor, vA * 0.69 );
}`;

/** Falling rain round the camera: line streaks wrapped in a box that moves with it. One draw call. */
export class RainFx {
  readonly mesh: THREE.LineSegments;
  private readonly delta = new THREE.Vector3();
  private readonly uniforms = {
    uClub: { value: new THREE.Matrix4().makeTranslation(0,1e6,0) },
    uMotion: { value: new THREE.Vector3() },
    uCam: { value: new THREE.Vector3() },
    uWind: { value: new THREE.Vector3(1.2, 0, 0.6) },
    uTime: { value: 0 },
    uCount: { value: 0 },
    uColor: { value: new THREE.Color(0.75, 0.8, 0.86) },
  };

  constructor() {
    const pos = new Float32Array(COUNT * 2 * 3), seed = new Float32Array(COUNT * 2 * 3);
    for (let i = 0; i < COUNT; i++) {
      const sx = Math.random(), sz = Math.random(), id = i / COUNT;
      for (let v = 0; v < 2; v++) {
        const k = (i * 2 + v) * 3;
        pos[k + 1] = v; // 0 = head, 1 = tail
        seed[k] = sx; seed[k + 1] = sz; seed[k + 2] = id;
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 3));
    const mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms, vertexShader: VERT, fragmentShader: FRAG,
      transparent: true, depthWrite: false, fog: false,
    });
    this.mesh = new THREE.LineSegments(geo, mat);
    this.mesh.name = 'rain';
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 20000;
    this.mesh.visible = false;
  }

  shelter(world:THREE.Matrix4){
    this.uniforms.uClub.value.copy(world).invert();
  }
  /** amount 0..1 of the full rain; color follows the ambient light so drops are not lit in a dark scene */
  set(amount: number, light: THREE.Color, wind = 1) {
    this.uniforms.uCount.value = amount;
    this.uniforms.uWind.value.set(1.2 * wind, 0, 0.6 * wind);
    this.mesh.visible = amount > 0;
    const l = Math.min(1, 0.2126 * light.r + 0.7152 * light.g + 0.0722 * light.b);
    this.uniforms.uColor.value.setRGB(0.55 + 0.4 * l, 0.6 + 0.4 * l, 0.66 + 0.4 * l).multiplyScalar(0.35 + 0.65 * l);
  }

  update(dt: number, camera: THREE.Camera) {
    if (!this.mesh.visible) return;
    this.uniforms.uTime.value += dt;
    const u = this.uniforms;
    camera.getWorldPosition(this.delta).sub(u.uCam.value);
    if (dt > 0 && this.delta.lengthSq() < 10000 * dt * dt) {
      u.uMotion.value.lerp(this.delta.multiplyScalar(1 / dt), 1 - Math.exp(-12 * dt));
    } else u.uMotion.value.setScalar(0);
    camera.getWorldPosition(u.uCam.value);
  }
}

/**
 * Lightning for the storm: a strike every 6..20 s, two to four flickers over ~0.4 s. `level` (0..1) is what
 * the lighting brightens by this frame; `light` is a cold, unshadowed key from the bolt's side of the sky.
 */
export class Lightning {
  readonly light = new THREE.DirectionalLight(0xdbe6ff, 0);
  level = 0;
  rate = 0;
  /** called on each strike with 0 (overhead) .. 1 (far away), e.g. to time the thunder */
  onStrike: ((distance: number) => void) | null = null;
  private wait = 3;
  private t = 0;
  private pulses: [number, number][] = [];

  constructor() {
    this.light.name = 'lightning';
    this.light.castShadow = false;
  }

  update(dt: number, focus: THREE.Vector3) {
    // visible for the whole storm: toggling a light changes the light count and recompiles every material
    this.light.visible = this.rate > 0;
    if (this.rate <= 0) { this.level = 0; this.light.intensity = 0; return; }
    this.wait -= dt * this.rate;
    if (this.wait <= 0) {
      this.wait = 6 + Math.random() * 14;
      this.t = 0;
      const dist = Math.random();
      const peak = 1 - 0.6 * dist;
      this.pulses = [[0, peak]];
      const n = 1 + Math.floor(Math.random() * 3);
      for (let i = 0; i < n; i++) this.pulses.push([0.07 + i * (0.08 + Math.random() * 0.1), peak * (0.45 + Math.random() * 0.55)]);
      const a = Math.random() * Math.PI * 2;
      this.light.position.set(focus.x + Math.cos(a) * 60, focus.y + 90, focus.z + Math.sin(a) * 60);
      this.light.target.position.copy(focus);
      this.onStrike?.(dist);
    }
    this.t += dt;
    let l = 0;
    for (const [t0, p] of this.pulses) if (this.t >= t0) l = Math.max(l, p * Math.exp(-(this.t - t0) / 0.045));
    this.level = l < 0.005 ? 0 : l;
    this.light.intensity = 3.5 * this.level;
    this.light.target.updateMatrixWorld();
  }
}

/** thunder: filtered noise with a sharp crack for close strikes and a long low roll, arriving after the flash */
export class Thunder {
  private ctx: AudioContext | null = null;
  dispose() { void this.ctx?.close(); this.ctx = null; }
  private noise: AudioBuffer | null = null;
  volume = 0;

  strike(distance: number) {
    if (this.volume <= 0.001) return;
    try {
      if (!this.ctx) {
        this.ctx = new AudioContext();
        const len = this.ctx.sampleRate * 7;
        this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const d = this.noise.getChannelData(0);
        let b = 0;
        for (let i = 0; i < len; i++) { b = 0.985 * b + 0.015 * (Math.random() * 2 - 1); d[i] = b * 9; } // brown-ish noise
      }
      const ctx = this.ctx, at = ctx.currentTime + 0.25 + distance * 3.2;
      const src = ctx.createBufferSource(); src.buffer = this.noise;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900 - 650 * distance;
      const g = ctx.createGain();
      const peak = this.volume * (1.1 - 0.7 * distance);
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(peak * (distance < 0.3 ? 1 : 0.55), at + 0.04 + distance * 0.4);
      g.gain.exponentialRampToValueAtTime(peak * 0.35, at + 1.2 + distance);
      g.gain.exponentialRampToValueAtTime(0.0005, at + 5.5 + distance);
      src.connect(lp).connect(g).connect(ctx.destination);
      src.start(at, Math.random() * 0.5);
      src.stop(at + 6.8);
    } catch { /* audio is optional */ }
  }
}
