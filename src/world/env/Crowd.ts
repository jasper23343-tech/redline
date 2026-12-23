import * as THREE from 'three';
import type { StandRec } from './Buildings';
import type { Heightfield } from './data';

/*
 * Fans in the grandstands. Every seat of every stand (Buildings.ts records the rows) gets a seated figure with
 * a chance of being empty, in clusters, with aisles. Figures are boxes: three shared base geometries (near / mid /
 * far, 56 / 32 / 18 triangles) drawn instanced per ~40 m chunk of stand, so a stand is a handful of draw calls and
 * a few MB. The per-fan look (shirt, hat / hair, skin, trousers), the idle sway, the fans who stand and wave and
 * the cheering when the player's car goes by are all in the vertex shader from per-instance attributes and two
 * uniforms (time, car), so there is one material and one program, compiled with the rest of the scene.
 * A few fans hold flags (solid colour bands, no logos), one instanced mesh for the whole circuit.
 */

const CHUNK_LEN = 56;                       // metres of stand per chunk (frustum culling and LOD unit)
const SEAT = 0.55;                          // seat pitch along a row
const AISLE_EVERY = 13, AISLE_W = 1.3;

// part ids in aPart.x
const P_SHIRT = 0, P_SKIN = 1, P_HAIR = 2, P_TROU = 3, P_SLEEVE = 4, P_HAND = 5, P_POLE = 6, P_FLAG_A = 7, P_FLAG_B = 8, P_FLAG_C = 9;

// ---------- base geometry (a figure facing +z, y up, origin on the tread, seated: lap at y 0.47)

class Base {
  indices: number[] = [];
  pos: number[] = []; nrm: number[] = []; part: number[] = [];
  /** an axis-aligned box; part per face (+x -x +y -y +z -z; -1 skips the face); lift weight at its bottom / top; arm side */
  box(cx: number, cy: number, cz: number, sx: number, sy: number, sz: number,
    parts: [number, number, number, number, number, number], wBot: number, wTop: number, side = 0) {
    const h = [sx / 2, sy / 2, sz / 2];
    const faces: [number[], number[], number[]][] = [
      [[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]],
      [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]],
      [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]],
    ];
    faces.forEach(([n, u, v], f) => {
      if (parts[f] < 0) return;
      const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [
        cx + n[0] * h[0] + u[0] * a * h[0] + v[0] * b * h[0],
        cy + n[1] * h[1] + u[1] * a * h[1] + v[1] * b * h[1],
        cz + n[2] * h[2] + u[2] * a * h[2] + v[2] * b * h[2],
      ]);
      for (const i of [0, 1, 2, 0, 2, 3]) {
        const q = c[i];
        this.pos.push(q[0], q[1], q[2]); this.nrm.push(n[0], n[1], n[2]);
        const w = wBot + (wTop - wBot) * THREE.MathUtils.clamp((q[1] - (cy - h[1])) / Math.max(1e-6, sy), 0, 1);
        this.part.push(parts[f], side, w, 0);
      }
    });
  }
  /** a vertical quad in the xy plane at z, both faces, u along x (0 at x0, 1 at x1) */
  cloth(x0: number, x1: number, y0: number, y1: number, segs: number, part: number) {
    for (let i = 0; i < segs; i++) {
      const xa = x0 + (x1 - x0) * i / segs, xb = x0 + (x1 - x0) * (i + 1) / segs, ua = i / segs, ub = (i + 1) / segs;
      for (const nz of [1, -1]) {
        const q: [number, number, number, number][] = [[xa, y0, ua, 0], [xb, y0, ub, 0], [xb, y1, ub, 0], [xa, y1, ua, 0]];
        const order = nz > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
        for (const k of order) {
          this.pos.push(q[k][0], q[k][1], 0); this.nrm.push(0, 0, nz);
          this.part.push(part, 0, 1, q[k][2]);
        }
      }
    }
  }
  attrs() {
    return {
      position: new THREE.Float32BufferAttribute(this.pos, 3),
      normal: new THREE.Float32BufferAttribute(this.nrm, 3),
      aPart: new THREE.Float32BufferAttribute(this.part, 4),
    };
  }
  get tris() { return this.indices.length ? this.indices.length / 3 : this.pos.length / 9; }
}

