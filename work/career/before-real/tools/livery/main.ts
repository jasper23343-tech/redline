/**
 * Livery tool page (served by tools/livery/vite.config.ts on :5211). Two modes:
 *
 *   ?mode=template&car=<car id>
 *     Renders the car's five livery views (right, left, top, front, rear) in the 4096 atlas layout that
 *     Livery.image uses and saves work/liveries/templates/<car>/{template.png, lines.png, mask.png, info.json}.
 *
 *   ?mode=preview&livery=<racePaint key>[&img=<path without .webp>][&hi=0][&cam=px,py,pz,tx,ty,tz,fov][&out=<path>]
 *     Renders the team car wearing the painted livery (public/liveries/<key>.webp by default) with the game's
 *     own paint material, from eight angles (or one `cam`), and saves the picture to `out`.
 *
 * tools/livery/shot.mjs drives it from a headless Edge.
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CarModel } from '../../src/car/Model';
import { carById } from '../../src/car/cars';
import { LIVERIES, LIVERY_VOLUME, liveryImage } from '../../src/car/livery';
import { TEAMS, teamEntry } from '../../src/game/Teams';

const q = new URLSearchParams(location.search);
const logEl = document.getElementById('log')!;
const log = (s: string) => { logEl.textContent = s; console.log(s); };

async function save(to: string, body: Blob | string) {
  const r = await fetch('/__save?to=' + encodeURIComponent(to), { method: 'POST', body });
  if (!r.ok) throw new Error('save failed: ' + to);
}
const png = (c: HTMLCanvasElement) => new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('toBlob'))), 'image/png'));
function canvas2d(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')!];
}

const { L, HY, HX } = LIVERY_VOLUME;
const S = 4096;
type Region = 'right' | 'left' | 'top' | 'front' | 'rear';
const REGIONS: Region[] = ['right', 'left', 'top', 'front', 'rear'];
const REG: Record<Region, { x: number; y: number; w: number; h: number; id: number; view: [number, number, number] }> = {
  right: { x: 0, y: 0, w: S, h: S / 4, id: 0, view: [1, 0, 0] },
  left: { x: 0, y: S / 4, w: S, h: S / 4, id: 1, view: [-1, 0, 0] },
  top: { x: 0, y: S / 2, w: S, h: (S * 3) / 8, id: 2, view: [0, 1, 0] },
  front: { x: 0, y: (S * 7) / 8, w: S / 2, h: S / 8, id: 3, view: [0, 0, -1] },
  rear: { x: S / 2, y: (S * 7) / 8, w: S / 2, h: S / 8, id: 4, view: [0, 0, 1] },
};

/** livery-space point (after the car's fit) -> atlas pixel */
function toPx(r: Region, x: number, y: number, z: number): [number, number] {
  const R = REG[r];
  let u = 0, vd = 0;
  if (r === 'right') { u = (L - z) / (2 * L); vd = 1 - y / HY; }
  if (r === 'left') { u = (L + z) / (2 * L); vd = 1 - y / HY; }
  if (r === 'top') { u = (L - z) / (2 * L); vd = (x + HX) / (2 * HX); }
  if (r === 'front') { u = (HX - x) / (2 * HX); vd = 1 - y / HY; }
  if (r === 'rear') { u = (x + HX) / (2 * HX); vd = 1 - y / HY; }
  return [Math.round(R.x + u * R.w), Math.round(R.y + vd * R.h)];
}

const VERT = /* glsl */ `
uniform mat4 toCar; uniform vec3 fit; uniform int region;
varying vec3 vN; varying float vD;
const float L = ${L.toFixed(3)}, HY = ${HY.toFixed(3)}, HX = ${HX.toFixed(3)};
void main() {
  vec3 c = (toCar * vec4(position, 1.0)).xyz;
  vec3 p = vec3(c.x * fit.x, c.y, (c.z - fit.z) * fit.y);
  vN = normalize(mat3(toCar) * normal);
  float u, vu, d;
  if (region == 0) { u = (L - p.z) / (2.0 * L); vu = p.y / HY; d = -p.x / HX; }
  else if (region == 1) { u = (L + p.z) / (2.0 * L); vu = p.y / HY; d = p.x / HX; }
  else if (region == 2) { u = (L - p.z) / (2.0 * L); vu = 1.0 - (p.x + HX) / (2.0 * HX); d = 1.0 - 2.0 * p.y / HY; }
  else if (region == 3) { u = (HX - p.x) / (2.0 * HX); vu = p.y / HY; d = p.z / L; }
  else { u = (p.x + HX) / (2.0 * HX); vu = p.y / HY; d = -p.z / L; }
  vD = d;
  gl_Position = vec4(u * 2.0 - 1.0, vu * 2.0 - 1.0, clamp(d, -1.0, 1.0) * 0.999, 1.0);
}`;
const FRAG = /* glsl */ `
uniform vec3 col; uniform vec3 V; uniform float kind; uniform int pass;
varying vec3 vN; varying float vD;
void main() {
  vec3 n = normalize(vN);
  if (dot(n, V) < 0.0) n = -n;
  if (pass == 1) { gl_FragColor = vec4(n.x, n.y, vD, kind); return; }
  gl_FragColor = vec4(col * (0.4 + 0.6 * dot(n, V)), 1.0);
}`;

