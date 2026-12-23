import * as T from 'three';
import type { Road } from './sim';
import { colors, teams } from './state';

// Paint the shell in helmet coordinates so the graphic leans with the driver.
export function helmet(mat: T.MeshStandardMaterial, team: number) {
  const shell = mat.clone();
  shell.envMapIntensity = 1.48;
  shell.metalness = .24;
  shell.roughness = .19;
  shell.onBeforeCompile = (s) => {
    s.uniforms.stripe = { value: new T.Color(colors[team]) };
    s.vertexShader =
      'varying vec3 paintPos;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\npaintPos=position;');
    s.fragmentShader =
      'uniform vec3 stripe;varying vec3 paintPos;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
   float x=abs(paintPos.x);
   float y=paintPos.y+.36*x;
   if(y<.562 || abs(y-.631)<.023 || x<.032)diffuseColor.rgb=stripe;
   if(abs(y-.59)<.012 || abs(x-.043)<.006 || paintPos.y<.533)diffuseColor.rgb=vec3(.012,.019,.028);
   if(abs(y-.608)<.004)diffuseColor.rgb=vec3(1.,.6,.018);
   float crown=x+.43*abs(paintPos.z-.211);
   if(paintPos.y>.638 && abs(crown-.076)<.006) diffuseColor.rgb=vec3(.012,.019,.028);
   float vent=length(vec2(x-.051, (paintPos.y-.675)*1.8));
   if(vent<.016 && paintPos.z>.28) diffuseColor.rgb=vec3(.004,.007,.011);
   diffuseColor.rgb*=.52+.48*smoothstep(.503,.58,paintPos.y);
  `,
      );
  };
  return shell;
}
export function fascia(scene: T.Scene, road: Road) {
  const group = new T.Group();
  const w = road.w;
  function board(width: number, height: number, text: string, tag: string, color: string, bg: string) {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 96;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1024, 96);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(206, 0);
    ctx.lineTo(170, 96);
    ctx.lineTo(0, 96);
    ctx.fill();
    ctx.fillStyle = '#0e1216';
    ctx.font = 'italic 900 78px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(tag, 92, 77);
    ctx.fillStyle = '#e1e3df';
    ctx.font = 'italic 900 60px Arial';
    ctx.fillText(text.toUpperCase(), 595, 70);
    const t = new T.CanvasTexture(canvas);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    return new T.Mesh(new T.PlaneGeometry(width, height), new T.MeshStandardMaterial({ map: t, roughness: 0.62 }));
  }
  for (let i = -5; i <= 3; i++) {
    const n = i + 5,
      { a, p } = road.at(i * 9, w + 4.32);
    const sign = board(
      7.97,
      0.58,
      teams[n] + '  /  Motorsport',
      String(n + 1).padStart(2, '0'),
      colors[n],
      '#14181e',
    );
    sign.position.copy(p);
    sign.position.y = 3.9;
    sign.rotation.y = Math.PI - a;
    group.add(sign);
  }
  const fence = document.createElement('canvas');
  fence.width = fence.height = 128;
  const pen = fence.getContext('2d')!;
  pen.strokeStyle = '#2d3032';
  pen.lineWidth = 5;
  pen.beginPath();
  pen.moveTo(0, 0);
  pen.lineTo(128, 128);
  pen.moveTo(128, 0);
  pen.lineTo(0, 128);
  pen.stroke();
  const map = new T.CanvasTexture(fence);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = 4;
  const pos: number[] = [],
    uv: number[] = [];
  for (let i = 0; i < road.n; i++) {
    const s = road.step * i;
    for (const side of [-1, 1]) {
      if (side > 0 && (s < 36 || s > road.L - 55)) continue;
      const t = side * (w + 4.08);
      const p = road.at(s, t).p,
        q = road.at(s + road.step, t).p;
      for (const [j, y] of [
        [0, 0.89],
        [1, 0.89],
        [1, 2.4],
        [1, 2.4],
        [0, 2.4],
        [0, 0.89],
      ]) {
        const v = j ? q : p;
        pos.push(v.x, y, v.z);
        uv.push((s + j * road.step) * 4, y * 4);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  group.add(
    new T.Mesh(
      g,
      new T.MeshBasicMaterial({ side: T.DoubleSide, transparent: true, map, opacity: 0.68, depthWrite: false }),
    ),
  );
  scene.add(group);
  return group;
}

// Wheel, cuffs and hands share a tilted steering shaft. The sleeves fade to the
// original pose toward the shoulders. All coordinates here are local to the GLB.
export function rigControls(mesh: T.Mesh, angle: { value: number }) {
  const mat = mesh.material as T.MeshStandardMaterial;
  const frame = mesh.parent?.name === 'Frame';
  const hands = mat.name === 'Piel';
  if (frame ? !['Rims', 'Tires'].includes(mat.name) : !['Mono1', 'Casco2', 'Piel'].includes(mat.name)) return;
  if (!frame && mesh.parent?.name !== 'Suit') return;
  const m = mat.clone();
  mesh.material = m;
  if (hands) {
    m.color.set(0x20252f);
    m.roughness = 0.62;
  }
  const offset = frame ? 'vec3(0.,-.00685,0.)' : 'vec3(0.,.37315,.15)';
  const influence = frame
    ? 'step(.38,point.y)*step(-.132,point.z)*step(point.z,.015)'
    : hands
      ? '1.'
      : '(1.-smoothstep(.048,.31,point.z))*smoothstep(.37,.455,point.y)';
  m.customProgramCacheKey = () => 'kart-column-' + mat.name;
  m.onBeforeCompile = (shader) => {
    shader.uniforms.wheelAngle = angle;
    shader.vertexShader =
      'uniform float wheelAngle;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
   vec3 point=position+${offset};
   float rotation=wheelAngle*(${influence});
   vec3 axis=normalize(vec3(0.,.53,.85));
   vec3 v=point-vec3(0.,.492,-.06);
   transformed+=v*(cos(rotation)-1.)+cross(axis,v)*sin(rotation)+axis*dot(axis,v)*(1.-cos(rotation));
  `,
      );
  };
}