// Small indexed surfaces of revolution. Smooth elliptical rings share vertices
// across seams. The shaded shoulders and crown are visible from a low kart cam.
function spectator(close: boolean) {
  const b = new Base();
  type Ring = [y: number, halfWidth: number, depth: number, z: number, normalY: number, lift?: number];
  function loft(sides: number, part: number, x: number, arm: number, rings: Ring[]) {
    for (let j = 0; j < rings.length; j++) {
      const [y, rx, rz, z, up, lift = 1] = rings[j];
      const start = b.pos.length / 3;
      for (let i = 0; i < sides; i++) {
        const phi = i * Math.PI * 2 / sides, u = Math.sin(phi), v = Math.cos(phi);
        b.pos.push(x + u * rx, y, z + v * rz);
        b.nrm.push(u * rz / rx, up, v);
        b.part.push(part, arm, lift, 0);
        if (!j) continue;
        const a = start + i, c = start + (i + 1) % sides;
        b.indices.push(a - sides, c - sides, c, a - sides, c, a);
      }
    }
  }
  if (close) {
    // Fixed bench beneath each occupied place, also visible as a fan rises.
    loft(4, P_TROU, 0, 0, [[.005,.235,.19,0,0,0],[.453,.235,.19,0,.5,0],[.453,.001,.001,0,2,0]]);
    for (const side of [-1, 1]) {
      loft(5, P_TROU, .095 * side, 0, [
        [.02,.065,.09,.34,-.3,0], [.39,.086,.105,.32,.1,.15],
        [.49,.094,.245,.14,.8], [.545,.08,.17,.09,1.5],
      ]);
    }
    loft(8, P_SHIRT, 0, 0, [
      [.435,.18,.137,0,-.45], [.67,.16,.113,0,0],
      [.95,.211,.135,.01,.15], [1.023,.195,.097,.017,.8], [1.076,.063,.064,.033,2.5],
    ]);
    loft(6, P_SKIN, 0, 0, [[1.042,.055,.055,.035,0], [1.157,.061,.061,.044,0]]);
    loft(8, P_SKIN, 0, 0, [
      [1.098,.044,.052,.073,-.8], [1.178,.09,.111,.049,0], [1.257,.088,.099,.04,.4],
    ]);
    loft(8, P_HAIR, 0, 0, [
      [1.233,.094,.11,.036,-.05], [1.289,.091,.102,.029,.62], [1.336,.001,.001,.024,3],
    ]);
    for (const side of [-1, 1]) {
      loft(5, P_SLEEVE, .208*side, side, [
        [.803,.056,.058,.025,-.15], [.958,.065,.082,.006,.15], [1.022,.006,.006,.01,1.5],
      ]);
      loft(5, P_HAND, .208*side, side, [
        [.546,.012,.012,.23,-.7], [.595,.04,.044,.212,0], [.727,.05,.053,.038,0],
        [.823,.047,.052,.021,.15],
      ]);
    }
  } else {
    loft(5, P_TROU, 0, 0, [[.12,.145,.095,.29,-.2,0],[.51,.187,.24,.15,.7]]);
    loft(6, P_SHIRT, 0, 0, [[.45,.17,.127,0,0],[.965,.227,.138,0,.2],[1.09,.06,.06,.04,2]]);
    loft(5, P_SKIN, 0, 0, [[1.07,.049,.06,.055,-.6],[1.238,.095,.107,.043,.1]]);
    loft(5, P_HAIR, 0, 0, [[1.238,.095,.107,.043,.1],[1.33,.019,.019,.03,2]]);
    for (const side of [-1,1]) loft(3, P_SLEEVE, .204*side, side, [
      [.595,.04,.04,.17,-.2], [.97,.069,.074,.023,.5],
    ]);
  }
  return b;
}

