import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { DOOR, POLES, ROOM, SUN } from './sun';

const PH = import.meta.env.BASE_URL + 'assets/ph/';

/** Geometry gathered per material and merged into one mesh each, so the room costs a handful of draw calls. */
class Kit {
  private parts = new Map<T.Material, T.BufferGeometry[]>();
  private m = new T.Matrix4(); private q = new T.Quaternion(); private e = new T.Euler(); private p = new T.Vector3(); private s = new T.Vector3(1, 1, 1);
  add(mat: T.Material, geo: T.BufferGeometry, x: number, y: number, z: number, ry = 0, rx = 0, rz = 0) {
    geo.applyMatrix4(this.m.compose(this.p.set(x, y, z), this.q.setFromEuler(this.e.set(rx, ry, rz)), this.s));
    if (!this.parts.has(mat)) this.parts.set(mat, []);
    this.parts.get(mat)!.push(geo);
  }
  /** a box whose texture is tiled in metres, `tile` metres per repeat */
  box(mat: T.Material, x: number, y: number, z: number, w: number, h: number, d: number, tile = 1, ry = 0) {
    const g = new T.BoxGeometry(w, h, d), uv = g.attributes.uv as T.BufferAttribute;
    const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const k = f * 4 + i; uv.setXY(k, uv.getX(k) * dims[f][0] / tile, uv.getY(k) * dims[f][1] / tile); }
    this.add(mat, g, x, y, z, ry);
  }
  build(parent: T.Object3D, shadows = true) {
    for (const [mat, list] of this.parts) {
      const mesh = new T.Mesh(mergeGeometries(list, false), mat);
      mesh.castShadow = mesh.receiveShadow = shadows;
      mesh.matrixAutoUpdate = false;
      parent.add(mesh);
      for (const g of list) g.dispose();
    }
    this.parts.clear();
  }
}

