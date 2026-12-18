import * as THREE from 'three';
import { PALETTE } from '../../core/palette';
import type { Heightfield, Landcover, RoadRec } from './data';
import { NOISE_GLSL } from './glsl';

/*
 * Public roads draped on the full-resolution terrain triangles (+12 cm, polygon offset), resampled
 * every <= 4 m with three vertices across so they follow the surface. White edge lines on roads
 * >= 6 m, dashed centre line on >= 6.5 m. Anything inside the circuit corridor is skipped (the
 * track module owns that ground). Merged per 1 km chunk.
 */

const CHUNK = 1024;
const STEP = 4;
const LIFT = 0.12;

const ROAD_VERT_PRE = /* glsl */ `
attribute vec3 rd;   // along (m), across (-1..1), width (m)
varying vec3 vRd;
varying vec2 vRw;
`;
const ROAD_FRAG_PRE = /* glsl */ `
uniform sampler2D uNoise;
varying vec3 vRd;
varying vec2 vRw;
${NOISE_GLSL}
float rPulse( float x, float a, float b ) {
	float w = max( fwidth( x ), 1e-4 );
	return clamp( ( x - a ) / w + 0.5, 0.0, 1.0 ) - clamp( ( x - b ) / w + 0.5, 0.0, 1.0 );
}
`;
const ROAD_SHADE = /* glsl */ `
vec4 rn = texture2D( uNoise, vRw * ( 1.0 / 9.0 ) );
vec4 rf = texture2D( uNoise, vRw * ( 1.0 / 1.3 ) );
float rHalf = vRd.z * 0.5;
float rT = vRd.y * rHalf;              // meters from the centre
vec3 rAsph = diffuse * ( 0.82 + 0.3 * rn.r ) * ( 0.9 + 0.2 * rf.a );
// darker rWheel tracks, lighter worn crown
float rWheel = rPulse( abs( rT ), rHalf * 0.25, rHalf * 0.6 );
rAsph *= 1.0 - 0.08 * rWheel;
float rLines = 0.0;
if ( vRd.z >= 5.9 ) rLines += rPulse( abs( rT ), rHalf - 0.42, rHalf - 0.3 );
if ( vRd.z >= 6.4 ) rLines += rPulse( rT, - 0.06, 0.06 ) * step( fract( vRd.x / 9.0 ), 0.33 );
rLines *= 0.85 + 0.15 * rf.r;
// grass creeping in at the edges
float rEdge = smoothstep( rHalf - 0.25, rHalf, abs( rT ) + ( rn.a - 0.5 ) * 0.4 );
vec3 rCol = mix( rAsph, vec3( 0.62, 0.62, 0.6 ), clamp( rLines, 0.0, 1.0 ) );
rCol = mix( rCol, uVerge * ( 0.85 + 0.3 * rn.g ), rEdge * 0.7 );
diffuseColor.rgb = rCol;
`;

export class Roads {
  readonly group = new THREE.Group();
  readonly material: THREE.MeshStandardMaterial;
  triangles = 0;

  constructor(roads: RoadRec[], hf: Heightfield, lc: Landcover, noise: THREE.Texture) {
    this.group.name = 'roads';
    this.material = new THREE.MeshStandardMaterial({
      color: new THREE.Color(PALETTE.asphalt), roughness: 0.9, metalness: 0,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
    });
    this.material.name = 'roads';
    const verge = new THREE.Color(PALETTE.grass);
    this.material.onBeforeCompile = (sh) => {
      sh.uniforms.uNoise = { value: noise };
      sh.uniforms.uVerge = { value: verge };
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\n' + ROAD_VERT_PRE)
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRd = rd;\nvRw = ( modelMatrix * vec4( position, 1.0 ) ).xz;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform vec3 uVerge;\n' + ROAD_FRAG_PRE)
        .replace('#include <map_fragment>', ROAD_SHADE);
    };
    this.material.customProgramCacheKey = () => 'redline-roads-1';

    const buckets = new Map<number, { pos: number[]; rd: number[]; idx: number[] }>();
    const bucket = (x: number, z: number) => {
      const key = Math.floor((x - hf.x0) / CHUNK) * 1000 + Math.floor((z - hf.z0) / CHUNK);
      let b = buckets.get(key);
      if (!b) { b = { pos: [], rd: [], idx: [] }; buckets.set(key, b); }
      return b;
    };

    roads.forEach((road, ri) => {
      if (!road.p || road.p.length < 2) return;
      const w = road.w;
      const lift = LIFT + (ri % 4) * 0.012;
      // resample
      const pts: [number, number, number][] = []; // x, z, along
      let along = 0;
      for (let i = 0; i < road.p.length - 1; i++) {
        const [x1, z1] = road.p[i], [x2, z2] = road.p[i + 1];
        const len = Math.hypot(x2 - x1, z2 - z1);
        const n = Math.max(1, Math.ceil(len / STEP));
        for (let k = 0; k < n; k++) pts.push([x1 + ((x2 - x1) * k) / n, z1 + ((z2 - z1) * k) / n, along + (len * k) / n]);
        along += len;
      }
      const last = road.p[road.p.length - 1];
      pts.push([last[0], last[1], along]);
      // runs outside the circuit corridor (A = metres beyond the barrier / 2)
      let run: [number, number, number][] = [];
      const flush = () => {
        if (run.length >= 2) this.addRun(bucket(run[0][0], run[0][1]), run, w, hf, lift);
        run = [];
      };
      for (const p of pts) {
        const ok = lc.get(p[0], p[1], 3, 255) >= 3 && p[0] > hf.x0 && p[1] > hf.z0 && p[0] < hf.x0 + hf.width && p[1] < hf.z0 + hf.depth;
        if (ok) run.push(p); else flush();
      }
      flush();
    });

    for (const [key, b] of buckets) {
      if (!b.idx.length) continue;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
      g.setAttribute('rd', new THREE.Float32BufferAttribute(b.rd, 3));
      g.setIndex(b.idx);
      g.computeVertexNormals();
      g.computeBoundingSphere();
      const mesh = new THREE.Mesh(g, this.material);
      mesh.name = `roads-${key}`;
      mesh.receiveShadow = true;
      mesh.castShadow = false;
      mesh.matrixAutoUpdate = false;
      this.triangles += b.idx.length / 3;
      this.group.add(mesh);
    }
  }

  private addRun(b: { pos: number[]; rd: number[]; idx: number[] }, run: [number, number, number][], w: number, hf: Heightfield, lift: number) {
    const base = b.pos.length / 3;
    const n = run.length;
    for (let i = 0; i < n; i++) {
      const a = run[Math.max(0, i - 1)], c = run[Math.min(n - 1, i + 1)];
      let tx = c[0] - a[0], tz = c[1] - a[1];
      const l = Math.hypot(tx, tz) || 1;
      tx /= l; tz /= l;
      const rx = -tz, rz = tx; // right-hand normal in x/z
      const [x, z, s] = run[i];
      for (let k = -1; k <= 1; k++) {
        const px = x + rx * (w * 0.5) * k, pz = z + rz * (w * 0.5) * k;
        b.pos.push(px, hf.surfaceAt(px, pz) + lift, pz);
        b.rd.push(s, k, w);
      }
    }
    for (let i = 0; i < n - 1; i++) {
      for (let k = 0; k < 2; k++) {
        const a = base + i * 3 + k, bb = a + 1, c = a + 3, d = c + 1;
        b.idx.push(a, bb, c, bb, d, c); // counter-clockwise seen from above

      }
    }
  }
}
