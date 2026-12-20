import * as THREE from 'three';
import type { Vehicle, CarTelemetryEx } from '../car/Vehicle';
import type { TrackData } from '../world/TrackData';
import { gfxState, lightState, weatherUniforms } from './state';

/**
 * What the tyres throw up: tyre smoke when a wheel is sliding hard on asphalt, grass clippings and dry dust on the
 * verge, rooster-tail spray on a wet road, sparks when the body hits a barrier. All of it is one instanced draw call.
 *
 * Particles are ballistic with air drag, so the vertex shader evaluates them from their birth state alone: the CPU
 * only writes the few new ones each frame into a ring buffer (a fixed cap, no per-frame allocation) and uploads
 * just those rows. They are drawn in the HDR scene pass before the temporal AA resolve and are not on the puddle
 * mirror's layer, so they do not show in reflections.
 *
 * Nothing is emitted on clean dry asphalt in normal driving: smoke needs a wheel past its grip peak, spray needs a
 * wet road and speed, grass needs a wheel on the verge.
 */


const SMOKE = 0, MIST = 1, DUST = 2, CLIP = 3, SPARK = 4;
/** particle pool size; the slider scales the emission rates, so fewer particles live at once */
const CAP = 640;

// tyre slip at which smoke starts and is full: the tyre's combined slip, 1 = peak grip (see Vehicle's wheelSlip)
const SMOKE_FROM = 1.25, SMOKE_FULL = 4.0;

const VERT = /* glsl */ `
attribute vec4 aA; // start position, birth time
attribute vec4 aB; // start velocity, life
attribute vec4 aC; // size, growth, kind, seed
attribute vec4 aD; // tint, strength
uniform float uTime;
uniform float uGround;
uniform vec3 uAmb;
uniform vec3 uSun;
uniform vec3 uSunDir;
uniform vec3 uTail;
uniform vec3 uTailPos;
uniform vec3 uFogColor;
uniform float uFogDensity;
varying vec2 vUv;
varying vec2 vN;
varying vec4 vCol;
varying vec2 vKS;
void main() {
	float age = uTime - aA.w;
	float life = aB.w;
	float u = age / life;
	int kind = int( aC.z + 0.5 );
	vCol = vec4( 0.0 );
	vUv = vec2( 0.0 );
	vN = vec2( 0.0 );
	vKS = vec2( aC.z, aC.w );
	if ( age < 0.0 || u >= 1.0 ) { gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 ); return; }

	// drag k, gravity g (down is +, smoke rises), peak opacity
	float k = 1.1, g = -0.25, a0 = 0.32;
	if ( kind == 1 ) { k = 1.8; g = 0.7; a0 = 0.7; }
	else if ( kind == 2 ) { k = 1.6; g = 0.3; a0 = 0.3; }
	else if ( kind == 3 ) { k = 0.25; g = 9.81; a0 = 1.0; }
	else if ( kind == 4 ) { k = 0.35; g = 9.81; a0 = 1.0; }
	float e = 1.0 - exp( -k * age );
	vec3 p = aA.xyz + aB.xyz * ( e / k );
	p.y += ( g / k ) * ( e / k - age );

	float s = aC.x * ( 1.0 + ( aC.y - 1.0 ) * ( 1.0 - exp( -3.0 * u ) ) );
	float h = p.y - uGround;
	bool puff = kind <= 2;
	float fadeIn = smoothstep( 0.0, puff ? 0.12 : 0.02, u );
	float fadeOut = kind == 3 ? 1.0 - smoothstep( 0.7, 1.0, u ) : pow( 1.0 - u, kind == 4 ? 1.5 : 1.4 );
	float alpha = a0 * aD.w * fadeIn * fadeOut;
	// a puff dies into the road instead of cutting a hard line through it; a clod or spark that lands is gone
	alpha *= puff ? smoothstep( -0.02, 0.5 * s + 0.04, h ) : step( 0.0, h + 0.01 );

	float ang = aC.w * 6.2832 + age * ( fract( aC.w * 7.13 ) - 0.5 ) * 0.8;
	float ca = cos( ang ), sa = sin( ang );
	vec2 c = position.xy;
	vec2 cr = vec2( c.x * ca - c.y * sa, c.x * sa + c.y * ca );
	vec3 right = vec3( viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0] );
	vec3 up = vec3( viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1] );
	vec3 wp = p + ( right * cr.x + up * cr.y ) * s;
	vec4 mv = viewMatrix * vec4( wp, 1.0 );
	float d = -mv.z;
	alpha *= puff ? ( kind == 1 ? smoothstep( 1.5, 7.0, d ) : smoothstep( 0.8, 3.5, d ) ) : smoothstep( 0.15, 0.8, d );

	vec3 col;
	if ( kind == 4 ) {
		col = aD.rgb; // sparks glow by themselves (HDR, so the bloom picks them up)
	} else {
		vec3 vdir = normalize( p - cameraPosition );
		float cs = dot( vdir, uSunDir ); // > 0: looking toward the sun, the mist is back-lit
		float phase = kind == 3 ? max( 0.25 + 0.75 * uSunDir.y, 0.0 ) : 0.35 + 1.6 * pow( max( cs, 0.0 ), 3.0 );
		vec3 tp = p - uTailPos;
		vec3 tail = uTail * exp( -dot( tp, tp ) / 30.0 );
		col = aD.rgb * ( uAmb + uSun * phase ) + tail * ( kind == 3 ? 0.3 : 1.0 );
		if ( puff ) col = mix( vec3( dot( col, vec3( 0.2126, 0.7152, 0.0722 ) ) ), col, 0.15 ); // vapour is nearly colourless
	}
	float fog = 1.0 - exp( -uFogDensity * uFogDensity * d * d );
	col = mix( col, uFogColor, fog * ( kind == 4 ? 0.0 : 1.0 ) );
	alpha *= 1.0 - 0.5 * fog;
	// an invisible sprite costs a full quad of blended fill: collapse it instead of rasterising it
	if ( alpha < 0.004 ) { gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 ); return; }
	vCol = vec4( col, alpha );
	vUv = c;
	vN = cr;
	gl_Position = projectionMatrix * mv;
}`;