function canvasTexture(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, srgb = true) {
  const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
  draw(canvas.getContext('2d')!);
  const t = new T.CanvasTexture(canvas);
  if (srgb) t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** The floor shows a blurred planar reflection: textureLod picks the blur from the concrete's roughness, and
 * five taps stretch it vertically the way a glossy floor does. Strength follows Fresnel. */
export function reflectiveFloor(mat: T.MeshPhysicalMaterial) {
  const u = { tRefl: { value: null as T.Texture | null }, uReflM: { value: new T.Matrix4() }, uReflOn: { value: 0 } };
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nuniform mat4 uReflM; varying vec4 vRefl;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvRefl = uReflM * modelMatrix * vec4(transformed, 1.);');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D tRefl; uniform float uReflOn; varying vec4 vRefl;')
      .replace('#include <opaque_fragment>', /* glsl */`
      if (uReflOn > 0.) {
        vec2 ruv = vRefl.xy / vRefl.w + (normal.xy - normalize(vNormal).xy) * .05;
        float r = roughnessFactor, lod = clamp(r * 8. - 1.1, 0., 5.5), spread = r * r * .045 + .0015;
        vec3 refl = vec3(0.);
        for (int i = -2; i <= 2; i++) refl += textureLod(tRefl, ruv + vec2(0., float(i) * spread), lod).rgb * (3. - abs(float(i)));
        refl /= 1. + dot(refl, vec3(.03, .06, .01)) / 9.; // keep the sun's glint from swallowing the car
        vec2 edge = smoothstep(0., .03, ruv) * smoothstep(1., .97, ruv);
        float F = .04 + .96 * pow(1. - saturate(dot(normal, normalize(vViewPosition))), 5.);
        outgoingLight += refl / 9. * F * pow(1. - r, 1.5) * edge.x * edge.y * uReflOn;
      }
      #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => 'hangar-floor';
  return u;
}

const SKY = /* glsl */`
uniform vec3 uSun; varying vec3 vWorld;
float h1(float x){ return fract(sin(x * 127.1) * 43758.5453); }
float n1(float x){ float i = floor(x), f = fract(x); return mix(h1(i), h1(i + 1.), f * f * (3. - 2. * f)); }
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
// the skyline: trees, a grandstand and floodlight masts, as an elevation per azimuth
float skyline(float az){
  float x = az * 150., f = fract(x), tree = (.004 + .012 * h1(floor(x))) * (1. - abs(f - .5) * 2.);
  float s = .012 + .012 * n1(az * 7.) + .006 * n1(az * 31.) + tree;
  if (az > -.62 && az < -.08) s = max(s, .036 + .01 * smoothstep(-.62, -.08, az) - step(fract(az * 40.), .04) * .002);
  return s;
}
vec3 sky(vec3 d){
  float c = dot(d, uSun), a2 = 2. * max(1. - c, 0.), a = sqrt(a2);
  float h = d.y;
  vec3 zen = vec3(.022, .04, .1), mid = vec3(.13, .1, .13), hor = vec3(.62, .27, .11);
  float t = clamp(h, 0., 1.);
  vec3 col = mix(hor, mid, smoothstep(0., .16, t));
  col = mix(col, zen, smoothstep(.12, .7, t));
  float toward = max(c, 0.);
  col += vec3(.8, .3, .07) * pow(toward, 6.) * (1. - smoothstep(0., .35, t));
  col += vec3(1.1, .45, .12) * exp(-a * 10.) + vec3(6., 3., .9) * exp(-a * 90.);
  col += vec3(70., 42., 18.) * smoothstep(2.2e-5, 1.2e-5, a2);
  // thin evening streaks, lit from below
  vec2 cp = d.xz / max(h + .05, .03);
  float cl = n2(cp * vec2(.55, 2.6) + 3.1) * .7 + n2(cp * vec2(1.4, 6.) - 7.) * .3;
  cl = smoothstep(.6, .9, cl) * smoothstep(.02, .07, h) * (1. - smoothstep(.16, .38, h));
  col = mix(col, mix(vec3(.16, .1, .13), vec3(1.9, .75, .3), pow(toward, 3.)), cl * .45);
  // skyline and far haze
  float az = atan(d.x, -d.z), s = skyline(az);
  for (int i = 0; i < 4; i++) {
    float m = -.42 + float(i) * .25 + step(1.5, float(i)) * .12, w = abs(az - m);
    if (w < .0017) s = max(s, .1);
    if (w < .008 && h > .088) s = max(s, .097);
  }
  vec3 far = mix(vec3(.026, .026, .034), hor * .35, .12 + .3 * pow(toward, 6.));
  col = mix(far, col, smoothstep(s - .0005, s + .0005, h));
  if (h < 0.) col = mix(far, far * .6, smoothstep(0., -.1, h));
  return col;
}`;

function skyDome() {
  const mat = new T.ShaderMaterial({
    uniforms: { uSun: { value: SUN } }, depthWrite: false, side: T.BackSide,
    vertexShader: /* glsl */`varying vec3 vWorld; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: SKY + /* glsl */`void main(){ gl_FragColor = vec4(sky(normalize(vWorld - cameraPosition)), 1.); }`,
  });
  const dome = new T.Mesh(new T.SphereGeometry(110, 48, 24), mat);
  dome.renderOrder = -10; dome.frustumCulled = false;
  return dome;
}

