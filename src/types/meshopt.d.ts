// three ships the meshoptimizer simplifier (wasm) without typings; shared by world/env and world/track
declare module 'three/examples/jsm/libs/meshopt_simplifier.module.js' {
  type SimplifyFlag = 'LockBorder' | 'Sparse' | 'ErrorAbsolute' | 'Prune' | 'Regularize' | 'Permissive';
  export const MeshoptSimplifier: {
    ready: Promise<void>;
    supported: boolean;
    /** returns [new index buffer, relative error reached] */
    simplify(
      indices: Uint32Array, positions: Float32Array, stride: number,
      targetIndexCount: number, targetError: number, flags?: SimplifyFlag[],
    ): [Uint32Array, number];
    simplifySloppy(indices: Uint32Array, positions: Float32Array, stride: number, lock: Uint8Array | null,
      targetIndexCount: number, targetError: number): [Uint32Array, number];
  };
}