const FRAG = /* glsl */ `
varying vec2 vUv;
varying vec2 vN;
varying vec4 vCol;
varying vec2 vKS;
float hash( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
float vnoise( vec2 p ) {
	vec2 i = floor( p ), f = fract( p );
	f = f * f * ( 3.0 - 2.0 * f );
	return mix( mix( hash( i ), hash( i + vec2( 1.0, 0.0 ) ), f.x ), mix( hash( i + vec2( 0.0, 1.0 ) ), hash( i + vec2( 1.0 ) ), f.x ), f.y );
}
void main() {
	if ( vCol.a < 0.002 ) discard;
	float r2 = dot( vUv, vUv );
	if ( r2 > 1.0 ) discard;
	float a;
	if ( vKS.x < 2.5 ) {
		// a wispy puff: a soft disc broken up by two octaves of noise that turn with the sprite
		float soft = 1.0 - r2;
		vec2 q = vN * 2.4 + vKS.y * 31.0;
		float n = vnoise( q );
		a = soft * clamp( 1.9 * n - 0.35, 0.0, 1.0 ); // wisps, with gaps
	} else if ( vKS.x < 3.5 ) {
		a = 1.0 - smoothstep( 0.55, 1.0, r2 );
	} else {
		a = exp( -r2 * 4.5 );
	}
	float spark = step( 3.5, vKS.x );
	gl_FragColor = vec4( vCol.rgb * vCol.a * a, vCol.a * a * ( 1.0 - spark ) ); // premultiplied: sparks add
}`;

const _p = new THREE.Vector3();
const _q = new THREE.Vector3();
const _right = new THREE.Vector3();
const _hemiCol = new THREE.Color();

