import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

/*
 * Loading of the CC0 photo assets listed in public/assets/manifest.json. Every loader resolves to null
 * on failure (and logs once), so each consumer can fall back to its procedural path.
 */

export interface PhotoSet { diff: string; nor_gl: string; arm: string }
export interface ImpostorFiles { meta: string; albedo: string; normal: string }
export interface Manifest {
  textures: Record<string, PhotoSet>;
  models: Record<string, string>;
  hdris: Record<string, string>;
  impostors: Record<string, ImpostorFiles>;
}

export const assetUrl = (p: string) => import.meta.env.BASE_URL + p;

function warn(what: string, e: unknown) {
  console.warn(`[env] ${what} failed, using the procedural fallback:`, e instanceof Error ? e.message : e);
}

export async function loadManifest(): Promise<Manifest | null> {
  try {
    const r = await fetch(assetUrl('assets/manifest.json'));
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const m = (await r.json()) as Manifest;
    if (!m.textures || !m.models || !m.hdris || !m.impostors) throw new Error('manifest is missing a section');
    return m;
  } catch (e) { warn('asset manifest', e); return null; }
}

export async function loadJSON<T>(path: string): Promise<T | null> {
  try {
    const r = await fetch(assetUrl(path));
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return (await r.json()) as T;
  } catch (e) { warn(path, e); return null; }
}

/** decodes an image off the main thread, without alpha premultiplication or color management */
export async function loadBitmap(path: string, size?: [number, number]): Promise<ImageBitmap | null> {
  try {
    const r = await fetch(assetUrl(path));
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const blob = await r.blob();
    const opts: ImageBitmapOptions = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' };
    if (size) { opts.resizeWidth = size[0]; opts.resizeHeight = size[1]; opts.resizeQuality = 'high'; }
    return await createImageBitmap(blob, opts);
  } catch (e) { warn(path, e); return null; }
}

/** a mipmapped texture over an ImageBitmap; v = 0 is the top row of the image (flipY is ignored for bitmaps) */
export function bitmapTexture(bmp: ImageBitmap, srgb: boolean, aniso: number, repeat = false): THREE.Texture {
  const t = new THREE.Texture(bmp);
  t.flipY = false;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = aniso;
  t.needsUpdate = true;
  return t;
}

let canvas: OffscreenCanvas | null = null;
let ctx2d: OffscreenCanvasRenderingContext2D | null = null;

/** RGBA8 pixels of an opaque bitmap (row 0 = top) */
export function bitmapPixels(bmp: ImageBitmap): Uint8ClampedArray {
  if (!canvas || canvas.width !== bmp.width || canvas.height !== bmp.height) {
    canvas = new OffscreenCanvas(bmp.width, bmp.height);
    ctx2d = canvas.getContext('2d', { willReadFrequently: true });
  }
  if (!ctx2d) throw new Error('2d canvas unavailable');
  ctx2d.clearRect(0, 0, bmp.width, bmp.height);
  ctx2d.drawImage(bmp, 0, 0);
  return ctx2d.getImageData(0, 0, bmp.width, bmp.height).data;
}

let gltf: GLTFLoader | null = null;
export async function loadGLB(path: string): Promise<GLTF | null> {
  try {
    if (!gltf) { gltf = new GLTFLoader(); gltf.setMeshoptDecoder(MeshoptDecoder); }
    return await gltf.loadAsync(assetUrl(path));
  } catch (e) { warn(path, e); return null; }
}

export async function loadHDR(path: string): Promise<THREE.DataTexture | null> {
  try {
    const t = await new HDRLoader().setDataType(THREE.HalfFloatType).loadAsync(assetUrl(path));
    return t as THREE.DataTexture;
  } catch (e) { warn(path, e); return null; }
}

/** runs async jobs with at most `n` in flight (keeps decode memory bounded) */
export async function pool<T, R>(items: T[], n: number, job: (t: T, i: number) => Promise<R>): Promise<R[]> {
  const out = new Array<R>(items.length);
  let next = 0;
  const worker = async () => { while (next < items.length) { const i = next++; out[i] = await job(items[i], i); } };
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, worker));
  return out;
}
