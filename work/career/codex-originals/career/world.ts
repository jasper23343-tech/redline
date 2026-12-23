import { finishCar } from './carFinish';
import { batchWheels, driverLod } from './grid';
import { addVenue, venueAccent } from './venues';
import { spray } from './spray';
import { facades } from './facades';
import { fascia, helmet, rigControls } from './paddock';
import { Crowd } from '../world/env/Crowd';
import type { StandRec } from '../world/env/Buildings';
import { lighting } from './lighting';
import { verge } from './verge';
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { Heat, wrap } from './sim';
import { classes, colors, venue } from './state';

export async function world(canvas: HTMLCanvasElement, h: Heat) {
  const base = (await new GLTFLoader().loadAsync('./career/class' + h.k + '.glb')).scene;
  const simplified = h.k ? undefined : await driverLod(base);
  const light = new URLSearchParams(location.search).has('light');
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: !light,
    powerPreference: light ? 'low-power' : 'high-performance',
  });
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(64, 1, 0.09, 1150);
  const rd = h.road,
    w = rd.w,
    id = venue(h.c),
    wet = h.wet;
  const desert = ['bh-2002', 'qa-2004', 'ae-2009', 'k2'].includes(id);
  const urban = ['mc-1929', 'sg-2008', 'az-2016', 'us-2022'].includes(id);
  const dusk = ['ae-2009', 'sg-2008', 'br-1940', 'k4'].includes(id);
  const relief = ['at-1969','k1','k4','it-1914'].includes(id) ? .22 :
    ['be-1925','es-1991','it-1953','jp-1962','br-1940','hu-1986'].includes(id) ? .125 : .045;
  const azimuth=rd.yaw[0]+(dusk ? -.28 : h.k ? .69 : -.53);
  const direction=new T.Vector3(Math.cos(azimuth),dusk?.135:wet?.74:desert?.64:h.k?.46:.32,Math.sin(azimuth)).normalize();
  const lightRig = await lighting(renderer, scene, light, wet, dusk, desert, urban, w, relief, direction, id);
  const grass = urban || desert ? null : verge(scene,rd,light);
  const uvs: number[] = [];
  const pos: number[] = [],
    col: number[] = [];
  function quad(a: T.Vector3, b: T.Vector3, c: T.Vector3, d: T.Vector3, color: number, kind: number, l:number, r:number) {
    const C = new T.Color(color);
    for (const p of [a, b, c, c, d, a]) {
      pos.push(p.x, p.y, p.z);
      col.push(C.r, C.g, C.b);
      uvs.push(p === a || p === d ? l : r, kind, (seg + Number(p === c || p === d)) * rd.step);
    }
  }
  let seg = 0;
  let seed = [...id].reduce((n,c)=>(31*n+c.charCodeAt(0))%2147483647,17);
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const items: { matrix: T.Matrix4; color: number }[][] = [[], [], []];
  function prop(s: number, t: number, y: number, x: number, height: number, z: number, color: number, kind = 0) {
    const { p, a } = rd.at(s, t);
    // Clearance must include the other side of a hairpin and every parallel straight.
    if (Math.abs(t) > w + 8) {
      const radius = kind === 2 ? Math.max(x, z) : kind === 1 ? x * 0.26 : Math.hypot(x, z) * 0.5;
      const clear = (radius + w + 1) ** 2;
      if (rd.path.some((v) => (v.x - p.x) ** 2 + (v.z - p.z) ** 2 < clear)) return;
    }
    p.y = y;
    const mat = new T.Matrix4()
      .makeRotationY(-a)
      .scale(new T.Vector3(x, height, z))
      .setPosition(p);
    items[kind].push({ matrix: mat, color });
  }
  const italian = ['it-1914','it-1953','it-1922'].includes(id);
  const accent = id==='be-1925' ? 0xe42d19 : id==='au-1953' ? 0x186844 :
    ['ae-2009','us-2022','qa-2004'].includes(id) ? 0x1785bb : 0xd63735;
  const pale = id==='be-1925' || id==='au-1953' ? 0xffce26 : 0xf5f3ef;
  const pineRatio = ['be-1925','at-1969','de-1932','k1'].includes(id) ? .81 :
    ['it-1922','au-1953','ca-1978','gb-1948','br-1940'].includes(id) ? .06 : .32;
  for (let i = 0; i < rd.n; i++) {
    seg = i;
    const s = i * rd.step,
      j = (i + 1) % rd.n;
    const point = (u: number, t: number, y: number) => {
      const a = rd.yaw[u],
        p = rd.path[u];
      return new T.Vector3(p.x - Math.sin(a) * t, y, p.z + Math.cos(a) * t);
    };
    const strip = (l: number, r: number, y: number, c: number, y2 = y) =>
      quad(
        point(i, l, y),
        point(i, r, y2),
        point(j, r, y2),
        point(j, l, y),
        c,
        l === -w && r === w ? 0 : y === -0.012 ? (pit && l > 0 ? 3 : 1) : y2 > 0.8 ? 2 : 3, l, r,
      );
    strip(-w, w, 0, wet ? 0x404850 : 0x55585c);
    const pit = s < 36 || s > rd.L - 55;
    for (const side of [-1, 1]) {
      const b = w * side,
        offset = (v: number) => b + side * v;
      strip(offset(-0.18), b, 0.012, 0xf5f5ef);
      const curb = Math.abs(rd.curve[i]) > 0.003;
      if (curb) {
        const paint = italian ? [0x187647,pale,accent][i%3] : i % (h.k ? 2 : 4) < (h.k ? 1 : 2) ? accent : pale;
        strip(b, offset(0.64), 0.008, paint, 0.058);
        strip(offset(0.64), offset(0.86), 0.058, paint, -0.012);
      } else strip(b, offset(0.86), 0.005, 0x606060, -0.012);
      strip(
        offset(0.86),
        offset(4),
        -0.012,
        pit && side > 0 ? 0x6b6b6b : desert ? 0xc3a778 : urban ? 0x797a7e : 0x829353,
      );
      strip(offset(4), offset(4), -0.04, pit ? 0x939593 : 0xccccca, 0.87);
      strip(offset(4), offset(4.3), 0.87, 0xbabec0);
      if (!(pit && side > 0)) {
        if (i % 4 === 0) prop(s, offset(4.08), 1.24, 0.09, 2.55, 0.1, 0x565d60);
        strip(offset(4.08), offset(4.08), 2.41, 0x525961, 2.46);
      }
      if (!pit && i % 3 === 0) {
        const dist = offset(10 + random() * 16),
          height = 5 + random() * 10;
        if (urban) {
          prop(s, dist, height, 8, height * 2, 7, [0x98a5a6, 0xd0c4b3, 0x8f959b][(i % 5) % 3]);
        } else if(id==='nl-1948'){
          // Preserve a bare sandy shoulder and low grass on the dune crests.
          if (i%6===0) {
            prop(s,offset(27),-1.4,15,height*.52,13,0xb8a777,2);
            prop(s,offset(49),-1,23,height*.86,22,0x918f56,2);
          }
          if(i%9===0)prop(s,offset(7),.7,3.4,3.2,1,0xbbba74,1);
        } else if (!desert) {
          for (let j = 0; j < 3; j++) {
            const size = j === 0 ? 2 + random()*4 : height * (j === 1 ? 1 : 1.65);
            const pine = j > 0 && random() < pineRatio;
            const tint = pine ? 0xabbcb3 : [0xb7c69a,0xe6dea0,0x9fae83][i%5%3];
            prop(s+random()*4, j ? dist + side * 14 * (j-1) : offset(6+random()*4),
              size * (j ? .47 : .29), size*(pine?.54:1), size, 1, tint, 1);
          }
        } else if (i % 9 === 0) {
          prop(s, dist + side * 43, -2, 42, height * 0.85, 33, 0x9f7351, 2);
          prop(s, dist + side * 76, 0, 52, height * 1.45, 53, 0x85614a, 2);
        }
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  g.setAttribute('route', new T.Float32BufferAttribute(uvs, 3));
  g.computeVertexNormals();
  const surface = new T.Mesh(g, lightRig.roadMat);
  surface.receiveShadow = true;
  scene.add(surface);
  // Continuous pit fascia, recessed shutter slats, glazing and a cantilever canopy.
  const stands: StandRec[] = [];
  for (let i = -5; i <= 3; i++) {
    const s = i * 9;
    const { p: origin, a: axis } = rd.at(s, -w - 4.54);
    const ux = Math.cos(axis),
      uz = Math.sin(axis),
      fx = -uz,
      fz = ux;
    const center = origin.x * ux + origin.z * uz;
    stands.push({
      ux,
      uz,
      fx,
      fz,
      a0: center - 4.5,
      a1: center + 4.5,
      d1: origin.x * fx + origin.z * fz,
      yFront: 1.03,
      rise: 0.54,
      rd: 1.08,
      rows: 7,
      seed: random(),
    });
    prop(s, w + 8.45, 3.15, 8.99, 6.3, 7.1, 0x6a6c6d);
    prop(s, w + 4.78, 1.8, 7.96, 3.6, 0.16, 0x141a21);
    for (let j = 0; j < 10; j++)
      prop(s, w + 4.64, 0.21 + j * 0.35, 7.72, 0.337, 0.16, j === 7 ? 0x303740 : 0x45494b);
    prop(s, w + 4.53, 3.88, 8.98, 0.54, 0.24, 0x191f25);
    prop(s, w + 4.35, 3.65, 8.6, 0.055, 0.16, Number(colors[(i + 5) % 10].replace('#', '0x')));
    prop(s, w + 4.46, 5.13, 8.9, 1.72, 0.22, 0x25343f);
    for (let j = -2; j <= 2; j++) prop(s + 1.8 * j, w + 4.31, 5.13, 0.075, 1.72, 0.18, 0x111619);
    prop(s, w + 4.22, 6.2, 9, 0.18, 2.75, 0x404449);
    prop(s, w + 4.02, 4.23, 9, 0.14, 1.45, 0x8e918e);
    for (let j = 0; j < 7; j++) {
      const y = 1 + j * 0.54;
      prop(s, -w - 5.5 - j * 1.08, y, 9, 0.54, 1.4, 0x787876);
    }
    prop(s, -w - 12, 3.42, 0.24, 6.84, 0.24, 0x494d52);
    prop(s, -w - 8, 6.85, 0.15, 0.25, 10, 0x737774);
    prop(s, -w - 8, 7, 9, 0.12, 10, 0x2a3136);
    for (let j = 0; j < 6; j++) prop(s, -w - 3.24 - j * 1.6, 6.82, 9, 0.08, 0.1, 0x353f44);
  }
  fascia(scene, rd);
  addVenue(scene,rd,id,dusk);
  const crowd = new Crowd(stands, { heightAt: () => 0 }, true);
  crowd.material.color.set(0xcbd0da);
  crowd.setDetail(light ? 0.7 : 1.05);
  scene.add(crowd.group);
  for (let i = 0; i < 24; i++) {
    const dist = -3 - i * (h.k ? 6.7 : 3.6),
      t = (i % 2 ? 1 : -1) * (h.k ? 2.05 : 1.34);
    if (dist < -90) break;
    prop(dist + 1.2, t, 0.022, 0.11, 0.009, 2.35, 0xdad7c6);
    for (const sign of [-1, 1]) prop(dist + 0.72, t + 1.14 * sign, 0.022, 1, 0.009, 0.082, 0xdad7c6);
  }
  for (let i = 0; i < 2; i++)
    for (let j = 0; j < 36; j++) {
      prop(0.21 + i * 0.36, ((j - 17.5) * w) / 18, 0.019, 0.36, 0.009, w / 18, (i + j) % 2 ? 0xe6e5de : 0x191a19);
    }

  for (const side of [-1, 1]) prop(0, (w + 3.7) * side, 3, 0.4, 6, 0.4, 0x222932);
  prop(0, 0, 5.9, 0.72, 1.46, w * 2 + 8, 0x151a20);
  const ad = document.createElement('canvas');
  ad.width = 1024;
  ad.height = 100;
  const ctx = ad.getContext('2d')!;
  ctx.fillStyle = '#10151a';
  ctx.fillRect(0, 0, 1024, 100);
  ctx.fillStyle = '#ecffed';
  ctx.font = 'italic 800 70px Arial';
  ctx.textAlign = 'center';
  ctx.fillText('APEX   /   ' + classes[h.k].toUpperCase() + '    SERIES', 512, 76, 700);
  ctx.fillStyle=h.k ? '#'+venueAccent(id).toString(16).padStart(6,'0') : '#c3f33b';
  for(const x of [8,44,80,880,916,952]) {
    ctx.beginPath(); ctx.moveTo(x,100); ctx.lineTo(x+40,0);
    ctx.lineTo(x+63,0); ctx.lineTo(x+23,100); ctx.fill();
  }
  const tex = new T.CanvasTexture(ad);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy=4;
  const gantry = new T.Mesh(new T.PlaneGeometry(w * 2 + 4, 1.43), new T.MeshBasicMaterial({ map: tex }));
  gantry.position.copy(rd.at(-0.38).p);
  gantry.position.y = 5.9;
  gantry.rotation.y = -Math.PI / 2 - rd.yaw[0];
  scene.add(gantry);
  prop(0,0,4.82,.38,.54,3.16,0x12151a);
  const lamps = new T.InstancedMesh(new T.CircleGeometry(.155,12),new T.MeshBasicMaterial({color:0xff1808,toneMapped:false}),5);
  for(let i=0;i<5;i++){
    const {p,a}=rd.at(-.24,(i-2)*.57);
    lamps.setMatrixAt(i,new T.Matrix4().makeRotationY(-Math.PI/2-a).setPosition(p.x,4.82,p.z));
  }
  scene.add(lamps);
  const trees = items[1].length
    ? await new T.TextureLoader().loadAsync('./career/grove.webp')
    : null;
  if (trees) {
    trees.colorSpace = T.SRGBColorSpace;
  }
  items.forEach((list, i) => {
    if (!list.length) return;
    const inst = new T.InstancedMesh(
      i === 0 ? new T.BoxGeometry() : i === 1 ? new T.PlaneGeometry(1, 1) : new T.IcosahedronGeometry(1,id==='nl-1948'?1:0),
      i === 1
        ? new T.MeshLambertMaterial({ map: trees, alphaTest: 0.38, side: T.DoubleSide })
        : new T.MeshLambertMaterial(),
      list.length,
    );
    list.forEach((item, j) => {
      inst.setMatrixAt(j, item.matrix);
      inst.setColorAt(j, new T.Color(item.color));
    });
    if(!i)facades(inst.material,dusk);
    inst.castShadow = inst.receiveShadow = i !== 2;
    if (i === 1) {
      const tile = new Float32Array(list.length);
      list.forEach(({ matrix }, j) => {
        const size = new T.Vector3().setFromMatrixScale(matrix);
        tile[j] = (size.x < size.y*.8 ? 2 : 0) + (j%2);
      });
      inst.geometry.setAttribute('tile',new T.InstancedBufferAttribute(tile,1));
      const leaves = inst.material as T.MeshLambertMaterial;
      // Both crossed cards use canopy normals to avoid a dark seam down the trunk.
      leaves.onBeforeCompile = sh => {
        sh.vertexShader='attribute float tile;\n'+sh.vertexShader
          .replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv.x=(tile+.004+uv.x*.992)*.25;')
          .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(position.x, .85+position.y, .012);');
        sh.fragmentShader=sh.fragmentShader.replace('normal *= faceDirection;', '');
      };
      inst.customDepthMaterial=new T.MeshDepthMaterial({map:trees,alphaTest:.43,depthPacking:T.RGBADepthPacking,side:T.DoubleSide});
      inst.customDepthMaterial.onBeforeCompile=sh=>{
        sh.vertexShader='attribute float tile;\n'+sh.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv.x=(tile+.004+uv.x*.992)*.25;');
      };
      const tree2 = inst.clone();
      const turn = new T.Matrix4().makeRotationY(Math.PI / 2);
      list.forEach(({ matrix }, i) => {
        const size = new T.Vector3().setFromMatrixScale(matrix);
        tree2.setMatrixAt(
          i,
          new T.Matrix4()
            .extractRotation(matrix)
            .multiply(turn)
            .scale(size)
            .setPosition(new T.Vector3().setFromMatrixPosition(matrix)),
        );
      });
      tree2.castShadow = false;
      scene.add(tree2);
    }
    scene.add(inst);
  });
  const ao = document.createElement('canvas');
  ao.width = ao.height = 128;
  const brush = ao.getContext('2d')!,
    grad = brush.createRadialGradient(64, 64, 8, 64, 64, 64);
  grad.addColorStop(0, 'rgba(0,0,0,.95)');
  grad.addColorStop(0.55, 'rgba(0,0,0,.67)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  brush.fillStyle = grad;
  brush.fillRect(0, 0, 128, 128);
  const shadow = new T.Mesh(
    new T.PlaneGeometry(h.k ? 3.65 : 2.28, h.k ? 7.5 : 3.12),
    new T.MeshBasicMaterial({ map: new T.CanvasTexture(ao), transparent: true, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.029;
  const finishes: Record<string, number> = { Gold: 0xffbf26, Carbon: 0x15191f, Glass: 0x112638, Ivory: 0xf4ecdb };
  const tyreMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.81 });
  const wheelAngle = { value: 0 };
  const models = h.field.map((r) => {
    const model = base.clone(),
      wheels: T.Object3D[] = [];
    model.traverse((o) => {
      if (!h.k && o.name.startsWith('wheel_')) wheels.push(o);
      if (!(o instanceof T.Mesh)) return;
      if (r !== h.you && simplified) o.geometry=simplified.get(o.geometry) ?? o.geometry;
      o.castShadow = o.receiveShadow = true;
      if (h.k && o.name.includes('wheel')) {
        wheels.push(o);
        o.material = tyreMat;
      }
      if (!h.k && o.material.name === 'Casco') o.material = helmet(o.material, r.id >> 1);
      const finish = finishes[o.material.name];
      if (finish) {
        o.material.color.set(finish);
        o.material.roughness = 0.38;
      }
      if (['Team', 'Body', 'Mono1', 'Casco2'].includes(o.material.name)) {
        o.material = o.material.clone();
        o.material.color.set(colors[r.id >> 1]);
      }
    });
    if (!h.k && r === h.you)
      model.traverse((o) => {
        if (o instanceof T.Mesh) rigControls(o, wheelAngle);
      });
    finishCar(model,h.k,r.id,wet);
    model.add(shadow.clone());
    scene.add(model);
    if (!h.k) {
      const plate = document.createElement('canvas');
      plate.width = 256;
      plate.height = 128;
      const ink = plate.getContext('2d')!;
      ink.fillStyle = '#ffcc16';
      ink.fillRect(0, 0, 256, 128);
      ink.font = 'italic 900 108px Arial';
      ink.fillStyle = '#101214';
      ink.textAlign = 'center';
      ink.fillText(String(11 + r.id), 124, 104);
      const t = new T.CanvasTexture(plate);
      t.colorSpace = T.SRGBColorSpace;
      const board = new T.Mesh(new T.BoxGeometry(0.29, 0.145, 0.018), new T.MeshStandardMaterial({ map: t }));
      board.position.set(0, 0.2, 0.906);
      model.add(board);
    }
    return { model, wheels, driver: model.getObjectByName('Suit') };
  });
  const syncWheels=batchWheels(scene,models);
  const mist=wet?spray(scene,h,light):null;
  if(wet)cam.layers.enable(1);
  const line = new T.InstancedMesh(
    new T.BoxGeometry(0.18, 0.018, 1.65),
    new T.MeshBasicMaterial({ transparent: true, opacity: 0.52 }),
    44,
  );
  line.frustumCulled = false;
  scene.add(line);
  const rainPos = new Float32Array(6 * 500);
  for (let i = 0; i < rainPos.length; i += 6) {
    rainPos[i] = rainPos[i + 3] = random() * 40 - 20;
    rainPos[i + 1] = random() * 18;
    rainPos[i + 4] = rainPos[i + 1] - 0.45;
    rainPos[i + 2] = rainPos[i + 5] = random() * 40 - 20;
  }
  const drops = new T.LineSegments(
    new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(rainPos, 3)),
    new T.LineBasicMaterial({ color: 0xe1f0ff, transparent: true, opacity: 0.29 }),
  );
  if (wet) scene.add(drops);
  let ratio = 1,
    elapsed = 0,
    frames = 0;
  function resize() {
    renderer.setPixelRatio(
      ratio * Math.min(devicePixelRatio, light ? 1 : 1.25, (light ? 1100 : 1570) / innerWidth),
    );
    renderer.setSize(innerWidth, innerHeight, false);
    cam.aspect = innerWidth / innerHeight;
    cam.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);
  return {
    draw(dt: number, mode: number) {
      const seat = mode === 1 && !h.k,
        nose = mode > 0 && !seat;
      const desiredFov = seat ? 84 : 64;
      if (cam.fov !== desiredFov) {
        cam.fov = desiredFov;
        cam.near = seat ? 0.37 : 0.09;
        cam.updateProjectionMatrix();
      }
      // Only resize after sustained load. Keep HUD and controls at native resolution.
      if (dt > 0) {
        elapsed += dt;
        frames++;
        if (elapsed > 3) {
          const next =
            elapsed / frames > 0.028
              ? Math.max(0.72, ratio - 0.1)
              : elapsed / frames < 0.018
                ? Math.min(1, ratio + 0.04)
                : ratio;
          if (next !== ratio) {
            ratio = next;
            resize();
          }
          frames = elapsed = 0;
        }
      }
      const a = h.you;
      grass?.(a.s);
      lamps.count=h.clock<0 ? Math.min(5,Math.max(0,Math.ceil(5+h.clock*1.01))) : 0;
      wheelAngle.value = -h.steer * (0.32 + 0.41 / (1 + a.v * 0.08));
      h.field.forEach((r, i) => {
        const { model, wheels, driver } = models[i],
          { p, a: yaw } = rd.at(r.s, r.t);
        model.visible = !(r === a && nose) && !r.done && p.distanceToSquared(rd.path[rd.index(a.s)]) < 240 ** 2;
        if (!model.visible) return;
        model.position.copy(p);
        model.rotation.y = -Math.PI / 2 - yaw - (r === a ? h.heading : 0);
        const steer = r === a ? h.steer : Math.max(-1, Math.min(1, rd.curve[rd.index(r.s)] * 13));
        if (driver) driver.rotation.z = -steer * (seat && r === a ? 0 : 0.046);
        wheels.forEach((o) => {
          if (o.name.startsWith('wheel_F'))
            (o.rotation.order = 'YXZ'), (o.rotation.y = -steer * Math.min(0.44, 13 / (20 + r.v * r.v * 0.24)));
          o.rotation.x -= (r.v * dt) / (h.k ? 0.33 : 0.15);
        });
      });
      const { p, a: yaw } = rd.at(a.s, a.t),
        angle = yaw + h.heading * (mode ? 1 : 0.45);
      const dist = seat ? 0.335 : nose ? -0.48 : h.k ? 7.22 : 3.23;
      cam.position.set(
        p.x - Math.cos(angle) * dist,
        seat ? 0.974 : nose ? 1.05 : h.k ? 2.43 : 1.31,
        p.z - Math.sin(angle) * dist,
      );
      cam.lookAt(
        p.x + Math.cos(angle) * 12,
        seat ? -2.42 : nose ? 0.64 : h.k ? 1.05 : 0.57,
        p.z + Math.sin(angle) * 12,
      );

      syncWheels(cam);
      drops.position.copy(p);
      drops.position.y = -wrap(h.clock * 12, 6);
      line.visible = h.c.assist;
      if (line.visible) {
        for (let i = 0; i < 44; i++) {
          const s = Math.floor(a.s / 3) * 3 + i * 3 + 3,
            { p, a: yaw } = rd.at(s);
          const delta = a.v - h.recommended(s);
          line.setMatrixAt(i, new T.Matrix4().makeRotationY(-Math.PI / 2 - yaw).setPosition(p.x, 0.047, p.z));
          line.setColorAt(i, new T.Color(delta > 1 ? 0xff3227 : delta > -4 ? 0xffc235 : 0x65e58e));
        }
        line.instanceMatrix.needsUpdate = true;
        line.instanceColor!.needsUpdate = true;
      }
      crowd.update(dt, cam, p);
      lightRig.update(cam, p, surface);
      mist?.(mode!==0);
      renderer.render(scene, cam);
    },
    dispose() {
      window.removeEventListener('resize', resize);
      scene.traverse((o) => {
        if (o instanceof T.Mesh || o instanceof T.LineSegments) {
          o.geometry.dispose();
          o.customDepthMaterial?.dispose();
          o.material.map?.dispose();
          o.material.dispose();
          if (o instanceof T.InstancedMesh) o.dispose();
        }
      });
      lightRig.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