export class TyreFx {
  readonly mesh: THREE.Mesh;
  private amount = 0;
  private time = 0;
  private head = 0;
  private active = 0;
  private lastImpact = -1;
  private sun: THREE.DirectionalLight | null = null;
  private hemi: THREE.HemisphereLight | null = null;
  private readonly acc = new Float32Array(4 * 4);
  /** spark emission carried between frames, per wheel running on its rim (crash damage) */
  private readonly rimAcc = new Float32Array(4);
  private readonly ground = new Float32Array(4);
  private readonly data: Float32Array[];
  private readonly attrs: THREE.InstancedBufferAttribute[];
  private readonly geo = new THREE.InstancedBufferGeometry();
  private readonly uniforms = {
    uTime: { value: 0 },
    uGround: { value: 0 },
    uAmb: { value: new THREE.Color(0.2, 0.2, 0.2) },
    uSun: { value: new THREE.Color(0, 0, 0) },
    uSunDir: { value: new THREE.Vector3(0, 1, 0) },
    uTail: { value: new THREE.Color(0, 0, 0) },
    uTailPos: { value: new THREE.Vector3() },
    uFogColor: { value: new THREE.Color(0.7, 0.75, 0.8) },
    uFogDensity: { value: 0.0004 },
  };
  /** live count the last time spawns were written, for the benchmark and debugging */
  spawned = 0;

