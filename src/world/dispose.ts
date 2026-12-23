import * as THREE from 'three';

/** The GPU-backed things a part of the scene graph draws with. */
export interface GpuResources {
  geometries: Set<THREE.BufferGeometry>;
  materials: Set<THREE.Material>;
  textures: Set<THREE.Texture>;
  /** instanced meshes own their instance buffers; dispose() frees them */
  instanced: Set<THREE.InstancedMesh>;
}

const texturesIn = (v: unknown, out: Set<THREE.Texture>) => {
  if ((v as THREE.Texture)?.isTexture) out.add(v as THREE.Texture);
  else if (Array.isArray(v)) for (const x of v) if ((x as THREE.Texture)?.isTexture) out.add(x as THREE.Texture);
};

/**
 * Everything `roots` draw with. Textures are read from the material's own fields, its uniforms, and the
 * uniforms three compiled for it: materials that add samplers in onBeforeCompile hold them only there.
 */
export function gpuResources(renderer: THREE.WebGLRenderer, roots: Iterable<THREE.Object3D>): GpuResources {
  const r: GpuResources = { geometries: new Set(), materials: new Set(), textures: new Set(), instanced: new Set() };
  for (const root of roots) root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.geometry?.isBufferGeometry) r.geometries.add(m.geometry);
    if ((o as THREE.InstancedMesh).isInstancedMesh) r.instanced.add(o as THREE.InstancedMesh);
    if (!m.material) return;
    for (const mat of Array.isArray(m.material) ? m.material : [m.material]) {
      if (r.materials.has(mat)) continue;
      r.materials.add(mat);
      for (const v of Object.values(mat)) texturesIn(v, r.textures);
      const own = (mat as THREE.ShaderMaterial).uniforms;
      const compiled = (renderer.properties.get(mat) as { uniforms?: Record<string, THREE.IUniform> }).uniforms;
      for (const u of [own, compiled]) if (u) for (const k in u) texturesIn(u[k]?.value, r.textures);
    }
  });
  return r;
}

/**
 * Frees what `old` drew with and `keep` does not. Geometry, textures and instance buffers go at once.
 * Materials are left to the returned call: disposing a material drops its program when nothing else uses it,
 * so they go once the replacement has drawn a frame (and taken the programs both share), checked against what
 * the scene draws with by then.
 */
export function freeUnused(old: GpuResources, keep: GpuResources): (now: GpuResources) => void {
  for (const g of old.geometries) if (!keep.geometries.has(g)) g.dispose();
  for (const t of old.textures) if (!keep.textures.has(t) && !(t as THREE.Texture & { isRenderTargetTexture?: boolean }).isRenderTargetTexture) t.dispose();
  for (const m of old.instanced) if (!keep.instanced.has(m)) m.dispose();
  return (now: GpuResources) => { for (const m of old.materials) if (!now.materials.has(m)) m.dispose(); };
}