const N = -1;
function figure(level: 0 | 1 | 2 | 3): Base {
  const b = new Base();
  const S = P_SHIRT, K = P_SKIN, H = P_HAIR, T = P_TROU;
  if (level === 0) {
    b.box(0, 0.25, 0.04, 0.3, 0.5, 0.2, [T, T, N, N, T, T], 0, 1);                      // legs (stretch when standing)
    b.box(0, 0.78, 0, 0.42, 0.62, 0.26, [S, S, S, N, S, S], 1, 1);                       // torso
    b.box(0, 1.22, 0.02, 0.2, 0.24, 0.22, [K, K, H, N, K, H], 1, 1);                     // head
    for (const s of [-1, 1]) {
      b.box(0.26 * s, 0.88, 0, 0.1, 0.32, 0.1, [P_SLEEVE, P_SLEEVE, N, N, P_SLEEVE, P_SLEEVE], 1, 1, s);
      b.box(0.26 * s, 0.66, 0, 0.085, 0.12, 0.085, [P_HAND, P_HAND, N, P_HAND, P_HAND, P_HAND], 1, 1, s);
    }
  } else if (level === 1) {
    b.box(0, 0.64, 0, 0.42, 0.9, 0.26, [S, S, S, N, S, S], 0.45, 1);                     // torso down to the knees (stretches when standing)
    b.box(0, 1.22, 0.02, 0.2, 0.24, 0.22, [K, K, H, N, K, H], 1, 1);
    for (const s of [-1, 1]) {          // arms as one front-facing strip each
      const x = 0.27 * s, q = [[x - 0.05, 0.62], [x + 0.05, 0.62], [x + 0.05, 1.04], [x - 0.05, 1.04]];
      for (const i of [0, 1, 2, 0, 2, 3]) { b.pos.push(q[i][0], q[i][1], 0.07); b.nrm.push(0, 0, 1); b.part.push(P_SLEEVE, s, 1, 0); }
    }
  } else if (level === 3) {             // two front-facing quads: shirt and head
    const quad = (x0: number, x1: number, y0: number, y1: number, part: number, w0: number) => {
      for (const [x, y, w] of [[x0, y0, w0], [x1, y0, w0], [x1, y1, 1], [x0, y0, w0], [x1, y1, 1], [x0, y1, 1]]) { b.pos.push(x, y, 0.1); b.nrm.push(0, 0, 1); b.part.push(part, 0, w, 0); }
    };
    quad(-0.22, 0.22, 0.2, 1.09, S, 0.45);
    quad(-0.1, 0.1, 1.1, 1.34, K, 1);
  } else {
    b.box(0, 0.64, 0, 0.44, 0.9, 0.28, [S, S, N, N, S, S], 0.45, 1);                     // one column
    b.box(0, 1.22, 0.02, 0.22, 0.24, 0.22, [N, N, H, N, K, N], 1, 1);                    // head: front and top only
  }
  return b;
}

function flagFigure(): Base {
  const b = new Base();
  b.box(0.27, 1.5, 0.05, 0.03, 2.1, 0.03, [P_POLE, P_POLE, P_POLE, N, P_POLE, P_POLE], 1, 1);
  const y0 = 2.5, h = 0.18;
  b.cloth(0.285, 1.25, y0 - h, y0, 6, P_FLAG_A);
  b.cloth(0.285, 1.25, y0 - 2 * h, y0 - h, 6, P_FLAG_B);
  b.cloth(0.285, 1.25, y0 - 3 * h, y0 - 2 * h, 6, P_FLAG_C);
  return b;
}

// ---------- shader

const VERT_PRE = /* glsl */ `
attribute vec3 iPos;
attribute vec4 iData;     // yaw, phase, random, trait (0 seated, 1 stands at the rail, 2 waves now and then, 3 holds a flag)
attribute vec4 iCol;      // shirt (flag colour A), trousers index
attribute vec4 iCol2;     // hat / hair (flag colour B), skin tone
attribute vec4 aPart;     // part id, arm side, lift weight, cloth u
uniform float uTime;
uniform vec4 uCar;        // player car xyz, cheering strength
varying vec3 vFanCol;
vec2 fanRot( vec2 v, float a ) { float c = cos( a ), s = sin( a ); return vec2( v.x * c - v.y * s, v.x * s + v.y * c ); }
vec3 fanLin( vec3 c ) { return pow( c, vec3( 2.2 ) ); }
`;

