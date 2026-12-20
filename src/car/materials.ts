import * as THREE from 'three';
import {
  type Livery, type LiveryAtlas, liveryAtlas, liveryUniforms, LIVERY_FRAG_DECL, LIVERY_FRAG_COLOR, BANNER_FRAG_DECL, BANNER_FRAG_COLOR, type BannerShape,
} from './livery';
import { probeMaterials } from '../gfx/Probe';

/** paint and glass reflect the live scenery probe around the car (gfx/Probe.ts) when it runs */
function reflectsProbe<T extends THREE.MeshStandardMaterial>(m: T): T {
  probeMaterials.add(m);
  m.addEventListener('dispose', () => probeMaterials.delete(m));
  return m;
}

/**
 * Procedural surface detail for the car (no downloads): carbon twill, alcantara, stitched
 * seams, window net, switch panel art, metallic flake paint and reflective glass.
 * Canvas textures are built once and shared. In a DOM-less environment (the sim test)
 * the texture builders return null and the materials stay plain.
 */

const hasDOM = typeof document !== 'undefined';
let maxAniso = 8;
export function setMaxAnisotropy(n: number) { maxAniso = Math.max(1, n); }

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] | null {
  if (!hasDOM) return null;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  return g ? [c, g] : null;
}

function tex(c: HTMLCanvasElement, color: boolean, repeat = 1): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.anisotropy = maxAniso;
  t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

let seed = 1234567;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

// ------------------------------------------------------------------ carbon twill

interface TexSet { map: THREE.Texture; normalMap: THREE.Texture; roughnessMap?: THREE.Texture; anisotropyMap?: THREE.Texture }
let carbonSet: TexSet | null | undefined;

/** 2x2 twill, 16 tows per tile; tile = 4.8 cm when UVs are in metres (repeat 1/0.048) */
export function carbonTextures(): TexSet | null {
  if (carbonSet !== undefined) return carbonSet;
  const N = 16, P = 32, S = N * P;
  const a = canvas(S, S), n = canvas(S, S), an = canvas(S, S);
  if (!a || !n || !an) return (carbonSet = null);
  const [ac, ag] = a, [nc, ng] = n, [anc, ang] = an;
  const img = ag.createImageData(S, S), nimg = ng.createImageData(S, S), aimg = ang.createImageData(S, S);
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const warp = ((i + j) & 3) < 2; // which tow is on top in this cell
      const tone = 0.9 + 0.2 * rnd();
      for (let y = 0; y < P; y++) {
        for (let x = 0; x < P; x++) {
          const u = (x + 0.5) / P, v = (y + 0.5) / P;
          const across = warp ? u : v;          // position across the tow
          const along = warp ? v : u;
          const c = Math.sin(Math.PI * across);  // tow cross-section (cylinder)
          const streak = 0.85 + 0.15 * Math.sin((warp ? x : y) * 2.7 + (warp ? i : j) * 13.1);
          const pinch = 0.92 + 0.08 * Math.sin(Math.PI * along);
          const lum = (14 + 26 * c * c * streak * pinch) * tone;
          const k = ((j * P + y) * S + (i * P + x)) * 4;
          img.data[k] = lum; img.data[k + 1] = lum; img.data[k + 2] = lum * 1.05; img.data[k + 3] = 255;
          // normal: the tow's curvature, across its axis
          const d = Math.cos(Math.PI * across) * 0.55;
          const nx = warp ? d : 0, ny = warp ? 0 : d;
          const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
          nimg.data[k] = (nx * 0.5 + 0.5) * 255; nimg.data[k + 1] = (-ny * 0.5 + 0.5) * 255; nimg.data[k + 2] = nz * 255; nimg.data[k + 3] = 255;
          // anisotropy along the fibres of the tow on top: the woven sheen flips between tows
          aimg.data[k] = warp ? 128 : 255; aimg.data[k + 1] = warp ? 255 : 128; aimg.data[k + 2] = 255 * (0.35 + 0.65 * c); aimg.data[k + 3] = 255;
        }
      }
    }
  }
  ag.putImageData(img, 0, 0);
  ng.putImageData(nimg, 0, 0);
  ang.putImageData(aimg, 0, 0);
  const am = tex(anc, false);
  am.generateMipmaps = false;
  am.minFilter = THREE.LinearFilter;
  return (carbonSet = { map: tex(ac, true), normalMap: tex(nc, false), anisotropyMap: am });
}

// ------------------------------------------------------------------ suede / alcantara