/** Builds the garage around the origin: the room, the open door with the evening outside, fixtures and kit. */
export function buildRoom(scene: T.Scene, renderer: T.WebGLRenderer, onLoaded: () => void) {
  const manager = new T.LoadingManager(onLoaded);
  const loader = new T.TextureLoader(manager), aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const cache = new Map<string, T.Texture>();
  const tex = (file: string, srgb: boolean) => {
    let t = cache.get(file);
    if (!t) {
      t = loader.load(PH + file);
      t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = aniso;
      if (srgb) t.colorSpace = T.SRGBColorSpace;
      cache.set(file, t);
    }
    return t;
  };
  const pbrParams = (name: string, color: number, o: { rough?: number, metal?: number, normal?: number, res?: string } = {}) => {
    const r = o.res ?? '1k', base = `${name}/${name}_`;
    const arm = tex(`${base}arm_${r}.webp`, false);
    return {
      color, map: tex(`${base}diff_${r}.webp`, true), normalMap: tex(`${base}nor_gl_${r}.webp`, false),
      normalScale: new T.Vector2(o.normal ?? 1, o.normal ?? 1), aoMap: arm, roughnessMap: arm,
      roughness: o.rough ?? 1, metalness: o.metal ?? 0, metalnessMap: o.metal ? arm : null,
    };
  };
  const pbr = (...a: Parameters<typeof pbrParams>) => new T.MeshStandardMaterial(pbrParams(...a));
  const plain = (color: number, rough: number, metal = 0) => new T.MeshStandardMaterial({ color, roughness: rough, metalness: metal });

  const concrete = pbr('concrete_wall_006', 0xe2e4e6, { normal: .8 });
  const painted = pbr('painted_plaster_wall', 0x454b53, { rough: .85, normal: .6 });
  const roof = pbr('corrugated_iron_02', 0x8c939a, { metal: .6, rough: .9 });
  const steel = plain(0x30363d, .55, .55), galv = plain(0x8e959b, .42, .85), dark = plain(0x141618, .9);
  const red = plain(0x8f1612, .34, .15), chrome = plain(0xe4e6e8, .14, 1), rubber = plain(0x151515, .82);
  const rim = plain(0x23262b, .38, .8), yellow = plain(0xd8a80e, .5, .1), lime = plain(0xa6d232, .62);
  const wood = pbr('wood_planks_grey', 0xb08a64, { rough: .8 });
  const led = new T.MeshBasicMaterial({ color: new T.Color(5.2, 5.6, 6.2) });

  const kit = new Kit();
  const { x: X, back: B, front: F, ceiling: C, wall: W } = ROOM;
  const H = 7.4;
  // shell: back wall around the door, side and front walls, roof
  kit.box(concrete, (-X + DOOR.x0) / 2, H / 2, B - W / 2, DOOR.x0 + X, H, W, 3);
  kit.box(concrete, (DOOR.x1 + X) / 2, H / 2, B - W / 2, X - DOOR.x1, H, W, 3);
  kit.box(concrete, (DOOR.x0 + DOOR.x1) / 2, (DOOR.h + H) / 2, B - W / 2, DOOR.x1 - DOOR.x0, H - DOOR.h, W, 3);
  for (const s of [-1, 1]) kit.box(concrete, s * (X + W / 2), H / 2, (B + F) / 2, W, H, F - B + 2 * W, 3);
  kit.box(concrete, 0, H / 2, F + W / 2, 2 * X, H, W, 3);
  kit.box(roof, 0, C + .05, (B + F) / 2, 2 * X, .1, F - B, 2);
  // painted dado band and a conduit run along the walls
  kit.box(painted, (-X + DOOR.x0) / 2, .6, B + .006, DOOR.x0 + X, 1.2, .012, 2);
  kit.box(painted, (DOOR.x1 + X) / 2, .6, B + .006, X - DOOR.x1, 1.2, .012, 2);
  for (const s of [-1, 1]) kit.box(painted, s * (X - .006), .6, (B + F) / 2, .012, 1.2, F - B, 2);
  for (const [a, b] of [[-X, DOOR.x0 - .3], [DOOR.x1 + .3, X]]) {
    const g = new T.CylinderGeometry(.022, .022, b - a, 8); kit.add(galv, g, (a + b) / 2, 4.3, B + .06, 0, 0, Math.PI / 2);
  }
  for (const x of [-6.4, -1.6, 8.4]) {
    kit.add(galv, new T.CylinderGeometry(.018, .018, 2.75, 8), x, 2.93, B + .06);
    kit.box(galv, x, 1.48, B + .05, .14, .2, .08);
  }
  // steel portal frames under the roof
  for (let z = B + 1.5; z < F; z += 4) {
    kit.box(steel, 0, 6.35, z, 2 * X, .5, .012);
    for (const y of [6.1, 6.6]) kit.box(steel, 0, y, z, 2 * X, .022, .22);
    for (const s of [-1, 1]) kit.box(steel, s * (X - .16), 3.2, z, .3, 6.4, .22);
  }

  // the door: steel frame, guide rails, the rolled-up shutter's drum housing, threshold drain, hazard paint
  for (const x of [DOOR.x0 - .07, DOOR.x1 + .07]) {
    kit.box(steel, x, DOOR.h / 2, B + .03, .14, DOOR.h, .06);
    kit.box(galv, x + (x < 0 ? -.1 : .1), (DOOR.h + .7) / 2, B + .1, .08, DOOR.h + .7, .12);
  }
  kit.box(steel, (DOOR.x0 + DOOR.x1) / 2, DOOR.h + .07, B + .03, DOOR.x1 - DOOR.x0 + .28, .14, .06);
  kit.box(galv, (DOOR.x0 + DOOR.x1) / 2, DOOR.h + .48, B + .36, DOOR.x1 - DOOR.x0 + .6, .64, .6);
  kit.box(dark, (DOOR.x0 + DOOR.x1) / 2, .006, B - W / 2, DOOR.x1 - DOOR.x0, .012, .22);
  const hazard = new T.MeshStandardMaterial({ roughness: .6, map: canvasTexture(64, 256, (c) => {
    c.fillStyle = '#d9a510'; c.fillRect(0, 0, 64, 256); c.fillStyle = '#1a1a1a';
    for (let y = -64; y < 256; y += 48) { c.beginPath(); c.moveTo(0, y); c.lineTo(64, y + 40); c.lineTo(64, y + 64); c.lineTo(0, y + 24); c.fill(); }
  }) });
  for (const [x, f] of [[DOOR.x0 + .004, 1], [DOOR.x1 - .004, -1]]) {
    const g = new T.PlaneGeometry(W, 1.1); kit.add(hazard, g, x, .55, B - W / 2, f * Math.PI / 2);
  }
  // bollards outside the door
  for (const x of [DOOR.x0 - .25, DOOR.x1 + .25]) kit.add(yellow, new T.CylinderGeometry(.09, .09, 1.05, 16), x, .525, B - W - .45);

  // high-bay LED battens
  for (const x of [-4.6, -.8, 3]) for (let z = B + 1.1; z < F - 1; z += 2.9) {
    kit.box(steel, x, 4.46, z, .17, .07, 1.6);
    kit.add(led, new T.PlaneGeometry(.12, 1.52), x, 4.42, z, 0, Math.PI / 2);
    for (const dz of [-.6, .6]) kit.add(galv, new T.CylinderGeometry(.003, .003, C - 4.46, 4), x, (C + 4.46) / 2, z + dz);
  }

  // tool chest: a roll cab and top box in red powder coat, chrome pulls, on casters
  const tx = -4.5, tz = B + .34;
  kit.box(red, tx, .62, tz, 1.38, .96, .62);
  kit.box(red, tx, 1.37, tz + .04, 1.36, .5, .5);
  kit.box(dark, tx, 1.62, tz + .04, 1.38, .02, .52);
  for (const [y0, rows, top] of [[.18, [.08, .1, .1, .14, .2, .22], .14], [1.15, [.07, .08, .1, .14], .66]] as const) {
    let y = y0;
    for (const h of rows) {
      kit.box(dark, tx, y, tz + (top > .5 ? .29 : .312), 1.3, .006, .01);
      kit.box(chrome, tx, y + h - .035, tz + (top > .5 ? .3 : .325), .9, .018, .02);
      y += h;
    }
  }
  for (const dx of [-.6, .6]) for (const dz of [-.24, .24]) kit.add(rubber, new T.CylinderGeometry(.06, .06, .04, 14), tx + dx, .07, tz + dz, 0, 0, Math.PI / 2);
  kit.add(chrome, new T.CylinderGeometry(.016, .016, .9, 8), tx - .78, 1.0, tz, 0, Math.PI / 2, 0);

  // spare slicks on rims, stacked flat
  const tyre = new T.LatheGeometry([[.232, -.15], [.3, -.155], [.335, -.13], [.345, -.08], [.345, .08], [.335, .13], [.3, .155], [.232, .15]].map(([x, y]) => new T.Vector2(x, y)), 40);
  const wheel = new T.CylinderGeometry(.232, .232, .27, 32);
  for (const [sx, sz, n] of [[-2.15, B + .5, 4], [-2.88, B + .45, 3], [-2.5, B + 1.15, 2], [7.4, B + .55, 4]] as const) {
    for (let i = 0; i < n; i++) {
      const r = (sx * 7 + i) % 1.3;
      kit.add(rubber, tyre.clone(), sx, .155 + i * .312, sz, r);
      kit.add(rim, wheel.clone(), sx, .155 + i * .312, sz, r);
    }
  }
  // flight cases, fire extinguisher, hose reel, workbench and pegboard
  for (const [y, h] of [[.36, .62], [.97, .6], [1.42, .3]]) {
    kit.box(dark, 8.7, y, B + .45, 1.2, h - .02, .7);
    kit.box(galv, 8.7, y + h / 2 - .02, B + .45, 1.22, .03, .72);
  }
  const ex = DOOR.x0 - .55;
  kit.add(red, new T.CylinderGeometry(.085, .085, .52, 18), ex, .62, B + .12);
  kit.add(dark, new T.CylinderGeometry(.03, .045, .1, 10), ex, .93, B + .12);
  kit.box(red, ex, 1.55, B + .005, .22, .22, .01);
  kit.add(yellow, new T.TorusGeometry(.21, .055, 10, 28), -6.2, 2.2, B + .1);
  kit.box(steel, -6.2, 2.2, B + .04, .5, .5, .04);
  kit.box(wood, -8.6, .92, B + .4, 2.3, .06, .72, 1);
  for (const dx of [-1.08, 1.08]) for (const dz of [.05, .7]) kit.box(steel, -8.6 + dx, .45, B + dz, .05, .9, .05);
  kit.box(steel, -8.6, .3, B + .4, 2.2, .03, .66);
  const peg = new T.MeshStandardMaterial({ roughness: .75, map: canvasTexture(512, 256, (c) => {
    c.fillStyle = '#4a4f55'; c.fillRect(0, 0, 512, 256); c.fillStyle = '#2a2d31';
    for (let y = 8; y < 256; y += 16) for (let x = 8; x < 512; x += 16) c.fillRect(x, y, 3, 3);
    c.fillStyle = '#8a1a16';
    for (let i = 0; i < 9; i++) { c.fillRect(30 + i * 22, 40, 7, 90 + (i % 3) * 18); c.fillRect(26 + i * 22, 40, 15, 16); }
    c.fillStyle = '#b9bec4'; for (let i = 0; i < 7; i++) c.fillRect(260 + i * 30, 60, 10, 120 - i * 8);
    c.fillStyle = '#d0a213'; c.fillRect(250, 200, 220, 18);
  }) });
  kit.add(peg, new T.PlaneGeometry(2.3, 1.15), -8.6, 1.75, B + .012);

  // paddock light and flag poles outside, sunward of the door
  for (const [x, z, r, h] of POLES) {
    kit.add(steel, new T.CylinderGeometry(r * .8, r, h, 12), x, h / 2, z);
    if (h > 8) kit.box(steel, x, h - .2, z, .9, .35, .25);
  }
  // outside: the apron, painted lines, the pit wall and its catch fence
  const asphalt = pbr('asphalt_track', 0x8a8580, { res: '2k', rough: 1 });
  const apron = new T.PlaneGeometry(220, 104).rotateX(-Math.PI / 2);
  const auv = apron.attributes.uv as T.BufferAttribute;
  for (let i = 0; i < auv.count; i++) auv.setXY(i, auv.getX(i) * 220 / 6, auv.getY(i) * 104 / 6);
  kit.add(asphalt, apron, 0, 0, B - W - 52);
  kit.box(yellow, 0, .002, B - 4.8, 60, .004, .12);
  kit.box(plain(0xd8d8d4, .6), 0, .002, B - 13, 90, .004, .15);
  kit.box(plain(0x9a9690, .9), 0, .55, B - 22, 120, 1.1, .4);
  for (let x = -60; x <= 60; x += 4) kit.box(steel, x, 2.2, B - 22.1, .08, 2.2, .08);

  kit.build(scene);
  // the catch fence's mesh is a texture; the apron and fence shouldn't cast into the shadow map's room
  const fence = new T.Mesh(new T.PlaneGeometry(120, 2.2), new T.MeshStandardMaterial({ color: 0x555a60, metalness: .6, roughness: .5, alphaTest: .5, side: T.DoubleSide,
    map: canvasTexture(64, 64, (c) => { c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 32); c.lineTo(32, 0); c.lineTo(64, 32); c.lineTo(32, 64); c.closePath(); c.stroke(); }) }));
  (fence.material.map as T.Texture).wrapS = (fence.material.map as T.Texture).wrapT = T.RepeatWrapping;
  (fence.material.map as T.Texture).repeat.set(120 / .3, 2.2 / .3);
  fence.position.set(0, 2.2, B - 22.1);
  scene.add(fence);

  // the floor: polished concrete with saw cuts, worn bay lines and stains; these sit above the mirror plane
  // direct sun on a glossy floor makes a glint as bright as the sun's reflection: damp the analytic specular,
  // the planar reflection carries the mirror image
  const floorMat = new T.MeshPhysicalMaterial({ ...pbrParams('brushed_concrete', 0xffffff, { rough: .5, normal: .5 }), specularIntensity: .35 });
  floorMat.envMapIntensity = .3;
  const floorGeo = new T.PlaneGeometry(2 * X, F - B).rotateX(-Math.PI / 2);
  const fuv = floorGeo.attributes.uv as T.BufferAttribute;
  for (let i = 0; i < fuv.count; i++) fuv.setXY(i, fuv.getX(i) * 2 * X / 3.2, fuv.getY(i) * (F - B) / 3.2);
  const floor = new T.Mesh(floorGeo, floorMat);
  floor.position.set(0, 0, (B + F) / 2); floor.receiveShadow = true;
  scene.add(floor);
  const reflection = reflectiveFloor(floorMat);

  const marks = new T.Group();
  const decals = new Kit();
  const cut = plain(0x262626, .95);
  for (let x = -8; x <= 8; x += 4) decals.box(cut, x, .0015, (B + F) / 2, .01, .003, F - B);
  for (let z = B + 4; z < F; z += 4) decals.box(cut, 0, .0015, z, 2 * X, .003, .01);
  for (const x of [-3, 3]) decals.box(lime, x, .0025, 0, .07, .004, 6.4);
  for (const x of [-3, 3]) for (const z of [-3.16, 3.16]) decals.box(lime, x * .86, .0025, z, .9, .004, .07);
  decals.build(marks, false);
  const stains = new T.Mesh(new T.PlaneGeometry(10, 10).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({
    color: 0x0b0b0b, roughness: .35, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
    alphaMap: canvasTexture(512, 512, (c) => {
      c.fillStyle = '#000'; c.fillRect(0, 0, 512, 512);
      const blot = (x: number, y: number, r: number, a: number) => {
        const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = g; c.beginPath(); c.ellipse(x, y, r, r * .8, 0, 0, 7); c.fill();
      };
      blot(256, 240, 120, .28); blot(200, 150, 40, .4); blot(310, 330, 30, .35); blot(120, 380, 60, .18); blot(400, 120, 50, .15);
      c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = 14;
      for (const [x, r] of [[150, 420], [196, 400], [330, 380]]) { c.beginPath(); c.arc(x + 420, 256, r, Math.PI * .8, Math.PI * 1.2); c.stroke(); }
    }, false),
  }));
  stains.position.y = .003; stains.renderOrder = 2; stains.receiveShadow = true;
  marks.add(stains);
  scene.add(marks);

  // the illuminated team sign on the left wall
  const sign = canvasTexture(1024, 256, (c) => {
    c.fillStyle = '#1c232c'; c.fillRect(0, 0, 1024, 256);
    c.fillStyle = '#c6f534'; c.fillRect(0, 0, 22, 256);
    c.fillStyle = '#e4eff4'; c.font = 'italic 900 132px Arial'; c.fillText('APEX', 74, 172);
    c.fillStyle = '#c6f534'; c.fillText('/ 01', 642, 172);
  });
  const signMesh = new T.Mesh(new T.PlaneGeometry(2.66, .665), new T.MeshBasicMaterial({ map: sign, color: new T.Color(1.25, 1.25, 1.25) }));
  signMesh.position.set(-3.3, 2.0, B + .085);
  const signBox = new T.Mesh(new T.BoxGeometry(2.76, .76, .08), steel);
  signBox.position.set(-3.3, 2.0, B + .04); signBox.castShadow = true;
  scene.add(signMesh, signBox, skyDome());

  return { floor, marks, reflection };
}
