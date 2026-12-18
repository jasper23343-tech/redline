import { MeshBuilder } from './util';

/** merged-geometry builders for one chunk's static trackside props (one draw call per material) */
export class ChunkParts {
  readonly concrete = new MeshBuilder(false);   // parapets, bridges, abutments, footings
  readonly structure = new MeshBuilder(true);   // vertex-coloured: huts, sign backs, gantry, flags
  readonly metal = new MeshBuilder(false);      // galvanized poles, railings, fence posts
  readonly signs = new MeshBuilder(false);      // sign faces (atlas uv)
  readonly fence = new MeshBuilder(false);      // chain-link panels (alpha)
}

export class PartsRegistry {
  private map = new Map<number, ChunkParts>();
  get(chunk: number): ChunkParts {
    let p = this.map.get(chunk);
    if (!p) { p = new ChunkParts(); this.map.set(chunk, p); }
    return p;
  }
  entries() { return this.map.entries(); }
}