const VERT_BEGIN = /* glsl */ `
vec3 objectNormal = vec3( normal );
vec3 fanP = position;
{
	float fPhase = iData.y, fRnd = iData.z, fTrait = iData.w;
	float dCar = distance( iPos.xz, uCar.xz );
	float near = ( 1.0 - smoothstep( 14.0, 100.0, dCar ) ) * uCar.w;
	float armsUp = smoothstep( fRnd * 0.55, fRnd * 0.55 + 0.25, near );
	float st = smoothstep( 0.30 + fRnd * 0.5, 0.5 + fRnd * 0.5, near );
	if ( fTrait > 0.5 && fTrait < 1.5 ) st = 1.0;
	if ( fTrait > 1.5 && fTrait < 2.5 ) {
		float w = smoothstep( 0.2, 0.5, sin( uTime * 0.23 + fPhase * 60.0 ) );
		st = max( st, w ); armsUp = max( armsUp, w );
	}
	if ( fTrait > 2.5 ) armsUp = 1.0;
#ifdef CAREER_FANS
	// Keep seated groups in the crowd even at race speed.
	float response = fract( fPhase * 13.19 );
	if ( fTrait < 0.5 ) {
		st *= step( .53, response );
		armsUp *= smoothstep( .26, .63, response );
	}
#endif
	float excite = max( armsUp, st * 0.6 );
	float bounce = excite * abs( sin( uTime * 6.5 + fPhase * 40.0 ) ) * 0.045;
	float idle = sin( uTime * 1.3 + fPhase * 30.0 );
	vec3 p = position;
	vec3 n = normal;
	float side = aPart.y;
	if ( side != 0.0 ) {
#ifdef CAREER_FANS
		// Swing forward around the shoulder, then out slightly. A side-to-side
		// windmill would pass through the person in the next seat.
		float wave = sin( uTime * ( 4.0 + 2.0 * fRnd ) + fPhase * 31. + side );
		float extend = side > 0. ? 1. : step( .51, fract( fPhase * 7.3 ) );
		float lift = .08 + .32 * fRnd + armsUp * extend * ( 2.3 + .24 * wave );
		vec2 shoulder = vec2(.961, .012);
		p.yz = shoulder + fanRot( p.yz - shoulder, -lift );
		n.yz = fanRot( n.yz, -lift );
		float tilt = side * ( .035 + armsUp * .24 * wave );
		vec2 pivot = vec2(.208 * side, .961);
		p.xy = pivot + fanRot( p.xy - pivot, tilt );
		n.xy = fanRot( n.xy, tilt );
#else
		float mine = side > 0.0 ? 1.0 : step( 0.45, fract( fPhase * 7.3 ) );
		float a = 0.1 + 0.05 * idle + armsUp * mine * ( 2.55 + 0.3 * sin( uTime * 8.0 + fPhase * 50.0 + side ) );
		vec2 piv = vec2( 0.26 * side, 1.04 );
		p.xy = piv + fanRot( p.xy - piv, side * a );
		n.xy = fanRot( n.xy, side * a );
#endif
	}
	if ( aPart.x > 6.5 ) {      // flag cloth
		float u = aPart.w;
		p.z += sin( u * 6.0 - uTime * 7.0 + fPhase * 20.0 ) * 0.14 * u;
		p.y -= u * u * 0.07;
	}
	float lw = aPart.z;
#ifdef CAREER_FANS
	if ( aPart.x < 6. ) {
		if ( aPart.x == 3. && (lw > 0. || position.y < .04 && p.z > .19) ) p.z *= 1. - .83 * st;
		p.z += ( .05 + .054 * idle ) * smoothstep( .43, 1.32, position.y );
		p.x *= .84 + .19 * fract( fPhase * 4.03 );
		p.y += max(0., p.y - .46) * ( -.14 + .21 * fract( fRnd * 8.4 ) );
	}
#endif
	p.y += ( st * 0.42 + bounce ) * lw;
	p.x += idle * 0.012 * lw * ( 1.0 - st );
	p.z += sin( uTime * 0.8 + fPhase * 17.0 ) * 0.01 * lw;
	float yaw = iData.x, c = cos( yaw ), s = sin( yaw );
	fanP = vec3( p.x * c + p.z * s, p.y, - p.x * s + p.z * c ) + iPos;
	objectNormal = normalize( vec3( n.x * c + n.z * s, n.y, - n.x * s + n.z * c ) );

	float part = aPart.x;
	float sk = iCol2.a;
	vec3 skin = sk < 0.2 ? vec3( 0.96, 0.80, 0.68 ) : sk < 0.4 ? vec3( 0.87, 0.67, 0.52 ) : sk < 0.6 ? vec3( 0.72, 0.52, 0.38 ) : sk < 0.8 ? vec3( 0.55, 0.38, 0.27 ) : vec3( 0.36, 0.24, 0.17 );
	float tk = iCol.a;
	vec3 trou = tk < 0.25 ? vec3( 0.18, 0.24, 0.38 ) : tk < 0.5 ? vec3( 0.1, 0.1, 0.11 ) : tk < 0.75 ? vec3( 0.55, 0.48, 0.34 ) : vec3( 0.34, 0.35, 0.37 );
	vec3 col;
	if ( part < 0.5 ) col = fanLin( iCol.rgb );
	else if ( part < 1.5 ) col = fanLin( skin );
	else if ( part < 2.5 ) col = fanLin( iCol2.rgb );
	else if ( part < 3.5 ) col = fanLin( trou );
	else if ( part < 4.5 ) col = fanLin( iCol.rgb );
	else if ( part < 5.5 ) col = fanLin( skin );
	else if ( part < 6.5 ) col = vec3( 0.12 );
	else if ( part < 7.5 ) col = fanLin( iCol.rgb );
	else if ( part < 8.5 ) col = fanLin( iCol2.rgb );
	else col = fanLin( mix( iCol.rgb, iCol2.rgb, 0.5 ) * 0.5 + 0.5 );
	// seats and the row in front shade the lower body
	float ao = mix( 0.5, 1.0, smoothstep( 0.0, 0.7, position.y ) );
	vFanCol = col * mix( 1.0, ao, part < 6.5 ? 1.0 : 0.0 );
#ifdef CAREER_FANS
	if (part < 6.) {
		float h = position.y;
		// Soft occlusion under the roof, chin and seat backs.
		float shade = mix(.47, .83, smoothstep(.23, 1.0, h));
		if (part == 0.) {
			float collar = (1. - smoothstep(.035, .153, abs(position.x))) * smoothstep(.92, 1.06, h);
			shade *= 1. - .51 * collar;
		}
		if (part == 1.) {
			if (h < 1.16) shade *= .64;
			if (h > 1.17 && normal.z < -.01) vFanCol = fanLin(iCol2.rgb);
		}
		if (part == 4. && fRnd > .64) vFanCol = mix(vFanCol, vec3(.041,.048,.059), .78);
		if (part == 5. && fRnd < .32) vFanCol = fanLin(iCol.rgb);
		vFanCol *= shade;
	}
#endif
}
`;