/** part kinds, as the template shows them */
const KINDS = [
  { id: 1, name: 'paint (livery goes here)', col: [0.84, 0.84, 0.82] },
  { id: 2, name: 'glass', col: [0.36, 0.56, 0.86] },
  { id: 3, name: 'lights', col: [1.0, 0.76, 0.22] },
  { id: 4, name: 'wheels / tyres', col: [0.09, 0.09, 0.1] },
  { id: 5, name: 'unpainted trim, carbon, grilles', col: [0.32, 0.27, 0.34] },
];

function kindOf(model: CarModel, mesh: THREE.Mesh, mat: THREE.Material): number {
  if (mat === model.paint) return 1;
  if (mat === model.glass) return 2;
  const std = mat as THREE.MeshStandardMaterial;
  if (std.emissive && std.emissive.getHex() !== 0 && std.emissiveIntensity > 0.5) return 3;
  for (let o: THREE.Object3D | null = mesh; o; o = o.parent) if (/wheel|tyre|tire|rim/i.test(o.name)) return 4;
  return 5;
}

async function template() {
  const carId = q.get('car') ?? 'amg';
  const car = carById(carId);
  if (!car) throw new Error('no car ' + carId);
  const model = new CarModel(car.model);
  await model.load('/', false);
  const fit = car.model.liveryFit ?? [1, 1, 0];
  const scene = new THREE.Scene();
  scene.add(model.root);
  model.root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(model.root.matrixWorld).invert();
  const mats: THREE.ShaderMaterial[] = [];
  const meshes: THREE.Mesh[] = [];
  model.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh); });
  for (const m of meshes) {
    const src = Array.isArray(m.material) ? m.material[0] : m.material;
    if (!m.visible || !src || src.visible === false) { m.visible = false; continue; }
    const k = kindOf(model, m, src);
    const sm = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide,
      uniforms: {
        toCar: { value: new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld) },
        fit: { value: new THREE.Vector3(...fit) }, region: { value: 0 },
        col: { value: new THREE.Vector3(...KINDS[k - 1].col) }, V: { value: new THREE.Vector3() },
        kind: { value: k }, pass: { value: 0 },
      },
    });
    mats.push(sm);
    m.material = sm;
    m.frustumCulled = false;
  }
  // hide anything outside a visible hierarchy as the game shows the car from outside
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setClearColor(0x000000, 0);
  const cam = new THREE.Camera();

  const [tc, tg] = canvas2d(S, S);
  const [lc, lg] = canvas2d(S, S);
  const [mc, mg] = canvas2d(S, S);
  mg.fillStyle = '#000'; mg.fillRect(0, 0, S, S);
  const lines = lg.createImageData(S, S);
  const mask = mg.getImageData(0, 0, S, S);

  for (const r of REGIONS) {
    const R = REG[r];
    // background: a metric grid (0.1 m faint, 0.5 m stronger) so shapes can be placed in metres
    tg.fillStyle = '#9aa0a8'; tg.fillRect(R.x, R.y, R.w, R.h);
    const ppm = r === 'front' || r === 'rear' ? [R.w / (2 * HX), R.h / HY] : r === 'top' ? [R.w / (2 * L), R.h / (2 * HX)] : [R.w / (2 * L), R.h / HY];
    for (let step = 0; step < 2; step++) {
      const every = step ? 0.5 : 0.1;
      tg.strokeStyle = step ? 'rgba(40,44,52,0.55)' : 'rgba(40,44,52,0.18)';
      tg.lineWidth = step ? 2 : 1;
      tg.beginPath();
      for (let m = 0; m <= R.w / ppm[0] + 1e-6; m += every) { const x = R.x + (r === 'right' || r === 'top' ? R.w - m * ppm[0] : m * ppm[0]); tg.moveTo(x, R.y); tg.lineTo(x, R.y + R.h); }
      for (let m = 0; m <= R.h / ppm[1] + 1e-6; m += every) { const y = R.y + R.h - m * ppm[1]; tg.moveTo(R.x, y); tg.lineTo(R.x + R.w, y); }
      tg.stroke();
    }
    for (const sm of mats) { sm.uniforms.region.value = R.id; sm.uniforms.V.value.set(...R.view); sm.uniforms.pass.value = 0; }
    renderer.setSize(R.w, R.h, false);
    renderer.render(scene, cam);
    tg.drawImage(renderer.domElement, R.x, R.y);
    // normal / depth / kind pass for the outlines and the mask
    const rt = new THREE.WebGLRenderTarget(R.w, R.h, { type: THREE.FloatType, depthBuffer: true });
    for (const sm of mats) sm.uniforms.pass.value = 1;
    renderer.setRenderTarget(rt);
    renderer.clear();
    renderer.render(scene, cam);
    const px = new Float32Array(R.w * R.h * 4);
    renderer.readRenderTargetPixels(rt, 0, 0, R.w, R.h, px);
    renderer.setRenderTarget(null);
    rt.dispose();
    const at = (x: number, y: number) => ((R.h - 1 - y) * R.w + x) * 4; // GL rows run bottom-up
    for (let y = 0; y < R.h; y++) {
      for (let x = 0; x < R.w; x++) {
        const i = at(x, y), k = Math.round(px[i + 3]);
        const o = ((R.y + y) * S + R.x + x) * 4;
        const mv = k === 1 ? 255 : k > 0 ? 110 : 0;
        mask.data[o] = mask.data[o + 1] = mask.data[o + 2] = mv; mask.data[o + 3] = 255;
        let edge = false;
        for (const [dx, dy] of [[1, 0], [0, 1]]) {
          if (x + dx >= R.w || y + dy >= R.h) continue;
          const j = at(x + dx, y + dy), kj = Math.round(px[j + 3]);
          if (k !== kj) { edge = true; break; }
          if (k === 0) continue;
          if (Math.abs(px[i + 2] - px[j + 2]) > 0.025) { edge = true; break; }
          if (Math.abs(px[i] - px[j]) + Math.abs(px[i + 1] - px[j + 1]) > 0.3) { edge = true; break; }
        }
        if (edge) { lines.data[o] = lines.data[o + 1] = lines.data[o + 2] = 0; lines.data[o + 3] = 255; }
      }
    }
  }
  lg.putImageData(lines, 0, 0);
  mg.putImageData(mask, 0, 0);
  // the outlines over the shaded template too, and region labels
  tg.drawImage(lc, 0, 0);
  tg.font = 'bold 40px sans-serif';
  tg.fillStyle = 'rgba(20,20,24,0.8)';
  for (const r of REGIONS) {
    const R = REG[r];
    const note = { right: 'RIGHT side (x>0): nose at image right', left: 'LEFT side (x<0): nose at image left', top: 'TOP: nose at image right, right side (x>0) at image bottom', front: 'FRONT: car right side at image left', rear: 'REAR: car right side at image right' }[r];
    tg.fillText(note, R.x + 16, R.y + 48);
  }

  const wheels = model.wheelPos.map(([x, y, z]) => [x * fit[0], y, (z - fit[2]) * fit[1]]);
  const info = {
    car: carId,
    size: S,
    volume: { L, HY, HX, note: 'livery space, metres: x right, y up from the ground, z back (nose at -z)' },
    fit: { scaleX: fit[0], scaleZ: fit[1], centreZ: fit[2], note: 'livery point = (x*scaleX, y, (z-centreZ)*scaleZ) of the car-space point' },
    regions: Object.fromEntries(REGIONS.map((r) => {
      const R = REG[r];
      const ppm = r === 'front' || r === 'rear' ? [R.w / (2 * HX), R.h / HY] : r === 'top' ? [R.w / (2 * L), R.h / (2 * HX)] : [R.w / (2 * L), R.h / HY];
      return [r, { x: R.x, y: R.y, w: R.w, h: R.h, pxPerMetre: { across: ppm[0], down: ppm[1] } }];
    })),
    wheelCentres: Object.fromEntries((['right', 'left', 'top'] as Region[]).map((r) => [r, wheels.map((w) => toPx(r, w[0], w[1], w[2]))])),
    wheelOrder: 'FL, FR, RL, RR',
    kinds: KINDS.map(({ id, name }) => ({ id, name })),
    mask: 'mask.png: white = paint, grey = other parts, black = empty',
  };
  const dir = `work/liveries/templates/${carId}/`;
  await save(dir + 'template.png', await png(tc));
  await save(dir + 'lines.png', await png(lc));
  await save(dir + 'mask.png', await png(mc));
  await save(dir + 'info.json', JSON.stringify(info, null, 1));
  log('template saved ' + dir);
}

