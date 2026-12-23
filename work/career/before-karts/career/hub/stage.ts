import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { finishCar } from '../carFinish';
import { colors } from '../state';
import { seatHelmet } from '../paddock';
import { dropFigure, figure, type Pose } from './figure';

/** What stands behind the menus. `shift` moves it sideways, as a share of the width. */
export type Spec =
  | { kind: 'none' }
  | { kind: 'car'; tier: number; team: number; shift?: number; driver?: boolean }
  | { kind: 'driver'; team: number; shift?: number; other?: number; pose?: Pose }
  | { kind: 'podium'; order: number[]; shift?: number };

function release(root: T.Object3D) {
  const resources = new Set<T.Material | T.Texture | T.BufferGeometry>();
  root.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    if (!o.userData.shared) resources.add(o.geometry);
    for (const m of [o.material].flat()) {
      resources.add(m);
      for (const t of Object.values(m)) if (t instanceof T.Texture) resources.add(t);
    }
  });
  resources.forEach((r) => r.dispose());
}
function texture(draw: (p: CanvasRenderingContext2D) => void, high = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = high;
  draw(canvas.getContext('2d')!);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}
async function car(tier: number, team: number) {
  const { scene: model } = await new GLTFLoader().loadAsync('./career/class' + tier + '.glb');
  seatHelmet(model);
  const finishes: Record<string, number> = { Gold: 0xffbf26, Carbon: 0x15191f, Glass: 0x112638, Ivory: 0xf4ecdb };
  model.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    // finishCar installs per-mesh shader hooks. GLTF can share one paint across panels.
    if (o.material instanceof T.MeshStandardMaterial) o.material = o.material.clone();
    for (const m of [o.material].flat()) {
      if (!(m instanceof T.MeshStandardMaterial)) continue;
      if (finishes[m.name]) {
        m.color.set(finishes[m.name]);
        m.roughness = 0.38;
      }
      if (['Team', 'Body', 'Mono1', 'Casco2'].includes(m.name)) m.color.set(colors[team]);
    }
  });
  finishCar(model, tier, team * 2);
  const box = new T.Box3().setFromObject(model, true), center = box.getCenter(new T.Vector3());
  const scale = (tier ? 2.85 : 2.25) / box.getSize(new T.Vector3()).z, mount = new T.Group();
  mount.scale.setScalar(scale);
  model.position.sub(new T.Vector3(center.x, box.min.y, center.z));
  mount.add(model);
  // Share finished materials with the virtual image below the floor.
  const mirror = mount.clone();
  mirror.scale.y *= -1;
  const out = new T.Group();
  out.add(mount, mirror);
  return out;
}
async function person(team: number, pose: Pose) {
  const f = await figure(team, pose);
  f.traverse((o) => { o.userData.shared = true; });
  f.rotation.y = Math.PI;
  return f;
}
function trophy() {
  const gold = new T.MeshStandardMaterial({ color: 0xf2c14e, metalness: 1, roughness: 0.2 }), dark = new T.MeshStandardMaterial({ color: 0x15171c, roughness: 0.4 });
  const cup = new T.Mesh(new T.LatheGeometry([[0.001, 0.12], [0.03, 0.12], [0.045, 0.14], [0.018, 0.18], [0.02, 0.22], [0.09, 0.3], [0.13, 0.4], [0.135, 0.44], [0.12, 0.44], [0.1, 0.36], [0.001, 0.28]].map(([x, y]) => new T.Vector2(x, y)), 40), gold);
  const g = new T.Group(), foot = new T.Mesh(new T.CylinderGeometry(0.07, 0.085, 0.12, 32), dark);
  foot.position.y = 0.06;
  g.add(cup, foot);
  for (const s of [-1, 1]) {
    const ear = new T.Mesh(new T.TorusGeometry(0.055, 0.009, 10, 24), gold);
    ear.position.set(s * 0.145, 0.36, 0);
    g.add(ear);
  }
  g.traverse((o) => { o.castShadow = true; });
  return g;
}
const STEPS = [[0, 0.62], [-1.12, 0.4], [1.12, 0.26]];
async function podium(order: number[]) {
  const out = new T.Group(), grey = new T.MeshStandardMaterial({ color: 0x23262d, roughness: 0.35, metalness: 0.4 });
  const people = await Promise.all(order.slice(0, 3).map((team, i) => person(team, (['Trophy', 'Fist', 'Stand'] as const)[i])));
  people.forEach((f, i) => {
    const w = 1.08, [x, h] = STEPS[i], high = Math.round((512 * h) / w), face = texture((p) => {
      p.fillStyle = '#16181d'; p.fillRect(0, 0, 512, high);
      const g = p.createLinearGradient(0, 0, 512, 0);
      g.addColorStop(0, '#e8274b'); g.addColorStop(1, '#6a1fb0');
      p.fillStyle = g; p.fillRect(0, 0, 512, 26);
      p.fillStyle = '#fff'; p.font = `900 ${high * 0.72}px "Saira Variable", Arial`; p.textAlign = 'center'; p.textBaseline = 'middle';
      p.fillText(String(i + 1), 256, 13 + high * 0.54);
    }, high);
    const front = new T.MeshStandardMaterial({ map: face, roughness: 0.4, metalness: 0.2 });
    const box = new T.Mesh(new T.BoxGeometry(w, h, 0.95), [grey, grey, grey, grey, grey, front]);
    box.position.set(-x, h / 2, 0);
    box.receiveShadow = true;
    f.position.set(-x, h, 0);
    f.rotation.y = Math.PI + [0, 0.12, -0.14][i];
    out.add(box, f);
  });
  const cup = trophy();
  cup.position.set(0, STEPS[0][1] + 1.83, -0.1);
  cup.scale.setScalar(0.95);
  out.add(cup);
  return out;
}