// ---------- palettes

const SHIRTS: [number, number][] = [   // sRGB hex, weight
  [0xe8e8e4, 9], [0xf2f2f2, 6], [0x1d1f24, 8], [0x50555c, 7], [0x9aa0a8, 5],
  [0xc8201f, 6], [0x8a1620, 3], [0x1f3f9a, 5], [0x0e2054, 3], [0x2c7be0, 3],
  [0xf2c200, 4], [0xea6a10, 3], [0x1b8a3c, 3], [0x0c6b66, 2], [0xd24a8f, 2], [0x6a3aa8, 2], [0xc9b88a, 2],
];
const HAIR: number[] = [0x1a1410, 0x2a1d12, 0x4a3320, 0x6b4a2b, 0xb08a50, 0xd6bd7a, 0x8a8a88, 0xc9c9c6, 0x151515];
const FLAGS: number[] = [0xc8201f, 0x1f3f9a, 0xf2c200, 0x1b8a3c, 0xf2f2f2, 0x1d1f24, 0xea6a10, 0x2c7be0, 0x6a3aa8, 0xd24a8f];

function rng(seed: number) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => { s += 0x6d2b79f5; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const tmpC = new THREE.Color();
function packRgb(out: Uint8Array, o: number, hex: number) {
  out[o] = (hex >> 16) & 255; out[o + 1] = (hex >> 8) & 255; out[o + 2] = hex & 255;
}
function vnoise(x: number, y: number, seed: number) {
  const h = (i: number, j: number) => { let n = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(seed, 2246822519); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v;
}

// ---------- chunks

interface Chunk {
  meshes: [THREE.Mesh, THREE.Mesh, THREE.Mesh, THREE.Mesh];
  box: THREE.Box3;
  count: number;
}

class Inst {
  pos: number[] = []; data: number[] = []; col: number[] = []; col2: number[] = [];
  get n() { return this.pos.length / 3; }
}

export class Crowd {
  readonly group = new THREE.Group();
  readonly material: THREE.MeshLambertMaterial;
  fans = 0;
  flags = 0;
  /** triangles if every chunk were drawn at each level (near / mid / far) */
  trianglesAll: number[] = [0, 0, 0, 0];
  chunks: Chunk[] = [];
  private allFlags = new Inst();
  private flagMesh: THREE.Mesh | null = null;
  private uTime = { value: 0 };
  private uCar = { value: new THREE.Vector4(0, -1e5, 0, 0.15) };
  private last = new THREE.Vector3();
  private speed = 0;
  private haveLast = false;
  private lodScale = 1;
  private time = 0;
  private geos: THREE.BufferGeometry[];
  private flagGeo: THREE.BufferGeometry;
  private tri: number[];
  private flagTris: number;

  constructor(stands: StandRec[], private hf: Pick<Heightfield, "heightAt">, private career = false) {
    this.group.name = 'crowd';
    const mat = new THREE.MeshLambertMaterial();
    mat.name = 'crowd';
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = this.uTime;
      sh.uniforms.uCar = this.uCar;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\n' + VERT_PRE)
        .replace('#include <beginnormal_vertex>', VERT_BEGIN)
        .replace('#include <begin_vertex>', 'vec3 transformed = fanP;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vFanCol;')
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= vFanCol;');
    };
    if (career) mat.defines = { CAREER_FANS: 1 };
    mat.customProgramCacheKey = () => career ? 'career-fans-1' : 'redline-crowd-2';
    this.material = mat;

    const bases = [career ? spectator(true) : figure(0), career ? spectator(false) : figure(1), figure(2), figure(3)];
    this.tri = [bases[0].tris, bases[1].tris, bases[2].tris, bases[3].tris];
    this.geos = bases.map((b) => { const g = new THREE.BufferGeometry(); for (const [k, v] of Object.entries(b.attrs())) g.setAttribute(k, v); return g; });
    bases.forEach((b, i) => { if (b.indices.length) this.geos[i].setIndex(b.indices); });
    const fb = flagFigure();
    this.flagTris = fb.tris;
    this.flagGeo = new THREE.BufferGeometry();
    for (const [k, v] of Object.entries(fb.attrs())) this.flagGeo.setAttribute(k, v);

    stands.forEach((st, si) => this.addStand(st, si));
    // every flag of the circuit in one draw (a few hundred, 82 triangles each; a draw call costs more than they do)
    this.flags = this.allFlags.n;
    if (this.flags) {
      const m = this.makeMesh(this.flagGeo, this.allFlags, 'crowd-flags');
      m.geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
      this.flagMesh = m.mesh;
      this.group.add(m.mesh);
    }
    for (let l = 0; l < 4; l++) this.trianglesAll[l] = this.fans * this.tri[l];
  }

  private makeMesh(base: THREE.BufferGeometry, inst: Inst, name: string, shared?: THREE.InstancedBufferAttribute[]) {
    const g = new THREE.InstancedBufferGeometry();
    if (base.index) g.setIndex(base.index);
    for (const k of ['position', 'normal', 'aPart']) g.setAttribute(k, base.getAttribute(k));
    const a = shared ?? [
      new THREE.InstancedBufferAttribute(new Float32Array(inst.pos), 3),
      new THREE.InstancedBufferAttribute(new Float32Array(inst.data), 4),
      new THREE.InstancedBufferAttribute(new Uint8Array(inst.col), 4, true),
      new THREE.InstancedBufferAttribute(new Uint8Array(inst.col2), 4, true),
    ];
    g.setAttribute('iPos', a[0]); g.setAttribute('iData', a[1]); g.setAttribute('iCol', a[2]); g.setAttribute('iCol2', a[3]);
    g.instanceCount = inst.n;
    const mesh = new THREE.Mesh(g, this.material);
    mesh.name = name;
    mesh.matrixAutoUpdate = false;
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    return { mesh, attrs: a, geo: g };
  }

  private addStand(st: StandRec, si: number) {
    const R = rng(Math.floor(st.seed * 1e6) + si * 7919 + 13);
    const base = this.career ? .60 + R() * .26 : 0.66 + R() * 0.2;
    const nSeat = Math.max(1, Math.floor((st.a1 - st.a0 - 1.2) / SEAT));
    const nChunk = Math.max(1, Math.ceil((st.a1 - st.a0) / CHUNK_LEN));
    const chunks: Inst[] = Array.from({ length: nChunk }, () => new Inst());
    const flags = this.allFlags;
    const aisleOff = R() * AISLE_EVERY;
    const noiseSeed = Math.floor(R() * 1e5);
    const shirtTotal = SHIRTS.reduce((s, c) => s + c[1], 0);
    const pick = <T,>(items: [T, number][], total: number, r: number): T => { let x = r * total; for (const [v, w] of items) { if ((x -= w) < 0) return v; } return items[0][0]; };
    const yawF = Math.atan2(st.fx, st.fz);
    // a "supporter" cluster: neighbours often wear the same colours
    for (let r = 0; r < st.rows; r++) {
      const dB = st.d1 - (r + 1) * st.rd;
      // Career steps are centred slabs; the next riser acts as the seat back.
      const d = dB + (this.career ? -.098 : .3), y = st.yFront + r * st.rise + (this.career ? .24 : 0);
      const back = r / Math.max(1, st.rows - 1);
      for (let i = 0; i < nSeat; i++) {
        const a = st.a0 + 0.6 + (i + 0.5) * SEAT + (R() - 0.5) * 0.05;
        if (((a - st.a0 + aisleOff) % AISLE_EVERY) < AISLE_W) continue;
        const wx = st.ux * a + st.fx * d, wz = st.uz * a + st.fz * d;
        if (this.hf.heightAt(wx, wz) > y + 0.25) continue;      // the hill has swallowed this seat
        const clump = vnoise(a / 7, r / 3, noiseSeed), fine = vnoise(a / 1.7, r / 1.3, noiseSeed + 5);
        const occ = THREE.MathUtils.clamp(base + (clump - 0.5) * 0.5 + (fine - 0.5) * (this.career ? .64 : .25) - back * 0.04, 0.05, 0.97);
        if (R() > occ) continue;
        const ci = Math.min(nChunk - 1, Math.floor((a - st.a0) / CHUNK_LEN));
        const I = chunks[ci];
        const rnd = R(), phase = R();
        let trait = 0;
        const t = R();
        if (r <= 1 && t < (r === 0 ? 0.45 : 0.08)) trait = 1;
        else if (t > 0.985 && (!this.career || r < st.rows - 2)) trait = 3;
        else if (t > 0.955) trait = 2;
        I.pos.push(wx, y, wz);
        I.data.push(yawF + (R() - 0.5) * 0.5, phase, rnd, trait === 3 ? 0 : trait);
        // colours: a clump shares a shirt colour with some probability
        const cluster = vnoise(a / 4.5, r / 2.2, noiseSeed + 11);
        const ccol = SHIRTS[Math.floor(cluster * SHIRTS.length) % SHIRTS.length][0];
        const shirt = R() < 0.35 ? ccol : pick(SHIRTS, shirtTotal, R());
        const o = I.col.length;
        I.col.push(0, 0, 0, 0); I.col2.push(0, 0, 0, 0);
        const u8 = new Uint8Array(4);
        packRgb(u8, 0, shirt);
        if (this.career) {
          const grey = (u8[0] + 2*u8[1] + u8[2]) / 4;
          const dye = .79 + .21 * R();
          for (let k=0;k<3;k++) u8[k] = (.80 * u8[k] + .20 * grey) * dye;
        }
        I.col[o] = u8[0]; I.col[o + 1] = u8[1]; I.col[o + 2] = u8[2];
        I.col[o + 3] = Math.floor(R() * 4) * 64 + 20;
        const hat = R() < 0.28 ? shirt : HAIR[Math.floor(R() * HAIR.length)];
        packRgb(u8, 0, hat);
        I.col2[o] = u8[0]; I.col2[o + 1] = u8[1]; I.col2[o + 2] = u8[2];
        I.col2[o + 3] = Math.floor(Math.pow(R(), 0.8) * 5) * 51 + 25;
        if (trait === 3) {
          flags.pos.push(wx, y, wz); flags.data.push(yawF + (R() - 0.5) * 0.3, phase, rnd, 3);
          const fa = FLAGS[Math.floor(R() * FLAGS.length)];
          let fb = FLAGS[Math.floor(R() * FLAGS.length)]; if (fb === fa) fb = 0xf2f2f2;
          const o2 = flags.col.length; flags.col.push(0, 0, 0, 255); flags.col2.push(0, 0, 0, 255);
          const u = new Uint8Array(4);
          packRgb(u, 0, fa); flags.col[o2] = u[0]; flags.col[o2 + 1] = u[1]; flags.col[o2 + 2] = u[2];
          packRgb(u, 0, fb); flags.col2[o2] = u[0]; flags.col2[o2 + 1] = u[1]; flags.col2[o2 + 2] = u[2];
          I.data[I.data.length - 1] = 3;       // the holder's arms go up too
        }
      }
    }
    for (let ci = 0; ci < nChunk; ci++) {
      const I = chunks[ci];
      if (!I.n) continue;
      const box = new THREE.Box3();
      for (let k = 0; k < I.pos.length; k += 3) box.expandByPoint(tmpV.set(I.pos[k], I.pos[k + 1], I.pos[k + 2]));
      box.min.addScalar(-1.2).y -= 0.2; box.max.addScalar(1.2).y += 3.2;
      const sphere = box.getBoundingSphere(new THREE.Sphere());
      let shared: THREE.InstancedBufferAttribute[] | undefined;
      const meshes = [0, 1, 2, 3].map((l) => {
        const m = this.makeMesh(this.geos[l], I, `crowd-${si}-${ci}-L${l}`, shared);
        shared = m.attrs;
        m.geo.boundingSphere = sphere.clone();
        m.mesh.visible = l === 3;
        m.mesh.receiveShadow = l < 2;            // far figures skip the shadow lookups (a second program, compiled with the first)
        this.group.add(m.mesh);
        return m.mesh;
      }) as unknown as Chunk["meshes"];
      this.chunks.push({ meshes, box, count: I.n });
      this.fans += I.n;
    }
  }

  /** quality: how far the detailed figures reach (low .6, medium .8, high 1) */
  setDetail(scale: number) { this.lodScale = scale; }

  /** the compile pass needs every program's meshes visible once; restore with `setVisible(false)` afterwards via update */
  showAll(on: boolean) {
    if (on) for (const c of this.chunks) c.meshes[0].visible = c.meshes[1].visible = c.meshes[2].visible = c.meshes[3].visible = true;
    if (this.flagMesh) this.flagMesh.visible = true;
  }

  update(dt: number, camera: THREE.Camera, focus: THREE.Vector3) {
    this.time += Math.min(dt, 0.1);
    this.uTime.value = this.time;
    if (dt > 0) {
      const v = this.haveLast ? Math.min(120, focus.distanceTo(this.last) / dt) : 0;
      this.speed += (v - this.speed) * Math.min(1, dt * 2.5);
      this.last.copy(focus); this.haveLast = true;
    }
    const sp = this.speed;
    this.uCar.value.set(focus.x, focus.y, focus.z, 0.12 + 0.88 * THREE.MathUtils.smoothstep(sp, 8, 36));
    const cp = camera.position, k = this.lodScale;
    const l0 = (this.career ? 17 : 24) * k, l1 = (this.career ? 57 : 70) * k, l2 = 150 * k, far = 480;
    for (const c of this.chunks) {
      const d = c.box.distanceToPoint(cp);
      const l = d < l0 ? 0 : d < l1 ? 1 : d < l2 ? 2 : d < far ? 3 : -1;
      for (let i = 0; i < 4; i++) c.meshes[i].visible = i === l;
    }
  }

  get triangleStats() {
    return { fans: this.fans, flags: this.flags, chunks: this.chunks.length, perFan: this.tri, flagTris: this.flagTris, ifAll: this.trianglesAll };
  }
}

const tmpV = new THREE.Vector3();
