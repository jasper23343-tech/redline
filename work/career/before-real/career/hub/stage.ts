import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { finishCar } from '../carFinish';
import { lookOf, nameOf, numberOf, teamPaint, type Career, type Look } from '../state';
import { dressKart, shells } from '../kartKit';
import { dropFigure, figure, lookTo, type Pose } from './figure';

/** Somebody standing in the menus. */
export type Person = { look: Look; tier: number; team: number; name: string; number: number; pose?: Pose };
export const personOf = (c: Career, id: number, pose?: Pose): Person => ({ look: lookOf(c, id), tier: c.tier, team: id >> 1, name: nameOf(c, id), number: numberOf(c, id), pose });
/**
 * What stands behind the menus. `shift` moves it sideways, as a share of the width.
 * `frame` is how close the camera is: head to toe, waist up, or the face for the editor.
 */
export type Spec =
  | { kind: 'none' }
  | { kind: 'car'; tier: number; team: number; shift?: number; driver?: Person; /** paint for the car when nobody stands next to it */ look?: Look; number?: number }
  | { kind: 'driver'; people: Person[]; shift?: number; frame?: 'full' | 'waist' | 'face' }
  | { kind: 'podium'; people: Person[]; shift?: number };

function release(root: T.Object3D) {
  const resources = new Set<T.Material | T.Texture | T.BufferGeometry>();
  root.traverse((o) => {
    // people free their own parts in dropFigure
    if (!(o instanceof T.Mesh) || o.userData.shared) return;
    resources.add(o.geometry);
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
async function car({ tier, team, driver, look = driver?.look, number = driver?.number }: Extract<Spec, { kind: 'car' }>) {
  const [{ scene: model }, bodies] = await Promise.all([new GLTFLoader().loadAsync('./career/class' + tier + '.glb'), tier ? undefined : shells([team])]);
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
      if (['Team', 'Body', 'Mono1', 'Casco2'].includes(m.name)) m.color.set(teamPaint(tier, team));
    }
  });
  if (bodies) dressKart(model, bodies.get(team)!, team * 2, { look, number });
  finishCar(model, tier, team * 2, false, number);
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
async function person(who: Person, pose = who.pose ?? 'Stand') {
  const f = await figure(who, pose);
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
async function podium(order: Person[]) {
  const out = new T.Group(), grey = new T.MeshStandardMaterial({ color: 0x23262d, roughness: 0.35, metalness: 0.4 });
  const people = await Promise.all(order.slice(0, 3).map((who, i) => person(who, (['Trophy', 'Fist', 'Stand'] as const)[i])));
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
  cup.position.set(0, STEPS[0][1] + 1.86, -0.12);
  cup.scale.setScalar(0.95);
  out.add(cup);
  return out;
}

export function stage(host: HTMLElement) {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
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
  const sky = new T.HemisphereLight(0xe8eeff, 0x5d5560, 1.05);
  scene.add(set, key, key.target, rim, pink, sky);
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

  /** Cars and the podium stand in a bright studio. People get a soft key from the front left and a rim in the team colour. */
  function light() {
    const people = spec.kind === 'driver', close = people && spec.kind === 'driver' ? { full: 1.25, waist: 0.95, face: 0.34 }[spec.frame ?? 'full'] : 2.6, high = close < 1 ? (close < 0.5 ? 1.62 : 1.35) : 1;
    key.position.fromArray(people ? [2, high + 1.2, -3.3] : [2.6, 4.6, -4]);
    key.target.position.set(0, people ? high : 0, 0);
    key.color.set(people ? 0xfffaf5 : 0xfff4ea);
    key.intensity = people ? 2.45 : 2.9;
    const wide = people && spec.kind === 'driver' && spec.people.length > 1 ? close + 0.95 : close;
    Object.assign(key.shadow.camera, people ? { left: -wide, right: wide, top: close, bottom: -close, near: 1, far: 8 } : { left: -2.6, right: 2.6, top: 3, bottom: -1.6, near: 1, far: 14 });
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.normalBias = people ? (close < 0.5 ? 0.0012 : 0.004) : 0.012;
    key.shadow.radius = people ? 7 : 4;
    rim.position.fromArray(people ? [-2.4, 2.5, 2.2] : [-2.6, 2.4, 3]);
    rim.intensity = people ? 1.6 : 4;
    pink.position.fromArray(people ? [2.8, 2.3, 2.4] : [3.5, 1.6, 2.6]);
    pink.color.set(people ? 0x9fb4e8 : 0xff2f5f);
    pink.intensity = people ? 1.3 : 3.2;
    sky.color.set(people ? 0xd5dcec : 0xe8eeff);
    sky.groundColor.set(people ? 0x4a4648 : 0x5d5560);
    sky.intensity = people ? 0.85 : 1.05;
    scene.environmentIntensity = people ? 0.42 : 0.85;
  }

  function draw(now = performance.now()) {
    cancelAnimationFrame(frame);
    if (dead || document.hidden) return;
    if (now - last > 30 || !last) {
      const t = reduced.matches ? 0 : now / 1000;
      if (spec.kind === 'car') spin.rotation.y = -0.96 + 0.07 * Math.sin(t * 0.31);
      // people shift their weight a little
      set.children.forEach((o, i) => { if (o.userData.idle) o.rotation.y = o.userData.idle + 0.035 * Math.sin(t * 0.55 + i * 2); });
      set.children.forEach((o) => (spec.kind === 'podium' ? o.children : [o]).forEach((f) => lookTo(f, camera.position)));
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
      const two = spec.people.length > 1, frame = spec.frame ?? 'full';
      // how much of the person fits the height, and the height of the middle of the picture
      const [tall, mid] = { full: [2.1, 0.93], waist: [two ? 1.06 : 0.98, 1.38], face: [0.42, 1.635] }[frame];
      const need = frame === 'face' ? 0.36 : two ? 0.98 : 0.72, fit = Math.max(tall, need / wide), away = fit / 2 / Math.tan((camera.fov * Math.PI) / 360);
      camera.position.set(0, mid + (frame === 'full' ? 0.25 : 0.04), -away);
      camera.lookAt(0, mid, 0);
      if (two) {
        // left and right of a panel that takes the middle 45% of the page
        const side = Math.max(0.27, fit * wide * (frame === 'full' ? 0.2 : 0.365));
        set.children.forEach((o, i) => o.position.setX(i ? -side : side));
      }
      floor.visible = shade.visible = frame === 'full';
      light();
    } else {
      camera.position.set(0, 1.2 * 1.3 + 0.35, -4.6 * 1.42 * tall);
      camera.lookAt(0, 0.46, 0);
    }
    if (spec.kind !== 'driver') { floor.visible = shade.visible = true; light(); }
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
    set.children.forEach((o) => { dropFigure(o); });
    release(set);
    set.clear();
    spin.clear();
  }
  /** Shaders are built off the main thread before somebody new appears, so the picture never stops. */
  const ready = new Set<string>(), spares: T.Object3D[] = [];
  async function warm(things: T.Object3D[]) {
    const kinds = new Set<string>();
    things.forEach((o) => o.traverse((m) => { if (m instanceof T.Mesh && m.userData.shared) kinds.add((m.material as T.Material).customProgramCacheKey()); }));
    if ([...kinds].every((k) => ready.has(k))) return;
    await Promise.all(things.map((o) => renderer.compileAsync(o, camera, scene)));
    kinds.forEach((k) => ready.add(k));
  }
  /** The editor swaps between bare head, cap and helmet: keep one of each at hand. */
  async function prepare(who: Person) {
    if (spares.length) return;
    spares.push(new T.Group());
    for (const headwear of [2, 1, 0]) {
      const f = await person({ ...who, look: { ...who.look, headwear, hair: 1, beard: 0 } });
      if (dead) return dropFigure(f);
      spares.push(f);
      await warm([f]);
    }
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
          things.push(await car(next));
          if (next.driver) {
            // standing by the nose, to the scale of the car
            const f = await person(next.driver, 'Stand');
            f.scale.setScalar(0.56);
            f.position.set(0.98, 0, 0.62);
            f.userData.idle = Math.PI + 0.22;
            things.push(f);
          }
        } else if (next.kind === 'driver') {
          const f = await person(next.people[0]);
          f.userData.idle = Math.PI + (next.people.length > 1 ? 0.42 : next.people[0].look.headwear === 2 ? 0.8 : 0.28);
          things.push(f);
          if (next.people[1]) {
            const g = await person(next.people[1]);
            g.userData.idle = Math.PI - 0.42;
            things.push(g);
          }
        } else things.push(await podium(next.people));
        if (next.kind !== 'car') await warm(things);
        if (token !== version) {
          things.forEach((o) => { dropFigure(o); release(o); });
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
        rim.color.set(next.kind === 'podium' ? 0xbfd0ff : next.kind === 'car' ? teamPaint(next.tier, next.team) : teamPaint(next.people[0].tier, next.people[0].team));
        // on a face the team colour is only a hint
        if (next.kind === 'driver') rim.color.lerp(new T.Color(0xffffff), 0.6);
        host.dataset.model = next.kind;
        resize();
        if (next.kind === 'driver' && next.frame === 'face') void prepare(next.people[0]).catch(console.error);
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
      spares.forEach(dropFigure);
      clear();
      release(scene);
      studio.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}