export function stage(host: HTMLElement) {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  host.append(renderer.domElement);
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(26, 1, 0.05, 80), set = new T.Group(), spin = new T.Group();
  const rim = new T.DirectionalLight(0xffffff, 4), key = new T.DirectionalLight(0xfff4ea, 2.9), pink = new T.DirectionalLight(0xff2f5f, 3.2);
  rim.position.set(-2.6, 2.4, 3);
  pink.position.set(3.5, 1.6, 2.6);
  key.position.set(2.6, 4.6, -4);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -2.6, right: 2.6, top: 3, bottom: -1.6, near: 1, far: 14 });
  key.shadow.normalBias = 0.012;
  key.shadow.radius = 4;
  scene.add(set, key, rim, pink, new T.HemisphereLight(0xe8eeff, 0x5d5560, 1.05));
  const studio = texture((p) => {
    p.fillStyle = '#171a20';
    p.fillRect(0, 0, 512, 512);
    p.shadowBlur = 12;
    p.shadowColor = p.fillStyle = '#fff';
    for (const y of [75, 126, 188]) for (let x = 0; x < 512; x += 128) p.fillRect(x + 6, y, 116, 12);
  });
  studio.mapping = T.EquirectangularReflectionMapping;
  scene.environment = studio;
  scene.environmentIntensity = 0.85;
  const floorMap = texture((p) => {
    const g = p.createRadialGradient(256, 256, 0, 256, 256, 256);
    for (const [at, color] of [[0, '#020305'], [0.16, '#08090cf4'], [0.4, '#1d1f25e8'], [0.72, '#14151a88'], [1, '#14151a00']] as const) g.addColorStop(at, color);
    p.fillStyle = g;
    p.fillRect(0, 0, 512, 512);
  });
  const floor = new T.Mesh(new T.PlaneGeometry(9, 9), new T.MeshBasicMaterial({ map: floorMap, transparent: true, toneMapped: false }));
  floor.rotation.x = -Math.PI / 2;
  const shade = new T.Mesh(new T.PlaneGeometry(9, 9), new T.ShadowMaterial({ opacity: 0.45 }));
  shade.rotation.x = -Math.PI / 2;
  shade.position.y = 0.003;
  shade.receiveShadow = true;
  scene.add(floor, shade);
  const flakes = 260, paper = new T.InstancedMesh(new T.PlaneGeometry(0.03, 0.05), new T.MeshBasicMaterial({ side: T.DoubleSide }), flakes);
  const seeds = Array.from({ length: flakes }, () => [Math.random(), Math.random(), Math.random(), Math.random()]);
  seeds.forEach((r, i) => paper.setColorAt(i, new T.Color(['#e8274b', '#ffd34d', '#f5f5f5', '#8a3df0', '#19c9ac'][i % 5])));
  paper.visible = false;
  paper.frustumCulled = false;
  scene.add(paper);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)'), pose = new T.Object3D();
  let frame = 0, version = 0, identity = '', last = 0, dead = false, spec: Spec = { kind: 'none' };

  function draw(now = performance.now()) {
    cancelAnimationFrame(frame);
    if (dead || document.hidden) return;
    if (now - last > 30 || !last) {
      const t = reduced.matches ? 0 : now / 1000;
      if (spec.kind === 'car') spin.rotation.y = -0.96 + 0.07 * Math.sin(t * 0.31);
      // people shift their weight a little
      set.children.forEach((o, i) => { if (o.userData.idle) o.rotation.y = o.userData.idle + 0.035 * Math.sin(t * 0.55 + i * 2); });
      if (paper.visible) {
        seeds.forEach(([a, b, c, d], i) => {
          const y = 3.2 - ((t * (0.35 + 0.25 * d) + b * 3.4) % 3.4);
          pose.position.set((a - 0.5) * 6 + 0.12 * Math.sin(t * 1.4 + d * 9), y, -1.2 + c * 2.6);
          pose.rotation.set(t * (1 + d * 2) + a * 6, t * (0.6 + c) + b * 6, c * 6);
          pose.updateMatrix();
          paper.setMatrixAt(i, pose.matrix);
        });
        paper.instanceMatrix.needsUpdate = true;
      }
      renderer.render(scene, camera);
      last = now;
    }
    if (!reduced.matches && spec.kind !== 'none') frame = requestAnimationFrame(draw);
  }
  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    const wide = w / h, tall = Math.max(1, 1.7 / wide);
    camera.aspect = wide;
    if (spec.kind === 'podium') {
      camera.position.set(0, 1.5, -10.2 * Math.max(1, 1.5 / wide));
      camera.lookAt(0, 0.88, 0);
    } else if (spec.kind === 'driver') {
      const two = spec.other !== undefined;
      camera.position.set(0, 1.42, two ? -4.5 : -3.7);
      camera.lookAt(0, two ? 0.98 : 1.1, 0);
    } else {
      camera.position.set(0, 1.2 * 1.3 + 0.35, -4.6 * 1.42 * tall);
      camera.lookAt(0, 0.46, 0);
    }
    const shift = 'shift' in spec && innerWidth >= 900 ? (spec.shift ?? 0) : 0;
    camera.setViewOffset(w, h, -shift * w, 0, w, h);
    camera.updateProjectionMatrix();
    if (spec.kind === 'podium') {
      // tell the page where the steps are, so the names sit under them
      camera.updateMatrixWorld();
      STEPS.forEach(([x], i) => host.parentElement!.style.setProperty('--step' + (i + 1), ((new T.Vector3(-x, 0, -0.47).project(camera).x + 1) / 2) * w + 'px'));
    }
    last = 0;
    draw();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  document.addEventListener('visibilitychange', resize);
  reduced.addEventListener('change', resize);
  function clear() {
    set.children.forEach((o) => { if (o.userData.person) dropFigure(o); });
    release(set);
    set.clear();
    spin.clear();
  }
  return {
    async show(next: Spec) {
      const id = JSON.stringify(next);
      if (identity === id) return;
      identity = id;
      const token = ++version;
      if (next.kind === 'none') {
        spec = next;
        clear();
        paper.visible = false;
        host.dataset.model = 'none';
        renderer.clear();
        return;
      }
      try {
        await document.fonts.load('italic 800 40px "Saira Variable"');
        const things: T.Object3D[] = [];
        if (next.kind === 'car') {
          things.push(await car(next.tier, next.team));
          if (next.driver && next.tier) {
            // standing by the nose, to the scale of the car
            const f = await person(next.team, 'Stand');
            f.scale.setScalar(0.56);
            f.position.set(0.98, 0, 0.62);
            f.userData.idle = Math.PI + 0.22;
            things.push(f);
          }
        } else if (next.kind === 'driver') {
          const f = await person(next.team, next.pose ?? 'Stand');
          f.userData.idle = Math.PI - (next.other === undefined ? 0.28 : 0.2);
          things.push(f);
          if (next.other !== undefined) {
            f.position.set(0.31, 0, 0);
            const g = await person(next.other, 'Stand');
            g.position.set(-0.33, 0, 0.35);
            g.userData.idle = Math.PI + 0.3;
            things.push(g);
          }
        } else things.push(await podium(next.order));
        if (token !== version) {
          things.forEach(release);
          return;
        }
        clear();
        spec = next;
        if (next.kind === 'car') {
          spin.add(things.shift()!);
          set.add(spin);
        }
        if (things.length) set.add(...things);
        paper.visible = next.kind === 'podium';
        rim.color.set(next.kind === 'podium' ? 0xbfd0ff : colors[next.team]);
        host.dataset.model = next.kind;
        resize();
      } catch (error) {
        console.error(error);
        if (token === version) host.dataset.model = 'unavailable';
      }
    },
    dispose() {
      dead = true;
      version++;
      cancelAnimationFrame(frame);
      observer.disconnect();
      document.removeEventListener('visibilitychange', resize);
      reduced.removeEventListener('change', resize);
      release(scene);
      studio.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}
