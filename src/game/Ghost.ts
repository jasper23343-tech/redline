import * as THREE from 'three';

/** poses per second recorded and replayed */
const RATE = 20;
/** floats per pose: position xyz, quaternion xyzw */
const STRIDE = 7;

function encode(a: Float32Array): string {
  const b = new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s);
}

function decode(s: string): Float32Array {
  const bin = atob(s);
  const b = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
  return new Float32Array(b.buffer);
}

const _p = new THREE.Vector3(), _p2 = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion();

/**
 * The best lap, recorded as the car's pose against lap time and replayed as a see-through copy of the car.
 * The recording of the lap in progress replaces the saved one when that lap becomes the new best.
 */
export class Ghost {
  readonly object: THREE.Group;
  private best: Float32Array | null = null;
  private rec: number[] = [];
  private readonly key: string;

  /** `recordKey` names the car and circuit (car/cars.ts), so a lap is only ever raced by the car that set it */
  constructor(source: THREE.Object3D, recordKey: string) {
    this.key = 'apex.ghost.v1.' + recordKey;
    // two copies: the first writes only depth, so the see-through second one draws just the nearest surface
    // (otherwise every hidden panel and the interior show through and stack up)
    const depth = new THREE.MeshBasicMaterial({ colorWrite: false });
    const tint = new THREE.MeshBasicMaterial({ color: 0xd8ff7a, transparent: true, opacity: 0.32, depthWrite: false, depthFunc: THREE.LessEqualDepth });
    this.object = new THREE.Group();
    this.object.name = 'ghost';
    for (const [mat, order] of [[depth, 1], [tint, 2]] as const) {
      const copy = source.clone(true);
      copy.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh) { m.material = mat; m.castShadow = false; m.receiveShadow = false; m.renderOrder = order; }
      });
      copy.position.set(0, 0, 0); copy.quaternion.identity();
      this.object.add(copy);
    }
    this.object.matrixAutoUpdate = false;
    this.object.visible = false;
    try {
      const raw = localStorage.getItem(this.key);
      if (raw) this.best = decode(raw);
    } catch { this.best = null; }
  }

  get hasLap() { return !!this.best && this.best.length >= STRIDE * 2; }

  /** a new lap started: drop the recording in progress */
  begin() { this.rec.length = 0; }

  /** called every frame while the lap clock runs */
  record(lapTime: number, pose: THREE.Object3D) {
    while (this.rec.length / STRIDE <= lapTime * RATE) {
      const p = pose.position, q = pose.quaternion;
      this.rec.push(p.x, p.y, p.z, q.x, q.y, q.z, q.w);
    }
  }

  /** the lap just finished is the new best: keep its recording */
  commit() {
    if (this.rec.length < STRIDE * 2) return;
    this.best = Float32Array.from(this.rec);
    try { localStorage.setItem(this.key, encode(this.best)); } catch { /* storage full: keep it for this visit only */ }
  }

  /** shows the best lap's car where it was `lapTime` seconds into its lap; hidden past its end */
  play(lapTime: number | null) {
    const b = this.best;
    const n = b ? b.length / STRIDE : 0;
    const f = lapTime === null ? -1 : lapTime * RATE;
    if (!b || f < 0 || f >= n - 1) { this.object.visible = false; return; }
    const i = Math.floor(f), t = f - i, a = i * STRIDE, c = a + STRIDE;
    _p.set(b[a], b[a + 1], b[a + 2]).lerp(_p2.set(b[c], b[c + 1], b[c + 2]), t);
    _q.set(b[a + 3], b[a + 4], b[a + 5], b[a + 6]);
    _q2.set(b[c + 3], b[c + 4], b[c + 5], b[c + 6]);
    _q.slerp(_q2, t);
    this.object.position.copy(_p);
    this.object.quaternion.copy(_q);
    this.object.updateMatrix();
    this.object.updateMatrixWorld(true);
    this.object.visible = true;
  }
}
