import * as T from 'three';
import type { Heat } from '/src/career/sim.ts';

const MAX = 420;
type Bit = { p: T.Vector3; v: T.Vector3; life: number; age: number; size: number; grow: number; color: T.Color; alpha: number; streak: boolean };

/** Tyre smoke, dust, gravel and titanium sparks in one draw, and rubber laid by the player. */
export function effects(scene: T.Scene, h: Heat, level: number) {
  const quad = new T.PlaneGeometry(), g = new T.InstancedBufferGeometry();
  g.index = quad.index; g.setAttribute('position', quad.getAttribute('position')); g.setAttribute('uv', quad.getAttribute('uv'));
  const at = new T.InstancedBufferAttribute(new Float32Array(MAX * 4), 4), tint = new T.InstancedBufferAttribute(new Float32Array(MAX * 4), 4), run = new T.InstancedBufferAttribute(new Float32Array(MAX * 4), 4);
  for (const a of [at, tint, run]) a.setUsage(T.DynamicDrawUsage);
  g.setAttribute('at', at); g.setAttribute('tint', tint); g.setAttribute('run', run);
  const mat = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
    vertexShader: `attribute vec4 at,tint,run; varying vec4 c; varying vec2 q; varying float hot,seed;
      void main(){ q=uv*2.-1.; c=tint; hot=run.w; seed=fract(at.x*3.1+at.z*1.7);
        vec4 m=modelViewMatrix*vec4(at.xyz,1.);
        if(run.w>.5){ vec3 d=(modelViewMatrix*vec4(run.xyz,0.)).xyz; vec2 dir=normalize(d.xy+1e-5); m.xyz+=d*uv.y*.022; m.xy+=vec2(-dir.y,dir.x)*position.x*at.w; }
        else { float a=seed*6.28+at.w; m.xy+=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy*at.w; }
        gl_Position=projectionMatrix*m; }`,
    fragmentShader: `varying vec4 c; varying vec2 q; varying float hot,seed;
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 h=fract(sin(vec4(dot(i,vec2(12.9,78.2)),dot(i+vec2(1,0),vec2(12.9,78.2)),dot(i+vec2(0,1),vec2(12.9,78.2)),dot(i+1.,vec2(12.9,78.2))))*43758.5);return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);}
      void main(){ if(hot>.5){gl_FragColor=vec4(c.rgb*(1.-abs(q.x)),0.)*c.a;return;}
        float d=max(0.,1.-dot(q,q)); float a=c.a*d*d*(.35+1.1*n(q*2.3+seed*40.)); gl_FragColor=vec4(c.rgb*(.8+.25*q.y)*a,a); }`,
  });
  const mesh = new T.Mesh(g, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;
  scene.add(mesh);
  const bits: Bit[] = [], white = new T.Color(0.62, 0.63, 0.65).multiplyScalar(level), dust = new T.Color(0.5, 0.42, 0.29).multiplyScalar(level), turf = new T.Color(0.2, 0.19, 0.11).multiplyScalar(level), fire = new T.Color(11, 4.6, 1.1);
  function emit(p: T.Vector3, v: T.Vector3, size: number, grow: number, life: number, color: T.Color, alpha: number, streak = false) {
    if (bits.length >= MAX) bits.shift();
    bits.push({ p: p.clone(), v: v.clone(), life, age: 0, size, grow, color, alpha, streak });
  }

  // ---------------------------------------------------------------- rubber on the road
  const SEG = 900, skid = new Float32Array(SEG * 12), dark = new Float32Array(SEG * 4), index: number[] = [];
  for (let i = 0; i < SEG; i++) index.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2);
  const sg = new T.BufferGeometry(), sp = new T.BufferAttribute(skid, 3), sd = new T.BufferAttribute(dark, 1);
  sg.setAttribute('position', sp); sg.setAttribute('dark', sd); sg.setIndex(index);
  const marks = new T.Mesh(sg, new T.ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
    vertexShader: 'attribute float dark; varying float k; void main(){k=dark;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying float k; void main(){gl_FragColor=vec4(.012,.012,.013,k);}',
  }));
  marks.frustumCulled = false; marks.renderOrder = 1;
  scene.add(marks);
  let head = 0;
  const last: (T.Vector3 | null)[] = [null, null];
  const v = new T.Vector3(), q = new T.Vector3();
  const kart = !h.k, half = kart ? 0.46 : 0.78, rear = kart ? 0.62 : 1.7;

  return (dt: number, near: T.Vector3) => {
    if (dt > 0) for (const r of h.field) {
      if (r.done || r.v < 4) continue;
      const mine = r === h.you, { p, a } = h.road.at(r.s, r.t);
      if (p.distanceToSquared(near) > 150 ** 2) continue;
      const out = Math.abs(r.t) > h.road.w + 0.9 && !r.lane, trap = out && h.road.trap === 1 && !h.road.street;
      const slide = mine ? h.slide : r.spin > 0 ? 1 : r.slip === 2 ? 0.7 : 0;
      const locked = !mine && r.slip === 2;
      const yaw = a + (mine ? h.heading : r.yaw), c = Math.cos(yaw), s = Math.sin(yaw);
      const mark = !h.wet && slide > 0.35, hard = !h.wet && slide > 0.55;
      if ((hard || out) && Math.random() < dt * 60) for (const side of [-1, 1]) {
        const x = locked ? rear * 0.9 : -rear;
        q.set(p.x + c * x - s * half * side, p.y + 0.12, p.z + s * x + c * half * side);
        v.set(c * r.v * 0.12 + (Math.random() - 0.5) * 2, 0.7 + Math.random() * 1.2, s * r.v * 0.12 + (Math.random() - 0.5) * 2);
        if (out) emit(q, v, 0.5, trap ? 3.4 : 2, trap ? 1.5 : 0.9, trap ? dust : turf, h.wet ? 0.12 : trap ? 0.4 : 0.2);
        else emit(q, v, 0.35, 2.6, 0.9 + slide * 0.7, white, 0.03 + 0.15 * slide);
      }
      // floor strikes: heavy aero load over a dip, or running wide over a kerb
      if (h.k > 1 && !h.wet && r.v > 58 && !out) {
        const i = h.road.index(r.s), hit = h.road.crest[i] * r.v * r.v * 0.09 + (Math.abs(r.t) > h.road.w ? 0.5 : 0) + (r.v - 74) * 0.02;
        if (Math.random() < hit * dt * 26) for (let k = 0; k < 5; k++) {
          q.set(p.x - c * rear * 0.6 + (Math.random() - 0.5) * 0.7, p.y + 0.05, p.z - s * rear * 0.6 + (Math.random() - 0.5) * 0.7);
          v.set(c * r.v * 0.62 + (Math.random() - 0.5) * 6, 1.5 + Math.random() * 4, s * r.v * 0.62 + (Math.random() - 0.5) * 6);
          emit(q, v, 0.018, 0, 0.25 + Math.random() * 0.4, fire, 1, true);
        }
      }
      if (mine) for (const j of [0, 1]) {
        const on = mark && !out, side = j ? 1 : -1;
        const here = on ? new T.Vector3(p.x - c * rear - s * half * side, p.y + 0.022, p.z - s * rear + c * half * side) : null, was = last[j];
        if (here && was && here.distanceTo(was) < 0.45) continue;
        if (here && was && here.distanceTo(was) < 5) {
          const wide = kart ? 0.09 : 0.17, nx = -s * wide, nz = c * wide, k = head * 12;
          skid.set([was.x - nx, was.y, was.z - nz, was.x + nx, was.y, was.z + nz, here.x - nx, here.y, here.z - nz, here.x + nx, here.y, here.z + nz], k);
          dark.fill(Math.min(0.62, 0.2 + slide * 0.45), head * 4, head * 4 + 4);
          head = (head + 1) % SEG;
          sp.needsUpdate = sd.needsUpdate = true;
        }
        last[j] = here;
      }
    }
    let n = 0;
    for (let i = bits.length - 1; i >= 0; i--) {
      const b = bits[i];
      b.age += dt;
      if (b.age > b.life) { bits.splice(i, 1); continue; }
      b.p.addScaledVector(b.v, dt);
      if (b.streak) { b.v.y -= 9.8 * dt; if (b.v.y < 0 && b.p.y < near.y - 0.2) b.v.y *= -0.4; } else b.v.multiplyScalar(Math.exp(-dt * 1.8));
      const f = b.age / b.life;
      at.setXYZW(n, b.p.x, b.p.y, b.p.z, b.size + b.grow * Math.sqrt(f));
      tint.setXYZW(n, b.color.r, b.color.g, b.color.b, b.alpha * (1 - f) * Math.min(1, b.age * 14));
      run.setXYZW(n++, b.v.x, b.v.y, b.v.z, b.streak ? 1 : 0);
    }
    g.instanceCount = n;
    at.needsUpdate = tint.needsUpdate = run.needsUpdate = true;
  };
}
