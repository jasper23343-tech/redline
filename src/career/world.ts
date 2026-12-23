import * as T from 'three';
import { driverEye } from './kartDash';
import { DEFAULT_SETTINGS, budget, loadSettings } from '../core/settings';
import { hazeUniforms } from '../gfx/Atmosphere';
import { analyzeHdri } from '../gfx/Hdri';
import { SunLighting } from '../gfx/Lighting';
import { tagReflective } from '../gfx/Mirror';
import { getNoiseTexture } from '../gfx/noise';
import { PostFX } from '../gfx/Post';
import { gfxState } from '../gfx/state';
import { RainFx, WEATHER } from '../gfx/Weather';
import { Forest } from '../world/env/Forest';
import { loadHDR, loadManifest } from '../world/env/assets';
import { loadImpostors } from '../world/env/photo';
import { cars } from './scene/cars';
import { loadBrands } from './brand';
import { cockpit, cockpitBrands, driverCamera } from './scene/cockpit';
import { effects, lens } from './scene/fx';
import { ground } from './scene/ground';
import { look as lookOf } from './scene/looks';
import { trackside } from './scene/trackside';
import type { Heat } from './sim';
import { wrap } from './road';
import { spray } from './spray';
import { venue } from './state';
import { addVenue } from './venues';
import { verge } from './verge';

/** Cameras a class offers, in the order the C key steps through them. */
export const views = (kart: boolean) => (kart ? ['Chase', 'Far', 'Helmet', 'Bumper'] : ['Chase', 'Far', 'T-cam', 'Nose']);