  constructor(private readonly scene: THREE.Scene) {
    const quad = new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]);
    this.geo.setAttribute('position', new THREE.BufferAttribute(quad, 3));
    this.geo.setIndex([0, 1, 2, 0, 2, 3]);
    this.data = [0, 1, 2, 3].map(() => new Float32Array(CAP * 4));
    this.attrs = ['aA', 'aB', 'aC', 'aD'].map((name, i) => {
      const a = new THREE.InstancedBufferAttribute(this.data[i], 4);
      a.setUsage(THREE.DynamicDrawUsage);
      this.geo.setAttribute(name, a);
      return a;
    });
    for (let i = 0; i < CAP; i++) this.data[0][i * 4 + 3] = -1e6; // never born
    this.geo.instanceCount = 0;
    const mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms, vertexShader: VERT, fragmentShader: FRAG,
      transparent: true, depthWrite: false, depthTest: true, fog: false,
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    });
    this.mesh = new THREE.Mesh(this.geo, mat);
    this.mesh.name = 'tyre-fx';
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 19000; // after the scene, before the rain; the puddle mirror only draws REFLECT_LAYER
    this.mesh.visible = false;
    scene.add(this.mesh);
  }

  /** 0..1 from the Particles slider; 0 hides and stops them */
  setLevel(amount: number) {
    amount = Math.min(1, Math.max(0, amount));
    if (amount === this.amount) return;
    const wasOn = this.amount > 0;
    this.amount = amount;
    this.active = amount > 0 ? CAP : 0;
    if (wasOn && amount > 0) { this.clear(); return; }
    this.geo.instanceCount = this.active;
    this.mesh.visible = this.active > 0;
    this.clear();
  }

  /** forget every particle (the car was put somewhere else) */
  clear() {
    for (let i = 0; i < CAP; i++) this.data[0][i * 4 + 3] = -1e6;
    this.attrs[0].clearUpdateRanges();
    this.attrs[0].needsUpdate = true;
    this.head = 0;
    this.lastImpact = -1;
    this.acc.fill(0);
  }

  private spawn(kind: number, x: number, y: number, z: number, vx: number, vy: number, vz: number,
    life: number, size: number, grow: number, r: number, g: number, b: number, strength: number) {
    const i = this.head * 4;
    this.head = this.head + 1 >= this.active ? 0 : this.head + 1;
    const A = this.data[0], B = this.data[1], C = this.data[2], D = this.data[3];
    A[i] = x; A[i + 1] = y; A[i + 2] = z; A[i + 3] = this.time;
    B[i] = vx; B[i + 1] = vy; B[i + 2] = vz; B[i + 3] = life;
    C[i] = size; C[i + 1] = grow; C[i + 2] = kind; C[i + 3] = Math.random();
    D[i] = r; D[i + 1] = g; D[i + 2] = b; D[i + 3] = strength;
    this.spawned++;
  }

  update(dt: number, v: Vehicle, car: THREE.Object3D, track: TrackData) {
    if (this.active === 0) return;
    dt = Math.min(Math.max(dt, 0), 0.1);
    this.time += dt;
    this.uniforms.uTime.value = this.time;
    const T = v.telemetry;
    const head0 = this.head;
    this.spawned = 0;
    if (dt > 0) this.emit(dt, v, car, track, T);
    if (this.spawned > 0) this.upload(head0);
    this.light(v, car);
  }

  private emit(dt: number, v: Vehicle, car: THREE.Object3D, track: TrackData, T: CarTelemetryEx) {
    const scale = this.amount;
    const wet = Math.min(1, Math.max(0, v.wetness));
    const puddle = weatherUniforms.uPuddle.value;
    const vx = v.vel.x, vz = v.vel.z;
    const speed = Math.hypot(vx, vz);
    // direction of travel on the ground (the body's heading when almost stopped)
    let dx = 1, dz = 0;
    if (speed > 1.5) { dx = vx / speed; dz = vz / speed; } else { _q.set(0, 0, -1).transformDirection(car.matrixWorld); const l = Math.hypot(_q.x, _q.z) || 1; dx = _q.x / l; dz = _q.z / l; }
    const static4 = v.spec.mass * 9.81 / 4;
    const sprayK = smooth(14, 55, speed);
    const spray = Math.pow(wet, 1.4) * (0.75 + 0.5 * puddle) * sprayK;
    const rnd = Math.random;
    for (let i = 0; i < 4; i++) {
      const w = v.wheels[i];
      _p.set(w.car.x, 0.05, w.car.z).applyMatrix4(car.matrixWorld);
      this.ground[i] = _p.y - 0.05;
      const load = T.wheelLoad[i];
      if (load <= 0) continue;
      const surf = T.wheelSurface[i];
      const rear = i >= 2;
      const side = w.side;
      // outward from the car, on the ground plane
      _right.set(1, 0, 0).transformDirection(car.matrixWorld);
      const ox = _right.x * side, oz = _right.z * side;
      const lf = Math.min(1.2, load / (0.5 * static4));
      const wspd = Math.abs(T.wheelSpeed[i]);
      const move = Math.max(speed, wspd);
      const acc = this.acc;

      // --- tyre smoke: a sliding tyre on a hard surface that is not wet
      if (surf !== 'verge') {
        const slide = smooth(SMOKE_FROM, SMOKE_FULL, T.wheelSlip[i]) * smooth(5, 15, move) * Math.min(1, lf) * (1 - Math.min(1, wet * 1.6));
        if (slide > 0.01) {
          acc[i * 4] += 24 * scale * slide * dt;
          while (acc[i * 4] >= 1) {
            acc[i * 4] -= 1;
            const c = 0.78 + 0.12 * rnd();
            this.spawn(SMOKE, _p.x + (rnd() - 0.5) * 0.3, _p.y + 0.14, _p.z + (rnd() - 0.5) * 0.3,
              dx * speed * (0.45 + 0.2 * rnd()) + ox * rnd() * 0.8, 0.5 + 0.9 * rnd(), dz * speed * (0.45 + 0.2 * rnd()) + oz * rnd() * 0.8,
              1.6 + 1.3 * rnd(), 0.4 + 0.25 * rnd(), 3.4 + 1.4 * rnd(), c, c, c + 0.03, 0.55 + 0.45 * slide);
          }
        }
      }

      // --- sparks off a bare rim (crash damage, src/car/Damage.ts): steel on the road
      const hp = v.tyreHealth[i];
      if (hp < 0.15 && surf !== 'verge') {
        const k = smooth(4, 20, move) * (1 - hp / 0.15) * (1 - Math.min(1, wet * 1.2));
        this.rimAcc[i] += 36 * scale * k * dt;
        while (this.rimAcc[i] >= 1) {
          this.rimAcc[i] -= 1;
          const heat = 0.5 + 0.5 * rnd();
          this.spawn(SPARK, _p.x + (rnd() - 0.5) * 0.2, _p.y + 0.02, _p.z + (rnd() - 0.5) * 0.2,
            dx * speed * (0.3 + 0.3 * rnd()) + ox * (rnd() - 0.3) * 2, 0.4 + 1.8 * rnd(), dz * speed * (0.3 + 0.3 * rnd()) + oz * (rnd() - 0.3) * 2,
            0.2 + 0.3 * rnd(), 0.018 + 0.02 * rnd(), 1, 9 * heat, 3.6 * heat, 0.7 * heat * heat, 1);
        }
      }

      // --- grass: clippings and soil thrown up, and a puff of dust while it is dry
      if (surf === 'verge') {
        const g = smooth(3, 25, move) * Math.min(1, lf);
        if (g > 0.01) {
          acc[i * 4 + 1] += 24 * scale * g * dt;
          while (acc[i * 4 + 1] >= 1) {
            acc[i * 4 + 1] -= 1;
            const soil = rnd() < 0.35;
            this.spawn(CLIP, _p.x + (rnd() - 0.5) * 0.3, _p.y + 0.06, _p.z + (rnd() - 0.5) * 0.3,
              dx * speed * (0.1 + 0.25 * rnd()) + ox * (0.5 + 2.5 * rnd()), 2.2 + 4.5 * rnd() * (0.4 + g), dz * speed * (0.1 + 0.25 * rnd()) + oz * (0.5 + 2.5 * rnd()),
              0.7 + 0.7 * rnd(), 0.015 + 0.025 * rnd(), 1,
              soil ? 0.1 + 0.05 * rnd() : 0.03 + 0.04 * rnd(), soil ? 0.065 + 0.03 * rnd() : 0.09 + 0.07 * rnd(), soil ? 0.04 : 0.02, 1);
          }
          const dry = 1 - Math.min(1, wet * 2.5);
          if (dry > 0.02) {
            acc[i * 4 + 2] += 7 * scale * g * dry * dt;
            while (acc[i * 4 + 2] >= 1) {
              acc[i * 4 + 2] -= 1;
              this.spawn(DUST, _p.x + (rnd() - 0.5) * 0.4, _p.y + 0.12, _p.z + (rnd() - 0.5) * 0.4,
                dx * speed * (0.4 + 0.2 * rnd()) + ox * rnd() * 1.5, 0.6 + 1.2 * rnd(), dz * speed * (0.4 + 0.2 * rnd()) + oz * rnd() * 1.5,
                1.3 + 1.0 * rnd(), 0.45 + 0.25 * rnd(), 3.2 + 1.2 * rnd(), 0.5, 0.43, 0.33, 0.35 + 0.3 * g);
            }
          }
        }
      }

      // --- wet road spray: a rooster tail from each rear tyre, thinner side sheets from the fronts
      if (spray > 0.004) {
        const k = spray * (rear ? 1 : 0.45) * Math.min(1, lf);
        acc[i * 4 + 3] += 18 * scale * k * dt;
        const brown = surf === 'verge' ? 1 : 0;
        while (acc[i * 4 + 3] >= 1) {
          acc[i * 4 + 3] -= 1;
          const lat = rear ? 0.3 + 1.6 * rnd() : 1.2 + 3.0 * rnd();
          this.spawn(MIST, _p.x + (rnd() - 0.5) * 0.35, _p.y + 0.1, _p.z + (rnd() - 0.5) * 0.35,
            dx * speed * (0.7 + 0.25 * rnd()) + ox * lat * (rnd() < 0.8 ? 1 : -0.5), 0.4 + (0.6 + 1.8 * rnd()) * sprayK, dz * speed * (0.7 + 0.25 * rnd()) + oz * lat * (rnd() < 0.8 ? 1 : -0.5),
            0.36 + 0.33 * rnd(), (0.32 + 0.29 * sprayK) * (0.8 + 0.5 * rnd()), (1.2 + 0.85 * rnd()) * (0.65 + 0.35 * scale),
            0.86 - 0.14 * brown, 0.88 - 0.2 * brown, 0.9 - 0.3 * brown, (0.21 + 0.25 * sprayK) * (0.25 + 0.75 * scale));
        }
      }
    }

    // --- sparks: the body hit a barrier
    if (this.lastImpact < 0) this.lastImpact = T.impactSeq;
    if (T.impactSeq !== this.lastImpact) {
      this.lastImpact = T.impactSeq;
      const sd = T.t < 0 ? -1 : 1;
      if (Math.abs(T.t) > track.barrierOffset(T.s, sd) - 3.4 && speed > 4) {
        track.rightAt(T.s, _right);
        const bx = _right.x * sd, bz = _right.z * sd;
        const n = Math.min(70, Math.floor(10 + speed * 1.1));
        _q.set(0, 0.35, 0).applyMatrix4(car.matrixWorld);
        for (let j = 0; j < n; j++) {
          const along = (rnd() - 0.5) * 3.2;
          const away = 1.5 + 4 * rnd();
          const heat = 0.5 + 0.5 * rnd();
          this.spawn(SPARK, _q.x + bx * 0.95 + dx * along, _q.y, _q.z + bz * 0.95 + dz * along,
            dx * speed * (0.5 + 0.35 * rnd()) - bx * away + (rnd() - 0.5) * 2, 0.5 + 3.5 * rnd(), dz * speed * (0.5 + 0.35 * rnd()) - bz * away + (rnd() - 0.5) * 2,
            0.3 + 0.5 * rnd(), 0.022 + 0.03 * rnd(), 1, 9 * heat, 3.6 * heat, 0.7 * heat * heat, 1);
        }
      }
    }
    let g = 0;
    for (let i = 0; i < 4; i++) g += this.ground[i];
    this.uniforms.uGround.value = g / 4;
  }

  /** push just the rows written since `head0` (the ring may have wrapped) */
  private upload(head0: number) {
    const n = Math.min(this.spawned, this.active);
    const first = head0;
    const ranges: [number, number][] = first + n <= this.active ? [[first, n]] : [[first, this.active - first], [0, first + n - this.active]];
    for (const a of this.attrs) {
      a.clearUpdateRanges();
      for (const [s, c] of ranges) a.addUpdateRange(s * 4, c * 4);
      a.needsUpdate = true;
    }
  }

  /** scene light, haze and the car's tail lights for this frame */
  private light(v: Vehicle, car: THREE.Object3D) {
    const U = this.uniforms;
    if (!this.sun) this.sun = this.scene.getObjectByName('sun') as THREE.DirectionalLight ?? null;
    if (!this.hemi) this.scene.traverse((o) => { if (!this.hemi && (o as THREE.HemisphereLight).isHemisphereLight) this.hemi = o as THREE.HemisphereLight; });
    if (this.sun) U.uSun.value.copy(this.sun.color).multiplyScalar(this.sun.intensity * 0.2);
    const fog = this.scene.fog as THREE.FogExp2 | null;
    if (fog) { U.uFogColor.value.copy(fog.color); U.uFogDensity.value = fog.density; }
    if (this.hemi) _hemiCol.copy(this.hemi.color).lerp(this.hemi.groundColor, 0.25).multiplyScalar(this.hemi.intensity * 0.45);
    else _hemiCol.setRGB(0.2, 0.2, 0.2);
    // the haze is what distant things fade into: the right brightness for a mist
    if (fog) { _hemiCol.r += fog.color.r * 0.9; _hemiCol.g += fog.color.g * 0.9; _hemiCol.b += fog.color.b * 0.9; }
    U.uAmb.value.copy(_hemiCol);
    U.uSunDir.value.copy(gfxState.sunDir);
    const T = v.telemetry;
    const dark = lightState.lamps;
    const lamp = 0.3 * lightState.head + 1.4 * Math.min(1, T.brake);
    U.uTail.value.setRGB(1.0, 0.1, 0.04).multiplyScalar(lamp * (0.12 + 0.88 * dark) * 4);
    U.uTailPos.value.set(0, 0.7, 2.6).applyMatrix4(car.matrixWorld);
  }
}

const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