let suedeSet: TexSet | null | undefined;
export function suedeTextures(): TexSet | null {
  if (suedeSet !== undefined) return suedeSet;
  const S = 256;
  const a = canvas(S, S), n = canvas(S, S);
  if (!a || !n) return (suedeSet = null);
  const [ac, ag] = a, [nc, ng] = n;
  const img = ag.createImageData(S, S), nimg = ng.createImageData(S, S);
  const h = new Float32Array(S * S);
  for (let i = 0; i < S * S; i++) h[i] = rnd();
  // a couple of blur passes give a soft nap
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const i = y * S + x;
      h[i] = (h[i] * 2 + h[y * S + ((x + 1) % S)] + h[((y + 1) % S) * S + x]) / 4;
    }
  }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = y * S + x, k = i * 4;
    const lum = 30 + 18 * h[i];
    img.data[k] = lum; img.data[k + 1] = lum; img.data[k + 2] = lum + 2; img.data[k + 3] = 255;
    const dx = (h[y * S + ((x + 1) % S)] - h[y * S + ((x + S - 1) % S)]) * 1.6;
    const dy = (h[((y + 1) % S) * S + x] - h[((y + S - 1) % S) * S + x]) * 1.6;
    const l = Math.hypot(dx, dy, 1);
    nimg.data[k] = (-dx / l * 0.5 + 0.5) * 255; nimg.data[k + 1] = (dy / l * 0.5 + 0.5) * 255; nimg.data[k + 2] = (1 / l) * 255; nimg.data[k + 3] = 255;
  }
  ag.putImageData(img, 0, 0);
  ng.putImageData(nimg, 0, 0);
  return (suedeSet = { map: tex(ac, true), normalMap: tex(nc, false) });
}

// ------------------------------------------------------------------ stitched seams

