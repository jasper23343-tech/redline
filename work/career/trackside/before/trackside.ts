import * as T from 'three';
import { Crowd } from '/src/world/env/Crowd';
import type { StandRec } from '/src/world/env/Buildings';
import type { Heat } from '/src/career/sim';
import { wrap } from '/src/career/road';
import { classes, colors, tracks } from '/src/career/state';
import { fbm, noise2, type Ground } from './ground';
import { GLASS, GLOW, Kit, PLAIN, SIGNAL, WINDOWS, sign } from './kit';
import type { Look } from '/src/career/scene/looks';

const brands: [string, string, string][] = [
  ['HELIOMAR', '#0d3b66', '#f4d35e'], ['KORVANT', '#111418', '#ff4b2b'], ['ASTRAVIA', '#e8ecef', '#1b2a8a'], ['PELMARK', '#0b6e4f', '#ffffff'],
  ['ZEPHYLO', '#ff6b1a', '#14171b'], ['NOVERRA', '#5b1fa6', '#ffffff'], ['TRIVANT', '#f2f2ee', '#c4161c'], ['OSTERLYN', '#00869e', '#ffffff'],
];

export function trackside(h: Heat, land: Ground, look: Look, id: string, taken: { x: number; z: number; r: number }[] = []) {
  const rd = h.road, w = rd.w, n = rd.n, kart = rd.kart, kit = new Kit(look.night), group = new T.Group();
  let seed = [...id].reduce((a, c) => (31 * a + c.charCodeAt(0)) % 2147483647, 17);
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const point = (s: number, t: number, up = 0) => { const { p, a } = rd.at(s, t); p.y += up; return { p, a }; };
  const wallAt = (s: number, side: number) => rd.sample(rd.wall[side < 0 ? 0 : 1], s);
  const garages = (s: number, side: number) => side > 0 && (wrap(s + 52, rd.L) < 98);
  const free = (x: number, z: number, r: number) => land.near.clear(x, z, r + 6) > r && !taken.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + r);

  // ------------------------------------------------------------------ grandstands
  const records: StandRec[] = [], fenced = new Uint8Array(n);
  const fence = (s: number, reach: number) => { for (let k = -reach; k <= reach; k += rd.step) fenced[rd.index(s + k)] = 1; };
  function stand(p: T.Vector3, a: number, side: number, length: number, rows: number, roof: boolean, color: number) {
    // local z points away from the road
    const { box, beam } = kit.frame(p, a);
    const depth = 0.95, rise = 0.52, y0 = 1.5, back = side * (rows * depth + 1.2), top = y0 + rows * rise;
    box(0, y0 / 2 - 1.2, side * 0.35, length, y0 + 2.4, 0.5, 0x6f757b);
    box(0, y0 + 0.15, side * 0.12, length, 0.55, 0.06, color);
    for (let j = 0; j < rows; j++) {
      const z = side * (1.1 + j * depth), y = y0 + j * rise;
      box(0, y / 2 - 1, z, length, y + 2, depth, 0x74787c);
      if (j) box(0, y + 0.2, z + side * 0.3, length - 0.6, 0.34, 0.09, (j >> 1) % 2 ? color : 0x3b4650);
    }
    box(0, top / 2 - 0.6, back, length, top + 2.4, 0.3, 0x59616a);
    for (const x of [-length / 2, length / 2]) box(x, top / 2 - 0.9, back / 2, 0.24, top + 0.4, Math.abs(back) - 0.4, 0x5d646c);
    if (roof) {
      const high = top + 3.3;
      for (let x = -length / 2 + 1; x <= length / 2 - 0.9; x += 9) {
        box(x, high / 2, back, 0.3, high, 0.3, 0x8b9299);
        beam([x, high, back], [x, high + 0.9, side * 0.6], 0.28, 0x8b9299);
      }
      kit.frame(p, a).box(0, high + 0.6, back / 2 + side * 0.2, length + 1, 0.16, Math.abs(back) + 1.4, 0xd9dde0, PLAIN,
        new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), side * -0.075));
      box(0, high + 0.92, -side * 0.5, length + 1, 0.62, 0.14, color);
    }
    const ux = Math.cos(a), uz = Math.sin(a), fx = uz * side, fz = -ux * side, mid = p.x * ux + p.z * uz;
    records.push({ ux, uz, fx, fz, a0: mid - length / 2 + 0.2, a1: mid + length / 2 - 0.2, d1: p.x * fx + p.z * fz - 0.62 + depth * 0.02, yFront: p.y + y0, rise, rd: depth, rows, seed: random() });
    for (let x = -length / 2; x <= length / 2; x += 8) {
      const q = new T.Vector3(x, 0, back / 2).applyMatrix4(new T.Matrix4().makeRotationY(-a).setPosition(p));
      taken.push({ x: q.x, z: q.z, r: Math.abs(back) / 2 + 3 });
    }
  }
  const accent = Number(colors[(h.c.round * 3) % 11].replace('#', '0x'));
  if (kart) for (const s of [-22, 5]) { const { p, a } = point(s, -wallAt(s, -1) - 1.4); stand(p, a, -1, 24, 6, true, accent); }
  else for (let s = -99; s <= 82; s += 30.2) { const { p, a } = point(s, -wallAt(s, -1) - 2); stand(p, a, -1, 30, 14, true, accent); }
  fence(0, kart ? 40 : 120);
  const drops = h.bends.map((b) => ({ ...b, drop: rd.sample(h.plan.ideal, b.entry) - b.speed })).sort((a, b) => b.drop - a.drop);
  let built = 0;
  for (const b of drops) {
    if (built >= (kart ? 3 : rd.street ? 9 : 8)) break;
    const length = kart ? 16 : rd.street ? 24 : 42, rows = kart ? 5 : rd.street ? 11 : 15, deep = rows * 0.95 + 3;
    place: for (const at of [b.s + 12, b.s, b.entry + 30, b.entry + 70, b.s + 45])
      for (const side of [-b.dir, b.dir]) {
        if (rd.inPits(at)) continue;
        const { p, a } = point(at, side * (wallAt(at, side) + (kart ? 2 : 3.4)), 0.2);
        const m = new T.Matrix4().makeRotationY(-a).setPosition(p), v = new T.Vector3();
        let ok = true;
        for (const [x, z] of [[-0.5, 0], [0, 0], [0.5, 0], [-0.5, 1], [0, 1], [0.5, 1], [-0.25, 0], [0.25, 0]]) {
          v.set(x * length, 0, side * z * deep).applyMatrix4(m);
          if (land.near.clear(v.x, v.z, 12) < 1.2 || taken.some((o) => Math.hypot(o.x - v.x, o.z - v.z) < o.r)) ok = false;
        }
        if (!ok) continue;
        stand(p, a, side, length, rows, !kart && random() > 0.45, [accent, 0x2b5ea7, 0xb6342c, 0x2d7d55][built % 4]);
        fence(at, length / 2 + 18);
        built++;
        break place;
      }
  }

  // ------------------------------------------------------------------ pit building, open garages facing the road
  if (kart) {
    const { p, a } = point(-6, w + 4.6), { box, beam } = kit.frame(p, a);
    box(0, 0.06, 3, 104, 0.12, 7.6, 0x8a8d8e);
    for (let i = 0; i < 11; i++) {
      const x = (i - 5) * 9 + 0, color = Number(colors[i].replace('#', '0x'));
      for (const q of [-4.1, 4.1]) for (const z of [0.2, 5.6]) box(x + q, 1.35, z, 0.09, 2.7, 0.09, 0xb9bec2);
      beam([x, 2.62, 0], [x, 3.7, 2.9], 0.07, color, 8.6);
      beam([x, 3.7, 2.9], [x, 2.62, 5.8], 0.07, 0xe7e9ea, 8.6);
      box(x, 0.62, 4.6, 5.4, 0.9, 0.7, 0x2b3036);
      box(x - 2.4, 0.5, 2.4, 1.5, 0.75, 0.9, color);
    }
    box(0, 2.1, 9.5, 90, 4.2, 4.6, 0xb7bab8); box(0, 4.35, 9.2, 92, 0.24, 6.2, 0x3b4147); box(0, 2.3, 7.16, 88, 1.3, 0.05, 0, GLASS);
  } else for (let i = -6; i <= 4; i++) {
    const s = i * 9 + 4, { p, a } = point(s, w + 4.1), { box } = kit.frame(p, a);
    const color = Number(colors[(i + 6) % 11].replace('#', '0x'));
    // garage: side walls, floor, back wall, light strips
    box(0, 0.03, 5, 9, 0.06, 10, 0x7f8486);
    for (const x of [-4.42, 4.42]) box(x, 2.1, 5, 0.18, 4.2, 10, 0xdfe2e4);
    box(0, 2.1, 9.9, 9, 4.2, 0.2, 0x2a3036); box(0, 2.6, 9.76, 7.4, 1.5, 0.06, color);
    for (const x of [-2.2, 2.2]) box(x, 3.98, 4.6, 0.22, 0.05, 7.4, 0xf3f7ff, GLOW);
    box(-3.4, 0.6, 8.6, 1.5, 1.1, 0.7, color); box(3.3, 0.8, 8.7, 1.3, 1.5, 0.6, 0x30363d); box(3.5, 0.52, 2.2, 0.7, 0.95, 1.6, 0x24292e);
    for (const z of [6.2, 7]) box(-3.5, 0.36, z, 0.7, 0.68, 0.66, 0x15171a);
    box(0, 4.55, 5, 9, 0.7, 10, 0x30363c); box(0, 4.42, -0.06, 9, 0.72, 0.22, 0x14181d); box(0, 4.02, -0.05, 8.7, 0.07, 0.2, color);
    // hospitality floor behind glass, cantilevered roof
    box(0, 6.5, 5.6, 9, 3.2, 8.4, 0x9aa1a6); box(0, 6.5, 1.32, 8.9, 2.9, 0.1, 0, GLASS);
    box(0, 5.35, 0.5, 9, 0.08, 1.9, 0xc9cdd0); box(0, 5.75, -0.38, 9, 0.5, 0.05, 0x39424a, GLASS);
    box(0, 8.3, 3.6, 9, 0.26, 12.4, 0xe4e6e7); box(0, 8.3, -2.62, 9, 0.34, 0.12, accent);
  }
  if (!kart) for (let s = -46; s <= 40; s += 8.6) { const { p } = point(s, w + 9); taken.push({ x: p.x, z: p.z, r: 11 }); }
  else for (let s = -56; s <= 44; s += 9) { const { p } = point(s, w + 9); taken.push({ x: p.x, z: p.z, r: 8 }); }

  // ------------------------------------------------------------------ gantry, arches, boards, posts, lamps
  {
    const { p, a } = point(0, 0), { box, beam } = kit.frame(p, a), W = w + 3.6, y = kart ? 4.4 : 6.6;
    for (const z of [-W, W]) for (const x of [-0.5, 0.5]) box(x, y / 2 + 0.6, z, 0.16, y + 1.2, 0.16, 0x30363d);
    for (const x of [-0.5, 0.5]) for (const q of [0, 1.2]) box(x, y + q, 0, 0.13, 0.13, W * 2, 0x30363d);
    for (let z = -W; z < W - 0.5; z += 1.2) beam([-0.5, y, z], [-0.5, y + 1.2, z + 1.2], 0.07, 0x4a525a);
    box(-0.62, y - 0.42, 0, 0.3, 0.62, kart ? 2.7 : 4.2, 0x101317);
  }
  const place = venueName(id);
  const banner = sign(2048, 160, (c) => {
    c.fillStyle = '#0f1318'; c.fillRect(0, 0, 2048, 160);
    c.fillStyle = '#' + accent.toString(16).padStart(6, '0');
    for (let i = 0; i < 6; i++) for (const x of [i * 62, 2048 - i * 62]) { c.beginPath(); c.moveTo(x, 160); c.lineTo(x + 46, 0); c.lineTo(x + 80, 0); c.lineTo(x + 34, 160); c.fill(); }
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = 'italic 800 112px "Barlow Semi Condensed", Arial';
    c.fillText(classes[h.k].toUpperCase() + '   ' + place.toUpperCase(), 1024, 120, 1240);
  });
  const face = (map: T.Texture, width: number, height: number, p: T.Vector3, yaw: number, glow = 0.5) => {
    const m = new T.Mesh(new T.PlaneGeometry(width, height), new T.MeshStandardMaterial({ map, roughness: 0.6, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: glow, side: T.DoubleSide }));
    m.position.copy(p); m.rotation.y = yaw; m.castShadow = true;
    group.add(m);
  };
  { const { p, a } = point(-0.62, 0, (kart ? 4.4 : 6.6) + 0.6); face(banner, w * 2 + 5, 1.15, p, -Math.PI / 2 - a, look.night ? 1.4 : 0.35); }
  const lamps = new T.InstancedMesh(new T.CircleGeometry(kart ? 0.16 : 0.24, 20), new T.MeshBasicMaterial({ color: new T.Color(4.2, 0.1, 0.03) }), 10);
  const lampAt = (i: number) => { const row = Math.floor(i / 5), { p, a } = point(-0.8, ((i % 5) - 2) * (kart ? 0.5 : 0.8)); p.y += (kart ? 4.4 : 6.6) - 0.28 - row * 0.3; return new T.Matrix4().makeRotationY(-Math.PI / 2 - a).setPosition(p); };
  for (let i = 0; i < 10; i++) lamps.setMatrixAt(i, lampAt(i));
  lamps.frustumCulled = false;
  group.add(lamps);

  if (!kart) {
    const straights = [...h.zones, { from: rd.L * 0.36, length: 120 }, { from: rd.L * 0.71, length: 120 }].slice(0, 4);
    straights.forEach((z, i) => {
      const s = z.from + z.length * 0.55;
      if (rd.inPits(s) || rd.inPits(s + 30)) return;
      const L = wallAt(s, -1) + 0.8, R = wallAt(s, 1) + 0.8, { p, a } = point(s, 0), { box } = kit.frame(p, a);
      const [name, bg, fg] = brands[(i * 3 + id.length + id.charCodeAt(0)) % 8];
      for (const t of [-L, R]) box(0, 4, t, 0.9, 8.6, 0.6, Number(bg.replace('#', '0x')));
      box(0, 7.4, (R - L) / 2, 0.85, 2, L + R, Number(bg.replace('#', '0x')));
      const map = sign(2048, 200, (c) => { c.fillStyle = bg; c.fillRect(0, 0, 2048, 200); c.fillStyle = fg; c.textAlign = 'center'; c.font = 'italic 900 170px Arial'; for (const x of [370, 1024, 1678]) c.fillText(name, x, 162, 600); });
      const at = point(s - 0.46, (R - L) / 2, 7.4);
      face(map, L + R - 0.5, 1.9, at.p, -Math.PI / 2 - a, look.night ? 1.1 : 0.12);
    });
    // distance boards into the big stops
    const boards = [150, 100, 50].map((d) => sign(128, 160, (c) => { c.fillStyle = '#f4f4f0'; c.fillRect(0, 0, 128, 160); c.fillStyle = '#12151a'; c.font = '900 74px Arial'; c.textAlign = 'center'; c.fillText(String(d), 64, 78); for (let i = 0; i < d / 50; i++) c.fillRect(20, 132 - i * 18, 88, 10); }));
    for (const b of drops.filter((q) => q.drop > 14)) {
      const side = -b.dir;
      boards.forEach((map, i) => {
        const s = b.entry + 45 - [150, 100, 50][i];
        if (rd.inPits(s)) return;
        const { p, a } = point(s, side * (wallAt(s, side) - 0.5), 1.25);
        face(map, 1.0, 1.25, p, -Math.PI / 2 - a, look.night ? 0.7 : 0.05);
        kit.frame(p, a).box(0.06, -0.8, 0, 0.08, 1.2, 0.08, 0x3a4047);
      });
    }
  }
  for (let s = 180, i = 0; s < rd.L - 120; s += kart ? 130 : 340, i++) {
    const side = i % 2 ? 1 : -1, { p, a } = point(s, side * (wallAt(s, side) + 0.7)), { box } = kit.frame(p, a);
    box(0, 1.4, 0, 0.12, 2.8, 0.12, 0x3d444b); box(0, 3.1, 0, 0.16, 1.05, 1.5, 0x111418); box(-0.09, 3.1, 0, 0.04, 0.9, 1.34, 0x222222, SIGNAL);
    if (!kart) { box(1.6, 1.2, side * 1, 2.2, 2.4, 1.6, 0xd8762a); box(1.6, 2.5, side * 1, 2.5, 0.12, 2, 0xe9ebec); }
  }
  if (look.night || id === 'ae-2009' || id === 'k4') {
    const tall = kart ? 9 : 17;
    for (let s = 0, i = 0; s < rd.L - 15; s += kart ? 30 : 46, i++) {
      const side = i % 2 ? 1 : -1, out = garages(s, side) ? 15 : 1.6, { p, a } = point(s, side * (wallAt(s, side) + out)), { box, beam } = kit.frame(p, a);
      box(0, tall / 2, 0, 0.3, tall, 0.3, 0x70777e); beam([0, tall, 0], [0, tall + 0.9, -side * 3], 0.2, 0x70777e);
      box(0, tall + 0.7, -side * 3, 3.4, 0.5, 0.35, 0x2b3036); box(0, tall + 0.5, -side * 3.05, 3.2, 0.22, 0.42, 0xfff3dd, GLOW);
    }
  }
  for (let i = 0; i < n; i += Math.max(1, Math.round(5 / rd.step))) if (fenced[i] || rd.street) for (const side of [-1, 1]) {
    if (garages(i * rd.step, side) || (kart && rd.inPits(i * rd.step) && side > 0)) continue;
    const s = i * rd.step, { p, a } = point(s, side * (wallAt(s, side) + 0.42)), { box, beam } = kit.frame(p, a);
    box(0, 2, 0, 0.09, 3.9, 0.09, 0x565d64); beam([0, 3.9, 0], [0, 4.5, -side * 0.7], 0.07, 0x565d64);
  }

  // ------------------------------------------------------------------ barriers and fences
  const adverts = sign(2048, 512, (c) => brands.forEach(([name, bg, fg], i) => {
    const x = (i % 2) * 1024, y = (i >> 1) * 128;
    c.fillStyle = bg; c.fillRect(x, y, 1024, 128); c.fillStyle = fg; c.textAlign = 'center';
    c.font = `${i % 3 === 1 ? 'italic ' : ''}900 104px Arial`; c.fillText(name, x + 540, y + 101, 700);
    c.beginPath(); if (i % 2) c.arc(x + 110, y + 64, 40, 0, 7); else { c.moveTo(x + 64, y + 104); c.lineTo(x + 110, y + 22); c.lineTo(x + 156, y + 104); } c.fill();
  }), 12);
  const barrier = new T.MeshStandardMaterial({ roughness: 0.6, side: T.DoubleSide });
  const high = kart ? 0.78 : rd.street ? 1.12 : 1.05;
  barrier.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { tAds: { value: adverts }, tCement: { value: land.cement }, kerbA: { value: new T.Color(look.kerb[0]) }, kerbB: { value: new T.Color(look.kerb[1]) } });
    sh.vertexShader = 'attribute vec4 rail; varying vec4 vRail;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRail=rail;');
    sh.fragmentShader = 'varying vec4 vRail; uniform sampler2D tAds,tCement; uniform vec3 kerbA,kerbB; float shine;\n' + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        float s=vRail.x,y=vRail.y,soft=vRail.z,face=vRail.w; float grime=texture2D(tCement,vec2(s*.23,y*.5)).r;
        vec3 concrete=vec3(.5,.51,.5)*(.62+.6*grime); shine=.85;
        float joint=smoothstep(.0,.03,abs(fract(s/4.)-.5)*4.);
        vec3 c=concrete*(.55+.45*joint);
        ${rd.street ? '' : `
        // three-beam steel rail
        float wave=.5+.5*cos(y*18.8); vec3 steel=vec3(.50,.52,.54)*(.45+.65*wave)*(.8+.3*grime); steel*=mix(.35,1.,smoothstep(.02,.1,abs(fract(s/2.)-.5)));
        c=mix(steel,c,step(face,.5)); shine=mix(.42,.85,step(face,.5));`}
        float run=floor(s/${kart ? '12.' : '40.'}), h1=fract(sin(run*12.989)*43758.5);
        float panel=${kart ? '4.' : '8.'}; float brand=floor(fract(h1*7.31)*8.);
        vec2 q=vec2(fract(s/panel),y/${high.toFixed(2)});
        vec2 cell=vec2(mod(brand,2.),3.-floor(brand*.5));
        vec2 uv=(cell+vec2(clamp(q.x,.004,.996),clamp((q.y-.1)/.86,.01,.99)))*vec2(.5,.25);
        vec3 ad=textureGrad(tAds,uv,dFdx(vec2(s/panel,y))*vec2(.5,.25),dFdy(vec2(s/panel,y))*vec2(.5,.25)).rgb*(.72+.35*grime);
        float show=step(.5,face)*step(${rd.street ? '.34' : kart ? '.55' : '.5'},h1)*step(.1,q.y)*step(q.y,.96);
        c=mix(c,ad,show); shine=mix(shine,.5,show);
        // energy-absorbing blocks at the end of the traps
        float bi=floor(s/${kart ? '.62' : '1.5'}), bx=abs(fract(s/${kart ? '.62' : '1.5'})-.5)*2.;
        vec3 blocks=${kart ? 'mix(vec3(.035),mix(kerbA,kerbB,step(.5,fract(floor(s/3.)*.5))),step(.72,q.y)*.9)*(1.-.75*pow(bx,4.))*(.6+.5*abs(sin(y*16.)))' : 'mix(kerbA,vec3(.75),step(.5,fract(bi*.5)))*(1.-.7*smoothstep(.86,1.,bx))*(.75+.3*grime)'};
        c=mix(c,blocks,step(.5,soft)*step(.5,face)); shine=mix(shine,.7,step(.5,soft));
        c*=.5+.5*smoothstep(-.05,.35,y);
        diffuseColor.rgb=c;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=shine;');
  };
  const mesh = sign(128, 128, (c) => { c.clearRect(0, 0, 128, 128); c.strokeStyle = '#8d949a'; c.lineWidth = 5; for (const v of [0, 32, 64, 96, 128]) { c.beginPath(); c.moveTo(v, 0); c.lineTo(v, 128); c.moveTo(0, v); c.lineTo(128, v); c.stroke(); } }, 4);
  mesh.wrapS = mesh.wrapT = T.RepeatWrapping;
  const wire = new T.MeshStandardMaterial({ map: mesh, transparent: true, opacity: 0.55, depthWrite: false, side: T.DoubleSide, roughness: 0.7 });
  const block = Math.max(24, Math.round(240 / rd.step));
  for (const side of [-1, 1]) for (let from = 0; from < n; from += block) {
    const pos: number[] = [], rail: number[] = [], index: number[] = [], net: number[] = [], uv: number[] = [];
    for (let r = 0; r < Math.min(block, n - from); r++) {
      const raw = from + r, i = raw % n, j = (i + 1) % n, s = raw * rd.step;
      if (garages(s, side) || garages(s + rd.step, side)) continue;
      const at = (k: number, t: number, y: number) => { const p = rd.path[k], a = rd.yaw[k], d = side * (rd.wall[side < 0 ? 0 : 1][k] + t); return [p.x - Math.sin(a) * d, p.y + y, p.z + Math.cos(a) * d]; };
      const soft = !rd.street && land.trap[side < 0 ? 0 : 1][i] > 0.5 ? 1 : 0, thick = soft ? 0.9 : 0.4;
      for (const [t0, y0, t1, y1, face] of [[0, -0.2, 0, high, 1], [0, high, thick, high, 0], [thick, high, thick, -0.6, 0]] as const) {
        const k = pos.length / 3;
        pos.push(...at(i, t0, y0), ...at(j, t0, y0), ...at(j, t1, y1), ...at(i, t1, y1));
        const u0 = side > 0 ? rd.L * 2 - s : s, u1 = side > 0 ? u0 - rd.step : s + rd.step;
        rail.push(u0, y0, soft, face, u1, y0, soft, face, u1, y1, soft, face, u0, y1, soft, face);
        index.push(k, k + 1, k + 2, k, k + 2, k + 3);
      }
      if (fenced[i] || rd.street) {
        const u = s * 2.2, v = (s + rd.step) * 2.2;
        net.push(...at(i, 0.4, high), ...at(j, 0.4, high), ...at(j, 0.4, 3.9), ...at(i, 0.4, high), ...at(j, 0.4, 3.9), ...at(i, 0.4, 3.9));
        uv.push(u, 0, v, 0, v, 6, u, 0, v, 6, u, 6);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('rail', new T.Float32BufferAttribute(rail, 4)); g.setIndex(index); g.computeVertexNormals();
    const m = new T.Mesh(g, barrier); m.castShadow = m.receiveShadow = true; group.add(m);
    if (net.length) {
      const f = new T.BufferGeometry();
      f.setAttribute('position', new T.Float32BufferAttribute(net, 3)); f.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); f.computeVertexNormals();
      const q = new T.Mesh(f, wire); q.renderOrder = 2; group.add(q);
    }
  }

  // ------------------------------------------------------------------ bridges where the course crosses itself
  for (let i = 0; i < n; i += 2) for (let j = i + 60; j < Math.min(n, i + n - 60); j += 2) {
    const a = rd.path[i], b = rd.path[j];
    if (Math.abs(a.x - b.x) > 3.2 || Math.abs(a.z - b.z) > 3.2 || Math.abs(a.y - b.y) < 4) continue;
    const up = a.y > b.y ? i : j, down = up === i ? j : i, s = up * rd.step, { box } = kit.frame(rd.path[up].clone(), rd.yaw[up]);
    const W = rd.wall[0][up] + rd.wall[1][up] + 2;
    box(0, -1.05, 0, 46, 1.5, W, 0x8d8f8e);
    for (const x of [-20, 20]) box(x, -5, 0, 3, 8, W, 0x9b9d9b);
    void s; void down;
    j += 60; i += 20;
  }

  // ------------------------------------------------------------------ town and trees
  const { x0, z0, x1, z1 } = land.bounds;
  if (look.blocks) {
    const pale = id === 'mc-1929' ? [0xe3c9a4, 0xd9a78a, 0xe9ddc6, 0xcfc4ae, 0xe6b98d] : [0x9aa3aa, 0xb8b4aa, 0x7d8a96, 0xc7c9c8, 0x8b8377];
    for (let x = x0 + 60; x < x1 - 60; x += 27) for (let z = z0 + 60; z < z1 - 60; z += 27) {
      if (random() > look.blocks * 1.1) continue;
      const px = x + random() * 9, pz = z + random() * 9, sx = 13 + random() * 11, sz = 13 + random() * 11, r = Math.hypot(sx, sz) / 2;
      const clear = land.near.clear(px, pz, 260);
      if (clear < r + 2 || clear > 235 || taken.some((o) => Math.hypot(o.x - px, o.z - pz) < o.r + r)) continue;
      const tower = noise2(px / 140, pz / 140) > 0.55 && id !== 'mc-1929', floors = Math.round(tower ? 9 + random() * 16 : 3 + random() * (id === 'mc-1929' ? 8 : 5));
      const y = land.heightAt(px, pz), hgt = floors * 3.4 + 1, yaw = Math.round(noise2(px / 200, pz / 200) * 6) * 0.35;
      const { box } = kit.frame(new T.Vector3(px, y, pz), yaw), c = pale[Math.floor(random() * 5)];
      const dim = new T.Color(c).multiplyScalar(look.night ? 0.4 : 1).getHex();
      // foundations reach the lowest corner, so nothing floats on a slope
      let foot = -4;
      for (const u of [-0.55, 0.55]) for (const w of [-0.55, 0.55]) {
        const ox = u * sx, oz = w * sz;
        foot = Math.min(foot, land.heightAt(px + ox * Math.cos(yaw) - oz * Math.sin(yaw), pz + ox * Math.sin(yaw) + oz * Math.cos(yaw)) - y - 1.5);
      }
      box(0, (hgt + foot) / 2, 0, sx, hgt - foot, sz, dim, WINDOWS);
      box(0, hgt + 0.3, 0, sx + 0.5, 0.7, sz + 0.5, look.night ? 0x2c3034 : 0xb9b6ae);
      if (random() > 0.5) box(sx * 0.2, hgt + 1.6, 0, 3.4, 2.4, 3, 0x7b7f82);
      taken.push({ x: px, z: pz, r: r * 0.8 });
    }
  }
  const trees: { x: number; z: number; y: number; w: number; h: number; code: number; seed: number }[] = [];
  const cell = kart ? 5.4 : 7.4;
  for (let x = x0 + 8; x < x1 - 8; x += cell) for (let z = z0 + 8; z < z1 - 8; z += cell) {
    const px = x + (random() - 0.5) * cell, pz = z + (random() - 0.5) * cell;
    const wood = fbm(px / 85 + 3, pz / 85 - 8);
    const cover = T.MathUtils.smoothstep(wood, 0.78 - look.trees * 0.75, 0.9 - look.trees * 0.72);
    if (random() > cover * 0.93 + 0.004 * (look.trees > 0.1 ? 1 : 0)) continue;
    const clear = land.near.clear(px, pz, 40);
    if (clear < (kart ? 3.5 : 6)) continue;
    const young = clear < 14 && random() < 0.55, fir = !young && random() < look.fir + (noise2(px / 40, pz / 40) - 0.5) * 0.5 * Math.min(1, look.fir * 4);
    const size = young ? 2.4 + random() * 4 : fir ? 13 + random() * 13 : 9 + random() * 10;
    if (!free(px, pz, Math.min(4.5, size * 0.2))) continue;
    const code = young ? 8 + Math.floor(random() * 3) : fir ? Math.floor(random() * 3) : 4;
    trees.push({ x: px, z: pz, y: land.heightAt(px, pz) - size * 0.04, w: 0, h: size, code, seed: random() });
  }

  const shown = kit.build();
  group.add(shown);
  const crowd = new Crowd(records, { heightAt: () => -1e4 }, true);
  crowd.material.color.set(look.night ? 0xb9bdc6 : 0xcfd2da);
  group.add(crowd.group);
  return {
    group, crowd, trees, kit, textures: [adverts, mesh, banner],
    update() {
      lamps.count = h.racing && h.clock < 0 ? 2 * Math.min(5, Math.max(0, Math.ceil(5 + h.clock * 1.01))) : 0;
      // instances are ordered by column so both rows light together
      if (lamps.count) for (let i = 0; i < 5; i++) { lamps.setMatrixAt(i * 2, lampAt(i)); lamps.setMatrixAt(i * 2 + 1, lampAt(i + 5)); }
      if (lamps.count) lamps.instanceMatrix.needsUpdate = true;
      const blink = Math.sin(performance.now() * 0.012) > -0.2 ? 1 : 0.08;
      if (h.vsc > 0) kit.signal.value.set(1, 0.62, 0.02, blink);
      else if (h.yellow > 0) kit.signal.value.set(1, 0.72, 0.02, blink);
      else kit.signal.value.set(0.05, 0.9, 0.2, h.clock > 0 && h.clock < 25 ? 0.7 : 0.05);
    },
  };
}
const venueName = (id: string) => tracks[id] ?? id;
void wrap;
