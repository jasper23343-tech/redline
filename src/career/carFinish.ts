import * as T from 'three';
import { teamOf } from './state';
import { cameraAt, liveryReady, liveryTexture, panelOf, rewrap, type LiveryLook } from './livery/core';

// Keep existing steering uniforms and distinct rig programs. All cars with
// the same material and rig share a program, regardless of team.
function decorate(mat: T.MeshStandardMaterial, tag: string, uniforms: Record<string, T.IUniform>, head: [vertex: string, begin: string, fragment: string], code: string, glow = '') {
  const previous = mat.onBeforeCompile.bind(mat), key = mat.customProgramCacheKey();
  mat.customProgramCacheKey = () => key + tag;
  mat.onBeforeCompile = (s, r) => {
    previous(s, r);
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = 'varying vec3 panelPos;\n' + head[0] + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\npanelPos = position;' + head[1]);
    s.fragmentShader = 'varying vec3 panelPos;\n' + head[2] + s.fragmentShader
      .replace('#include <map_fragment>', '')
      .replace('#include <color_fragment>', `#include <color_fragment>\n{ vec3 p = panelPos; ${code} }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + glow)
      .replace('#include <opaque_fragment>', 'outgoingLight = min(outgoingLight, vec3(6.));\n#include <opaque_fragment>'); // a sun glint, not a searchlight
  };
}

const ground = 'diffuseColor.rgb *= .7+.3*smoothstep(.1,.42,p.y);';
const paint = `diffuseColor.rgb = texture2D(map,vMapUv).rgb; ${ground}`;
// Carbon keeps its own colour unless the livery paints that group of panels.
const carbon = `
  if(vPanel>3.5) diffuseColor.rgb = vPanel>5.5 ? camera : vPanel>4.5 ? helmB : helmA;
  else if(vPanel>.5) diffuseColor.rgb = mix(diffuseColor.rgb,texture2D(map,vMapUv).rgb,vPanel>2.5 ? cover.z : vPanel>1.5 ? cover.y : cover.x);
`;
const lamp = `
  if(panelPos.z>1.46 && abs(panelPos.x)<.09 && vColor.r>.5 && vColor.g<.05) {
    vec2 lens=fract(panelPos.xy*29.)-.5;
    totalEmissiveRadiance+=vec3(1.,.018,.001)*(.55+4.*(1.-smoothstep(.19,.48,length(lens))));
  }
`;

const tyres = `
  float r = length(p.yz)*.356/tread; // the marks were drawn on a .356 m tyre
  float shoulder = abs(normalize(cross(dFdx(p),dFdy(p))).x);
  float wear = .5+.5*sin(376.*p.x+1.4*sin(p.x*97.));
  diffuseColor.rgb *= 1.+(.04+.16*wear)*(1.-shoulder);
  if(shoulder>.92 && r<.208) diffuseColor.rgb *= .75;
  float letters = step(.3,abs(sin(atan(p.y,p.z)*2.)));
  diffuseColor.rgb = mix(diffuseColor.rgb,vRing,step(.01,dot(vRing,vec3(1.)))*smoothstep(.7,.9,shoulder)*(1.-smoothstep(.011,.016,abs(r-.285)))*letters);
`;

/** Run now if the tier's charts are in, else as soon as they are. */
function whenReady(g: T.BufferGeometry, mark: string, tier: number, run: () => boolean) {
  if (g.userData[mark]) return;
  g.userData[mark] = true;
  if (!run()) liveryReady(tier).then(run).catch(() => { g.userData[mark] = false; });
}
/** Which panel group each carbon vertex belongs to: 1 to 3 wings and halo, 4 and 5 helmet, 6 camera. Kept on the shared geometry. */
function sortPanels(g: T.BufferGeometry, tier: number) {
  const uv = g.getAttribute('uv'), col = g.getAttribute('color'), pos = g.getAttribute('position'), out = new Float32Array(uv.count), c = new T.Color(), camera = cameraAt(tier);
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i), v = uv.getY(i);
    if (u > 0.996 && v > 0.996 && col) {
      const h = c.fromBufferAttribute(col, i).getHex();
      if (camera && (pos.getY(i) > camera[0] || pos.getZ(i) > camera[1])) out[i] = 6;
      else if (h >> 16 > 220) out[i] = (h & 255) < 90 ? 5 : 4;
    } else {
      const n = panelOf(tier, u, v); if (n < 0) return false;
      out[i] = n;
    }
  }
  g.setAttribute('panel', new T.BufferAttribute(out, 1));
  return true;
}

/** `size` is the livery picture: 2048 up close, 1024 for the field. Left out, one car gets 2048 and a grid 1024. */
export function finishCar(model: T.Object3D, tier: number, id: number, wet = false, number = 11 + id, size?: number) {
  if (!tier) return; // karts are finished in dressKart
  const team = id >> 1, map = liveryTexture(tier, team, number, size), look = map.userData as LiveryLook;
  const crew = teamOf(tier, team).drivers, helmet = (crew.find((d) => d.number === number) ?? crew[id & 1] ?? crew[0]).helmet;
  const helm = { helmA: { value: new T.Color(helmet[0]) }, helmB: { value: new T.Color(helmet[1]) }, camera: { value: new T.Color(id & 1 ? 0xd9f022 : 0x111215) } }; // the second car carries the yellow camera
  model.traverse(o => {
    if (!(o instanceof T.Mesh) || !(o.material instanceof T.MeshStandardMaterial)) return;
    let mat = o.material;
    if (o.name.includes('wheel')) {
      // wheel material is shared by the whole field
      if (!mat.userData.slickFinish) {
        mat.userData.slickFinish = true;
        mat.roughness = .67;
        o.geometry.computeBoundingBox();
        decorate(mat, '-tyre', { tread: { value: o.geometry.boundingBox!.max.y } }, ['attribute vec3 ring; varying vec3 vRing;\n', 'vRing = ring;', 'varying vec3 vRing; uniform float tread;\n'], tyres);
      }
    } else if (mat.name === 'Team' && o.geometry.hasAttribute('uv')) {
      mat.color.set(0xffffff); mat.map = map; mat.envMapIntensity = 1.4;
      look.users.add(mat);
      const part = [o.parent, o].find((q) => /^(flap_rear|Chassis)/.test(q?.name ?? ''));
      if (part) whenReady(o.geometry, 'charts', tier, () => rewrap(o.geometry, tier, part.position, part.name.startsWith('flap')));
      decorate(mat, '-livery', {}, ['', '', ''], paint);
    } else if (mat.name === 'Fixed' && o.geometry.hasAttribute('uv')) {
      whenReady(o.geometry, 'panels', tier, () => sortPanels(o.geometry, tier));
      mat = o.material = mat.clone();
      mat.color.set(0xffffff); mat.map = map; mat.roughness = .364; mat.metalness = .31; mat.envMapIntensity = 1.17;
      decorate(mat, wet ? '-carbon-rain' : '-carbon', { ...helm, cover: look.cover }, ['attribute float panel; flat varying float vPanel;\n', 'vPanel = panel;', 'flat varying float vPanel; uniform vec3 cover, helmA, helmB, camera;\n'], carbon + ground, wet ? lamp : '');
    }
  });
}