let stitchTex: THREE.Texture | null | undefined;
/** suede with a double row of contrast stitching along v = 0.5 (U runs along the seam) */
export function stitchedSuede(color = '#d01a1a'): THREE.Texture | null {
  if (stitchTex !== undefined) return stitchTex;
  const c = canvas(256, 64);
  if (!c) return (stitchTex = null);
  const [cv, g] = c;
  g.fillStyle = '#262628'; g.fillRect(0, 0, 256, 64);
  for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(255,255,255,${0.02 + 0.03 * rnd()})`; g.fillRect(rnd() * 256, rnd() * 64, 1, 1); }
  g.strokeStyle = 'rgba(0,0,0,0.6)'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(0, 32); g.lineTo(256, 32); g.stroke();
  g.fillStyle = color;
  for (let x = 2; x < 256; x += 10) { g.fillRect(x, 25, 6, 2.2); g.fillRect(x + 4, 37, 6, 2.2); }
  return (stitchTex = tex(cv, true));
}

// ------------------------------------------------------------------ window net

let netTex: THREE.Texture | null | undefined;
export function windowNetTexture(): THREE.Texture | null {
  if (netTex !== undefined) return netTex;
  const c = canvas(256, 256);
  if (!c) return (netTex = null);
  const [cv, g] = c;
  g.clearRect(0, 0, 256, 256);
  g.strokeStyle = '#111'; g.lineWidth = 9; g.lineCap = 'butt';
  for (let k = -256; k <= 512; k += 64) {
    g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 256, 256); g.stroke();
    g.beginPath(); g.moveTo(k, 256); g.lineTo(k + 256, 0); g.stroke();
  }
  // webbing edge highlight
  g.strokeStyle = 'rgba(90,90,90,0.9)'; g.lineWidth = 2;
  for (let k = -256; k <= 512; k += 64) {
    g.beginPath(); g.moveTo(k + 3, 0); g.lineTo(k + 259, 256); g.stroke();
  }
  return (netTex = tex(cv, true));
}

// ------------------------------------------------------------------ switch panel art

let panelTex: THREE.Texture | null | undefined;
export function switchPanelTexture(): THREE.Texture | null {
  if (panelTex !== undefined) return panelTex;
  const c = canvas(512, 256);
  if (!c) return (panelTex = null);
  const [cv, g] = c;
  g.fillStyle = '#121214'; g.fillRect(0, 0, 512, 256);
  const labels = [['IGN', '#c22'], ['START', '#2a2'], ['PIT', '#cc2'], ['LIGHT', '#ddd'], ['WIPER', '#ddd'], ['RAIN', '#28c'],
    ['FAN', '#ddd'], ['DRINK', '#28c'], ['FLASH', '#cc2'], ['MAP', '#ddd'], ['ABS', '#c82'], ['TC', '#c82']];
  g.font = 'bold 18px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  labels.forEach(([t, col], i) => {
    const x = 50 + (i % 6) * 82, y = 70 + Math.floor(i / 6) * 110;
    g.fillStyle = '#2a2a2e'; g.beginPath(); g.arc(x, y, 26, 0, Math.PI * 2); g.fill();
    g.fillStyle = col; g.beginPath(); g.arc(x, y, 19, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.arc(x - 6, y - 7, 7, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#cfcfcf'; g.fillText(t, x, y + 42);
  });
  return (panelTex = tex(cv, true));
}

// ------------------------------------------------------------------ material factories

/** carbon: lacquered (clearcoat) or raw matte */
export function carbonMaterial(gloss: boolean, repeat = 1 / 0.048): THREE.MeshPhysicalMaterial {
  const t = carbonTextures();
  const m = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: gloss ? 0.32 : 0.55,
    metalness: 0.15,
    clearcoat: gloss ? 1 : 0.25,
    clearcoatRoughness: gloss ? 0.06 : 0.4,
  });
  if (t) {
    m.map = t.map.clone(); m.normalMap = t.normalMap.clone();
    m.map.repeat.set(repeat, repeat); m.normalMap.repeat.set(repeat, repeat);
    m.map.needsUpdate = m.normalMap.needsUpdate = true;
    m.normalScale.set(0.6, 0.6);
    if (t.anisotropyMap) {
      m.anisotropyMap = t.anisotropyMap.clone();
      m.anisotropyMap.repeat.set(repeat, repeat);
      m.anisotropyMap.needsUpdate = true;
      m.anisotropy = gloss ? 0.55 : 0.7;
    }
  } else {
    m.color.setHex(0x1c1c1e);
  }
  return m;
}

export function suedeMaterial(tint = 0xffffff, repeat = 1 / 0.12): THREE.MeshPhysicalMaterial {
  const t = suedeTextures();
  const m = new THREE.MeshPhysicalMaterial({
    color: tint, roughness: 0.95, metalness: 0, sheen: 1, sheenRoughness: 0.6, sheenColor: new THREE.Color(0x3a3a3e),
  });
  if (t) {
    m.map = t.map.clone(); m.normalMap = t.normalMap.clone();
    m.map.repeat.set(repeat, repeat); m.normalMap.repeat.set(repeat, repeat);
    m.map.needsUpdate = m.normalMap.needsUpdate = true;
    m.normalScale.set(0.35, 0.35);
  } else {
    m.color.setHex(0x26262a);
  }
  return m;
}

/**
 * Body paint: base coat with metallic flake (a hashed micro-normal on the base layer only,
 * faded out once the flakes get smaller than a pixel) under a smooth clearcoat.
 */
/**
 * `fit` maps this body onto the livery's reference body (x scale, z scale, z centre) so the decals and the
 * sweep land on the same panels whatever the car's length and width. `inner`: the paint is seen from
 * inside a real cabin too, so it is double-sided and its back faces render as dark matt trim.
 */
export function paintMaterial(
  color: number, livery?: Livery, atlas?: LiveryAtlas | null, opts: { fit?: [number, number, number]; inner?: boolean } = {},
): THREE.MeshPhysicalMaterial {
  const m = new THREE.MeshPhysicalMaterial({
    color, metalness: 0.45, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.035,
    envMapIntensity: 1.1,
  });
  // livery: colour field + decals in car space (the paint meshes' geometry is baked into car space)
  const lv = livery ? liveryUniforms(livery, atlas === undefined ? liveryAtlas(livery) : atlas) : null;
  if (livery) { m.color.setHex(0xffffff); m.metalness = livery.metalness; m.roughness = 0.34; }
  const fit = { value: new THREE.Vector3(...(opts.fit ?? [1, 1, 0])) };
  if (opts.inner) m.side = THREE.DoubleSide;
  m.onBeforeCompile = (sh) => {
    if (lv) Object.assign(sh.uniforms, lv);
    sh.uniforms.lvFit = fit;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform vec3 lvFit;\nvarying vec3 vFlakePos;\nvarying vec3 vLvPos;\nvarying vec3 vLvNrm;')
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvLvNrm = objectNormal;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFlakePos = position;\nvLvPos = vec3(position.x * lvFit.x, position.y, (position.z - lvFit.z) * lvFit.y);');
    if (opts.inner) {
      // The inside of the shell, seen from the cockpit. The models' winding is not consistent, so the side
      // comes from the vertex normal: a face whose normal points away from the camera is seen from inside.
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <color_fragment>', '#include <color_fragment>\nbool lvInner = dot(normalize(vNormal), normalize(vViewPosition)) < -0.2;\nif (lvInner) diffuseColor.rgb = vec3(0.028, 0.028, 0.03);')
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif (lvInner) roughnessFactor = 0.85;')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nif (lvInner) metalnessFactor = 0.0;')
        .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nif (lvInner) material.clearcoat = 0.0;')
        .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nif (dot(normal, vViewPosition) < 0.0) { normal = -normal; nonPerturbedNormal = normal; }');
    }
    if (lv) {
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\n' + LIVERY_FRAG_DECL)
        .replace('#include <color_fragment>', '#include <color_fragment>\n' + LIVERY_FRAG_COLOR);
    }
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vFlakePos;
vec3 flakeHash(vec3 p) {
  p = fract(p * vec3(443.897, 441.423, 437.195));
  p += dot(p, p.yxz + 19.19);
  return fract((p.xxy + p.yxx) * p.zyx);
}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{
  vec3 fp = vFlakePos * 1400.0;
  float px = length(fwidth(fp));
  float fade = clamp(1.6 - px, 0.0, 1.0);
  vec3 h = flakeHash(floor(fp)) - 0.5;
  normal = normalize(normal + h * 0.32 * fade);
}`);
  };
  m.customProgramCacheKey = () => (lv ? 'redline-paint-livery' : 'redline-paint-flake') + (opts.inner ? '-inner' : '');
  return reflectsProbe(m);
}

