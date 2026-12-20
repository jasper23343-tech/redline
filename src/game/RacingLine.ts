import * as THREE from 'three';
import type { TrackData } from '../world/TrackData';

/** metres of line drawn ahead of the car */
const AHEAD = 260;
const WIDTH = 0.7;
/** lift above the road surface (m); the polygon offset does the rest against z-fighting */
const LIFT = 0.02;

/** what the line assumes the car can do: a margin under the GT3's real limits, so green means comfortable */
const GRIP = 10.9;        // m/s² lateral at low speed
const AERO = 0.0014;      // extra lateral m/s² per (m/s)², from downforce
const BRAKING = 8.8;       // m/s²
const TOP_SPEED = 80;     // m/s

/**
 * The speed (m/s) the car should carry at every track sample when it follows the ideal line: cornering grip
 * sets the limit in the bends, then a backward pass pulls the limit down ahead of each bend so the car can
 * brake for it in time.
 */
export function targetSpeeds(track: TrackData, traction = 1): Float32Array {
  const n = track.n, step = track.step;
  const px = new Float32Array(n), pz = new Float32Array(n);
  const p = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    track.worldPoint(i * step, track.line[i], p);
    px[i] = p.x; pz[i] = p.z;
  }
  // curvature of the line itself (not the centreline), from the heading change over SPAN samples each way
  const SPAN = 4;
  const curv = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const a = (i - SPAN + n) % n, b = (i + SPAN) % n;
    const ax = px[i] - px[a], az = pz[i] - pz[a], bx = px[b] - px[i], bz = pz[b] - pz[i];
    const turn = Math.atan2(ax * bz - az * bx, ax * bx + az * bz);
    curv[i] = Math.abs(turn) / (0.5 * (Math.hypot(ax, az) + Math.hypot(bx, bz)));
  }
  const v = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    // grip = GRIP + AERO v², needed = k v²  ->  v² = GRIP / (k - AERO)
    const k = (curv[(i - 1 + n) % n] + curv[i] + curv[(i + 1) % n]) / 3;
    const effective = k - AERO * traction;
    v[i] = effective > 0 ? Math.min(TOP_SPEED, Math.sqrt(GRIP * traction / effective)) : TOP_SPEED;
  }
  // twice round, so the braking zone that crosses the start line is right too
  for (let pass = 0; pass < 2; pass++) {
    for (let i = n - 1; i >= 0; i--) {
      const next = v[(i + 1) % n];
      const j = (i + 1) % n;
      const ds = Math.hypot(px[j]-px[i], pz[j]-pz[i]);
      const drop = Math.max(0, track.y[i]-track.y[j]);
      // Leave some of the friction circle for turning while slowing down.
      const turn = Math.min(1, curv[i]*next*next / (GRIP*traction));
      const work = BRAKING * traction * ds * (1 - .28*turn*turn);
      v[i] = Math.min(v[i], Math.sqrt(next*next + 2*Math.max(.35*work, work - 9.81*drop)));
    }
  }
  // Keep the minimum through the driver's reaction window. Never advance
  // the acceleration cue to before the apex, including at the lap seam.
  const guide = new Float32Array(n);
  for (let i=0; i<n; i++) {
    const lead = Math.ceil((.48*v[i]+3)/step);
    let safe = v[i];
    for(let j=1;j<=lead;j++) safe = Math.min(safe,v[(i+j)%n]);
    guide[i]=safe;
  }
  return guide;
}

const VERT = /* glsl */ `
attribute float aS;
attribute float aSpeed;
attribute float aSide;
uniform float uCarS;
varying float vAhead;
varying float vSpeed;
varying float vSide;
void main() {
	vAhead = aS - uCarS;
	vSpeed = aSpeed;
	vSide = aSide;
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`;