const VIEWS: { name: string; pos: [number, number, number]; target: [number, number, number]; fov: number; up?: [number, number, number] }[] = [
  { name: 'front 3/4', pos: [-3.5, 1.35, -3.9], target: [0, 0.5, -0.15], fov: 36 },
  { name: 'high front', pos: [-1.5, 3.1, -4.4], target: [0, 0.45, -0.5], fov: 36 },
  { name: 'rear 3/4', pos: [3.7, 1.45, 3.9], target: [0, 0.55, 0.2], fov: 36 },
  { name: 'top', pos: [0, 9.5, 0.001], target: [0, 0, 0], fov: 30, up: [-1, 0, 0] },
  { name: 'right side', pos: [8.2, 0.65, 0], target: [0, 0.6, 0], fov: 23 },
  { name: 'left side', pos: [-8.2, 0.65, 0], target: [0, 0.6, 0], fov: 23 },
  { name: 'front', pos: [0, 0.95, -8.5], target: [0, 0.6, 0], fov: 15 },
  { name: 'rear', pos: [0, 1.05, 8.5], target: [0, 0.6, 0], fov: 15 },
];

async function preview() {
  const key = q.get('livery') ?? 'amg';
  const team = TEAMS.find((t) => t.id === 'gt-' + key);
  if (!team) throw new Error('no team gt-' + key);
  const car = carById(team.car)!;
  const e = teamEntry(team, 0);
  const hi = q.get('hi') !== '0';
  const procedural = q.has('procedural');
  const image = q.get('img') ?? 'liveries/' + key;
  const livery = { ...LIVERIES[e.livery], image: procedural ? undefined : image };
  const model = new CarModel(car.model);
  await model.load('/', false);
  if (livery.image) await liveryImage(livery.image, hi);
  model.repaint(e.paint, livery, hi);
  await new Promise((r) => setTimeout(r, 50));

  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x2b2e34);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.9;
  const sun = new THREE.DirectionalLight(0xffffff, 1.5);
  sun.position.set(3, 7, -2);
  scene.add(sun, new THREE.HemisphereLight(0xdfe6ff, 0x3a3530, 0.5));
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ color: 0x4a4d52, roughness: 0.92 }));
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor, model.root);

  const custom = q.get('cam')?.split(',').map(Number);
  const views = custom && custom.length >= 7
    ? [{ name: 'custom', pos: [custom[0], custom[1], custom[2]] as [number, number, number], target: [custom[3], custom[4], custom[5]] as [number, number, number], fov: custom[6] }]
    : VIEWS;
  const [vw, vh] = custom ? [1600, 1000] : [960, 600];
  const cols = custom ? 1 : 4;
  const [oc, og] = canvas2d(vw * cols, vh * Math.ceil(views.length / cols));
  renderer.setSize(vw, vh, false);
  const camera = new THREE.PerspectiveCamera(30, vw / vh, 0.05, 100);
  views.forEach((v, i) => {
    camera.fov = v.fov;
    camera.up.set(...(('up' in v && v.up) || [0, 1, 0]) as [number, number, number]);
    camera.position.set(...v.pos);
    camera.lookAt(...v.target);
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    const x = (i % cols) * vw, y = Math.floor(i / cols) * vh;
    og.drawImage(renderer.domElement, x, y);
    og.fillStyle = 'rgba(255,255,255,0.75)';
    og.font = '16px sans-serif';
    og.fillText(v.name, x + 10, y + 22);
  });
  const out = q.get('out') ?? `work/liveries/${key}/preview.png`;
  await save(out, await png(oc));
  log('preview saved ' + out);
}

async function main() {
  const mode = q.get('mode') ?? 'preview';
  if (mode === 'template') await template();
  else await preview();
}

const errOut = () => (q.get('out') ?? `work/liveries/${q.get('mode') === 'template' ? 'templates/' + (q.get('car') ?? 'x') : q.get('livery') ?? 'x'}/run`) + '.error.txt';
window.addEventListener('error', (ev) => { save(errOut(), String(ev.error?.stack ?? ev.message)).catch(() => {}); });
main().catch((err) => {
  log('error: ' + err);
  save(errOut(), String(err?.stack ?? err)).catch(() => {});
});