/**
 * Glass that keeps its full Fresnel reflection while the body behind it stays visible:
 * the specular term is divided by the alpha it is about to be blended with.
 * With a banner, an opaque strip is printed along the windscreen's top edge (car-space geometry).
 */
export function glassMaterial(tint = 0x1a2026, opacity = 0.22, banner?: { texture: THREE.Texture; shape: BannerShape }): THREE.MeshPhysicalMaterial {
  const m = new THREE.MeshPhysicalMaterial({
    color: tint, metalness: 0, roughness: 0.04, transparent: true, opacity,
    side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 1.2, specularIntensity: 1,
  });
  m.onBeforeCompile = (sh) => {
    if (banner) {
      const b = banner.shape;
      sh.uniforms.bnTex = { value: banner.texture };
      sh.uniforms.bnShape = { value: new THREE.Vector4(b.top, b.curve, b.height, b.halfWidth) };
      sh.uniforms.bnZ = { value: new THREE.Vector2(b.z0, b.z1) };
      sh.uniforms.bnInside = bannerInside;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vLvPos;\nvarying vec3 vLvNrm;')
        .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvLvNrm = objectNormal;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLvPos = position;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\n' + BANNER_FRAG_DECL)
        .replace('#include <color_fragment>', '#include <color_fragment>\n' + BANNER_FRAG_COLOR);
    }
    sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `
gl_FragColor = vec4( outgoingLight + totalSpecular * ( 1.0 / max( diffuseColor.a, 0.05 ) - 1.0 ), diffuseColor.a );`);
  };
  m.customProgramCacheKey = () => (banner ? 'redline-glass-banner' : 'redline-glass');
  const entry = { m, opacity, env: m.envMapIntensity };
  cabinGlass.add(entry);
  m.addEventListener('dispose', () => cabinGlass.delete(entry));
  return reflectsProbe(m);
}

/**
 * Glass seen from inside the cabin is lighter and reflects less, so the windscreen does not grey
 * out the view or flare. Every glass material registers here; the cockpit flips them all.
 */
const cabinGlass = new Set<{ m: THREE.MeshPhysicalMaterial; opacity: number; env: number }>();
/** shared by every banner shader: 1 while the camera is in the cabin */
const bannerInside = { value: 0 };
export function setGlassInterior(inside: boolean) {
  bannerInside.value = inside ? 1 : 0;
  for (const g of cabinGlass) {
    g.m.opacity = inside ? g.opacity * 0.3 : g.opacity;
    g.m.envMapIntensity = inside ? g.env * 0.25 : g.env;
  }
}

/** box-projected UVs in metres, so every procedural part shares one texture scale */
export function boxUV(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  // keep the geometry's own (smooth) normals; only faceted soups get computed ones
  if (!geo.attributes.normal) geo.computeVertexNormals();
  const g = geo.index ? geo.toNonIndexed() : geo;
  const p = g.attributes.position as THREE.BufferAttribute;
  const nrm = g.attributes.normal as THREE.BufferAttribute;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i += 3) {
    // one projection per triangle (by its face normal) keeps the texture continuous across it
    let nx = 0, ny = 0, nz = 0;
    for (let k = 0; k < 3; k++) { nx += Math.abs(nrm.getX(i + k)); ny += Math.abs(nrm.getY(i + k)); nz += Math.abs(nrm.getZ(i + k)); }
    for (let k = 0; k < 3; k++) {
      const j = i + k;
      const x = p.getX(j), y = p.getY(j), z = p.getZ(j);
      if (nx >= ny && nx >= nz) { uv[j * 2] = z; uv[j * 2 + 1] = y; }
      else if (ny >= nz) { uv[j * 2] = x; uv[j * 2 + 1] = z; }
      else { uv[j * 2] = x; uv[j * 2 + 1] = y; }
    }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}