export async function world(canvas: HTMLCanvasElement, h: Heat, progress: (text: string) => void = () => {}) {
  const query = new URLSearchParams(location.search), settings = { ...DEFAULT_SETTINGS, ...loadSettings() };
  if (query.has('light')) settings.quality = 'low';
  const b = budget(settings.quality), rd = h.road, id = venue(h.c), wet = h.wet, look = lookOf(id, wet), kart = rd.kart;
  const renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.toneMapping = T.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.info.autoReset = false;
  const dpr = () => Math.min(devicePixelRatio, b.maxPixelRatio, 1920 / innerWidth);
  renderer.setPixelRatio(dpr());
  renderer.setSize(innerWidth, innerHeight, false);
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 9000);

  progress('Reading the sky');
  const manifest = await loadManifest();
  const lighting = new SunLighting(scene, renderer, getNoiseTexture());
  hazeUniforms.fogParams.y = 40;
  const [hdr, impostors] = await Promise.all([
    !look.night && !wet && manifest ? loadHDR(manifest.hdris.kloppenheim_06_puresky) : null,
    manifest ? loadImpostors(manifest, 4, settings.quality === 'low' ? 0.5 : 0.7) : null,
  ]);
  if (hdr) lighting.setHdri(analyzeHdri(hdr));
  lighting.setWeather(WEATHER[look.weather]);
  lighting.setTime(look.hour);
  if (look.night) {
    // the course is lit by its masts: a high, broad, shadow-casting key
    lighting.sun.color.set(0xfff0da);
    lighting.sun.intensity = 7.5;
    lighting.keyDirW.set(0.22, 1, -0.16).normalize();
    lighting.hemi.color.setRGB(0.75, 0.86, 1);
    lighting.hemi.intensity = 1.6;
    lighting.sunLight.set(3, 2.8, 2.5);
    gfxState.exposure = 1.25;
    lighting.fog.density *= 0.6;
  }
  // bounce from asphalt and dust, not from a sunlit meadow
  lighting.hemi.groundColor.setRGB(0.3, 0.28, 0.25);
  lighting.setShadows(true, b.shadowMap, kart ? 42 : b.shadowRange);
  const level = look.night ? 0.75 : wet ? 0.42 : 1;

  progress('Laying the circuit');
  const land = await ground(rd, look, wet, h.plan.ideal);
  scene.add(land.group);
  progress('Building the grandstands');
  await new Promise((r) => setTimeout(r));
  const sites = addVenue(scene, rd, id, look.night || look.hour > 18.3, land, wet);
  const side = trackside(h, land, look, id, sites);
  side.crowd.setDetail(settings.quality === 'low' ? 0.6 : 1);
  scene.add(side.group);
  // masts light a course from all sides, so at night only the cars throw a shadow
  if (look.night) scene.traverse((o) => { if ((o as T.Mesh).isMesh) o.castShadow = false; });
  let forest: Forest | null = null;
  if (impostors && side.trees.length) {
    forest = new Forest({ impostors, atlas: null, trees: new Float32Array(), sunDirW: lighting.keyDirW, sunLight: lighting.sunLight } as unknown as ConstructorParameters<typeof Forest>[0]);
    const tiles = new Map<string, typeof side.trees>();
    for (const t of side.trees) {
      const key = Math.floor(t.x / 256) + ',' + Math.floor(t.z / 256);
      (tiles.get(key) ?? tiles.set(key, []).get(key)!).push(t);
    }
    for (const [key, list] of tiles) {
      const [i, j] = key.split(',').map(Number), x = (i + 0.5) * 256, z = (j + 0.5) * 256;
      const at = new Float32Array(list.length * 4), size = new Float32Array(list.length * 4);
      list.forEach((t, n) => {
        const m = impostors[t.code >> 2].meta;
        at.set([t.x - x, t.y, t.z - z, t.seed * 6.283], n * 4);
        size.set([t.h * (m.tileW / m.tileH) * (0.8 + 0.3 * ((t.seed * 7) % 1)), t.h, t.code, t.seed], n * 4);
      });
      forest.addChunk(i, j, x, z, at, size, list.length);
    }
    forest.setDistance(b.treeDistance);
    forest.setMSAA(false);
    scene.add(forest.group);
  }

  progress('Rolling out the cars');
  const field = await cars(scene, h);
  await document.fonts?.load('800 40px "Saira Variable"').catch(() => {});
  if (!kart) await loadBrands(cockpitBrands(h));
  const cabin = kart ? null : cockpit(field.you, h), seat = kart ? null : driverCamera(h.k);
  const fx = effects(scene, h, level), drops = wet ? lens(renderer, kart) : null;
  const low = settings.quality === 'low';
  const bare = (s: number, sideOf: number) => rd.street || rd.trap === 2 || (rd.trap === 1 && land.trap[sideOf < 0 ? 0 : 1][rd.index(s)] > 0.3);
  const grass = ['meadow', 'dry'].includes(look.land) ? verge(scene, rd, low, bare) : null;
  const mist = wet ? spray(scene, h, low, level) : null;
  cam.layers.enable(1);
  const rain = wet ? new RainFx() : null;
  if (rain) { rain.set(0.7, new T.Color(0.55, 0.6, 0.66)); scene.add(rain.mesh); }

  // racing line as chevrons on the road
  const COUNT = kart ? 40 : 64, gap = kart ? 1.6 : 3.2;
  const arrow = new T.BufferGeometry();
  const wide = kart ? 0.26 : 0.42, long = kart ? 0.55 : 1.15;
  arrow.setAttribute('position', new T.Float32BufferAttribute([-long * 0.5, 0, -wide, 0, 0, -wide, long * 0.5, 0, 0, 0, 0, 0, -long * 0.5, 0, wide, 0, 0, wide], 3));
  arrow.setIndex([0, 3, 1, 1, 3, 2, 0, 4, 3, 4, 5, 3, 5, 2, 3, 0, 3, 4]);
  const line = new T.InstancedMesh(arrow, new T.MeshBasicMaterial({ transparent: true, opacity: 0.75, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }), COUNT);
  line.setColorAt(0, new T.Color());
  line.frustumCulled = false; line.renderOrder = 2;
  scene.add(line);
  // practice gates
  const post = new T.InstancedMesh(new T.BoxGeometry(0.09, 1.5, 0.09), new T.MeshBasicMaterial(), Math.max(1, h.gates.length * 2));
  h.gates.forEach((g, i) => [-1, 1].forEach((e, j) => {
    const { p } = rd.at(g.s, g.t + e * (kart ? 1.05 : 1.7));
    post.setMatrixAt(i * 2 + j, new T.Matrix4().setPosition(p.x, p.y + 0.75, p.z));
    post.setColorAt(i * 2 + j, new T.Color());
  }));
  post.visible = h.gates.length > 0; post.frustumCulled = false;
  scene.add(post);

  tagReflective(land.group); tagReflective(side.group); tagReflective(lighting.sky.mesh); tagReflective(lighting.sun); tagReflective(lighting.hemi);
  if (forest) tagReflective(forest.group);
  const post3 = new PostFX(renderer, scene, cam, { ...settings, bloom: true, shadows: true });
  field.update(0, cam, 1e4);
  post3.setMotionBody(field.you);
  post3.probe.tag();

  // ---------------------------------------------------------------- resolution
  const steps = [1, 0.87, 0.75, 0.64];
  let step = 0, time = 0, frames = 0, slow = 0, fast = 0;
  function resize() {
    renderer.setPixelRatio(dpr() * steps[step]);
    renderer.setSize(innerWidth, innerHeight, false);
    post3.setSize(innerWidth, innerHeight);
    cam.aspect = innerWidth / innerHeight;
    cam.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);
  function adapt(dt: number) {
    if (document.hidden || dt <= 0 || dt > 0.25) { time = frames = 0; return; }
    time += dt;
    if (++frames && time < 1) return;
    const fps = frames / time;
    time = frames = 0;
    slow = fps < 50 ? slow + 1 : 0;
    fast = fps > 58 ? fast + 1 : 0;
    const next = slow >= 2 && step < 3 ? step + 1 : fast >= 6 && step > 0 ? step - 1 : step;
    if (next !== step) { step = next; slow = fast = 0; resize(); }
  }

  // ---------------------------------------------------------------- cameras
  const eye = new T.Vector3(), aim = new T.Vector3(), at = new T.Vector3(), up = new T.Vector3(), tint = new T.Color(), place = new T.Matrix4();
  let swing = NaN, squat = 0, lean = 0, shake = 0, before = -1, tick = 0;
  function shoot(dt: number, mode: number, back: boolean) {
    const { p, yaw } = field.pose, v = h.you.v, ease = (k: number) => (dt > 0 ? 1 - Math.exp(-dt * k) : 0);
    const inside = mode >= 2;
    for (const o of field.heads) o.visible = !(kart && mode === 2);
    if (!(Math.abs(swing) < 1e9) || mode !== before) swing = yaw;
    swing += Math.atan2(Math.sin(yaw - swing), Math.cos(yaw - swing)) * ease(inside ? 40 : 18);
    squat += (h.ax - squat) * ease(5);
    lean += (h.ay - lean) * ease(5);
    shake += ((h.surface === 'road' ? v * 0.00006 : h.surface === 'kerb' ? 0.012 : 0.02 * Math.min(1, v / 20)) - shake) * ease(10);
    tick += dt * (18 + v * 0.35);
    if (seat && mode === 2 && !back) return sit(dt, v);
    const slope = Math.atan(rd.sample(rd.grade, h.you.s)), a = swing + (back ? Math.PI : 0), c = Math.cos(a), s = Math.sin(a);
    const rig = kart
      ? [[2.75, 1.28, 6, 0.42, 60], [4.1, 1.9, 8, 0.4, 58], [driverEye.distance, driverEye.height, 9, driverEye.height-(9+driverEye.distance)*Math.tan(driverEye.pitch), driverEye.fov], [-0.95, 0.3, 14, 0.24, 78]][mode]
      : [[5.35, 1.78, 11, 0.72, 58], [7.6, 2.55, 14, 0.8, 56], [-0.05, 1.27, 16, 0.5, 66], [-1.7, 0.62, 18, 0.55, 74]][mode];
    const [dist, high, ahead, target, fov] = rig, pull = inside ? 0 : squat * (kart ? 0.012 : 0.02) + v * (kart ? 0.008 : 0.006);
    const rise = Math.sin(slope) * (back ? -1 : 1), jx = Math.sin(tick * 1.7) * shake, jy = Math.sin(tick * 2.3 + 1) * shake;
    // looking back from the car means looking over the rear wing
    const d = back && inside ? (kart ? -dist + 0.2 : -0.75) : dist + pull;
    eye.set(p.x - c * d - s * (jx + (inside ? 0 : -lean * 0.004)), p.y + (back && inside && !kart ? 1.42 : high) - rise * d + jy, p.z - s * d + c * (jx + (inside ? 0 : -lean * 0.004)));
    aim.set(p.x + c * ahead, p.y + target + rise * ahead + jy * 0.6, p.z + s * ahead);
    cam.position.copy(eye);
    up.set(-s, 0, c).multiplyScalar(lean * (inside ? 0.0016 : 0.0009)).add(at.set(0, 1, 0)).normalize();
    cam.up.copy(up);
    cam.lookAt(aim);
    const want = fov + Math.min(1, v / (kart ? 34 : 88)) ** 2 * (inside ? 8 : 12), near = kart && mode===2 && !back ? driverEye.near : inside ? 0.12 : 0.3;
    if (Math.abs(cam.fov - want) > 0.03 || cam.near !== near) { cam.fov += (want - cam.fov) * (mode !== before ? 1 : ease(5) || 1); cam.near = near; cam.updateProjectionMatrix(); }
    before = mode;
  }
  /** The driver's eyes ride on the car. The head takes part of the pitch and settles late in yaw. */
  function sit(dt: number, v: number) {
    const { eye: from, pitch, fov } = seat!, body = field.you, n = Math.sin(tick * 2.3 + 1) * shake * 0.16;
    cam.position.copy(from).applyEuler(body.rotation).add(body.position);
    cam.rotation.set(body.rotation.x + pitch + n * 0.3, -Math.PI / 2 - swing, body.rotation.z * 0.7, 'YXZ');
    cam.up.set(0, 1, 0);
    const want = fov + Math.min(1, v / 88) ** 2 * 5;
    if (Math.abs(cam.fov - want) > 0.03 || cam.near !== 0.1) { cam.fov += (want - cam.fov) * (before !== 2 ? 1 : 1 - Math.exp(-dt * 5) || 1); cam.near = 0.1; cam.updateProjectionMatrix(); }
    before = 2;
  }

  function guide() {
    line.visible = h.c.assists.line > 0 && !h.finished && !h.you.lane;
    if (line.visible) {
      const s0 = Math.floor(h.you.s / gap) * gap;
      for (let i = 0; i < COUNT; i++) {
        const s = s0 + (i + 1.5) * gap, { p, a } = rd.at(s, rd.sample(rd.line, s));
        // what the car could still slow down to by the time it gets there
        const reach = Math.max(0, s - h.you.s), brake = kart ? 10 : 24, can = Math.sqrt(Math.max(0, h.you.v ** 2 - 2 * brake * reach * 0.55));
        const over = can - h.recommended(s), corner = Math.abs(rd.sample(rd.lineCurve, s)) > (kart ? 0.02 : 0.005) || over > -3;
        const pitch = Math.atan(rd.sample(rd.grade, s)), show = h.c.assists.line === 2 || corner ? 1 : 0;
        place.makeRotationFromEuler(new T.Euler(0, -a, pitch, 'YXZ')).scale(at.setScalar(show)).setPosition(p.x, p.y + 0.035, p.z);
        line.setMatrixAt(i, place);
        line.setColorAt(i, over > 1.5 ? tint.setRGB(1.6, 0.08, 0.05) : over > -2.5 ? tint.setRGB(1.5, 0.75, 0.04) : tint.setRGB(0.12, 1.2, 0.4));
      }
      line.instanceMatrix.needsUpdate = true;
      line.instanceColor!.needsUpdate = true;
    }
    if (post.visible) {
      h.gates.forEach((g, i) => { for (const j of [0, 1]) post.setColorAt(i * 2 + j, g.hit > 0 ? tint.setRGB(0.1, 2.4, 0.5) : g.hit < 0 ? tint.setRGB(2.4, 0.1, 0.06) : tint.setRGB(0.3, 1.5, 3)); });
      post.instanceColor!.needsUpdate = true;
    }
  }

  function draw(dt: number, mode: number, back = false, rpm=.24, steer=h.steer) {
    adapt(dt);
    field.update(dt, cam, kart ? 260 : 700, rpm, steer);
    cabin?.update(dt, mode === 2 && !back, steer);
    shoot(dt, mode, back);
    grass?.(wrap(h.you.s, rd.L));
    side.update();
    guide();
    fx(dt, field.pose.p);
    side.crowd.update(dt, cam, field.pose.p);
    forest?.update(dt, cam);
    rain?.update(dt, cam);
    mist?.(mode !== 0);
    lighting.update(dt, cam, field.pose.p);
    post3.taa.others = field.near();
    post3.taa.ground = 0.6;
    post3.taa.shutter = low ? 0 : 0.42 * T.MathUtils.smoothstep(h.you.v, 14, 55) * Math.min(1, 1 / (60 * Math.max(dt, 0.001)));
    renderer.info.reset();
    post3.render(dt);
    if (mode >= 2 && !back) drops?.(dt, h.you.v);
  }
  progress('Warming the tyres');
  shoot(0, 0, false);
  const keep = renderer.getRenderTarget();
  renderer.setRenderTarget(post3.sceneTarget);
  await renderer.compileAsync(scene, cam);
  renderer.setRenderTarget(keep);

  return {
    draw, renderer, scene, cam, post: post3, land,
    stats: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, step, trees: side.trees.length, fans: side.crowd.fans }),
    dispose() {
      window.removeEventListener('resize', resize);
      field.dispose();
      cabin?.dispose();
      const gone = new Set<{ dispose(): void }>();
      scene.traverse((o) => {
        const m = o as T.Mesh;
        if (!m.geometry) return;
        gone.add(m.geometry);
        for (const q of [m.material].flat()) if (q) { gone.add(q); for (const v of Object.values(q)) if (v instanceof T.Texture) gone.add(v); }
        if (o instanceof T.InstancedMesh) o.dispose();
      });
      for (const t of [...land.textures, ...side.textures, hdr, ...(impostors ?? []).flatMap((q) => [q.albedo, q.normal])]) if (t) gone.add(t);
      gone.forEach((q) => q.dispose());
      post3.probe.enabled = false;
      post3.composer.dispose();
      lighting.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