const FRAG = /* glsl */ `
uniform float uCarSpeed;
uniform float uAhead;
varying float vAhead;
varying float vSpeed;
varying float vSide;
void main() {
	// how far over the corner's speed the car is now: 0 = fine, 1 = brake hard
	float over = clamp( ( uCarSpeed - vSpeed * .94 ) / ( .095 * vSpeed + .7 ), 0.0, 1.0 );
    // The profile ceiling is not a corner. Keep a flat-out straight green.
    over *= 1.0 - smoothstep(77.,80.,vSpeed);
	vec3 green = vec3( 0.10, 0.85, 0.32 ), amber = vec3( 1.0, 0.72, 0.08 ), red = vec3( 1.0, 0.13, 0.10 );
	vec3 col = over < 0.5 ? mix( green, amber, over * 2.0 ) : mix( amber, red, over * 2.0 - 1.0 );
	float edge = 1.0 - smoothstep( 0.55, 1.0, abs( vSide ) );
	float fade = smoothstep( 5.0, 14.0, vAhead ) * ( 1.0 - smoothstep( uAhead * 0.6, uAhead, vAhead ) );
	float a = 0.62 * edge * fade;
	if ( a < 0.004 ) discard;
	gl_FragColor = vec4( col * 0.9, a );
}`;

/**
 * The driving aid painted on the road: the ideal line for the next stretch, green where the car's present
 * speed is fine for what is coming, amber to red where it has to slow down.
 */
export class RacingLine {
  readonly mesh: THREE.Mesh;
  private readonly uniforms = { uCarS: { value: 0 }, uCarSpeed: { value: 0 }, uAhead: { value: AHEAD } };
  private readonly track: TrackData;
  private readonly window: number;
  private traction = 1;

  constructor(track: TrackData) {
    this.track = track;
    const n = track.n, step = track.step;
    // the first samples are repeated past the end, so the stretch ahead is one unbroken run across the start line
    this.window = Math.ceil(AHEAD / step) + 2;
    const rows = n + this.window + 1;
    const speeds = targetSpeeds(track);
    const pos = new Float32Array(rows * 6), aS = new Float32Array(rows * 2);
    const aSpeed = new Float32Array(rows * 2), aSide = new Float32Array(rows * 2);
    const p = new THREE.Vector3();
    for (let r = 0; r < rows; r++) {
      const i = r % n, s = i * step, t = track.line[i];
      for (let side = 0; side < 2; side++) {
        const k = r * 2 + side, sign = side ? 1 : -1;
        track.worldPoint(s, t + sign * WIDTH / 2, p);
        pos[k * 3] = p.x; pos[k * 3 + 1] = p.y + LIFT; pos[k * 3 + 2] = p.z;
        aS[k] = r * step; aSpeed[k] = speeds[i]; aSide[k] = sign;
      }
    }
    const index = new Uint32Array((rows - 1) * 6);
    for (let r = 0; r < rows - 1; r++) {
      const a = r * 2, o = r * 6;
      index[o] = a; index[o + 1] = a + 2; index[o + 2] = a + 1;
      index[o + 3] = a + 1; index[o + 4] = a + 2; index[o + 5] = a + 3;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aS', new THREE.BufferAttribute(aS, 1));
    geo.setAttribute('aSpeed', new THREE.BufferAttribute(aSpeed, 1));
    geo.setAttribute('aSide', new THREE.BufferAttribute(aSide, 1));
    geo.setIndex(new THREE.BufferAttribute(index, 1));
    const mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms, vertexShader: VERT, fragmentShader: FRAG,
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6,
    });
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.name = 'racing-line';
    this.mesh.frustumCulled = false; // only the short stretch ahead of the car is ever drawn
    this.mesh.visible = false;
  }

  /** `s` is the car's distance round the lap (m), `speed` its speed (m/s) */
  update(s: number, speed: number, grip = 1, wetness = 0, health = 1) {
    const next = THREE.MathUtils.clamp(grip*(1-.29*wetness)*(.55+.45*health),.32,1);
    if (this.mesh.visible && Math.abs(this.traction-next) >= .02) {
      this.traction = next;
      const profile = targetSpeeds(this.track,next);
      const a = this.mesh.geometry.getAttribute('aSpeed');
      for (let i=0;i<a.count;i++) a.setX(i,profile[(i>>1)%profile.length]);
      a.needsUpdate = true;
    }
    const at = this.track.wrap(s);
    this.uniforms.uCarS.value = at;
    this.uniforms.uCarSpeed.value = Math.abs(speed);
    this.mesh.geometry.setDrawRange(Math.floor(at / this.track.step) * 6, this.window * 6);
  }
}
