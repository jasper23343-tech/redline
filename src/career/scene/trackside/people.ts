import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** Crew and marshals: one low figure, tinted per person. The helmet and overalls take the colour, boots, gloves and visor stay dark. */
export class People {
  private list: { m: T.Matrix4; c: T.Color }[] = [];
  add(p: T.Vector3, yaw: number, color: number, size = 1) {
    this.list.push({ m: new T.Matrix4().compose(p.clone(), new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), -yaw), new T.Vector3(size, size, size)), c: new T.Color(color) });
  }
  build() {
    const part = (g: T.BufferGeometry, x: number, y: number, z: number, v: number, tilt = 0, roll = 0) => {
      const q = g.toNonIndexed(); q.deleteAttribute('uv');
      q.rotateZ(tilt); q.rotateX(roll); q.translate(x, y, z);
      q.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(q.getAttribute('position').count * 3).fill(v), 3));
      return q;
    };
    const limb = (r0: number, r1: number, h: number) => new T.CylinderGeometry(r0, r1, h, 6, 1, true);
    // faces +x
    const body = mergeGeometries([
      part(limb(0.1, 0.07, 0.84), 0, 0.5, -0.1, 0.72), part(limb(0.1, 0.07, 0.84), 0.03, 0.5, 0.1, 0.72),
      part(new T.BoxGeometry(0.26, 0.09, 0.11), 0.04, 0.045, -0.1, 0.04), part(new T.BoxGeometry(0.26, 0.09, 0.11), 0.07, 0.045, 0.1, 0.04),
      part(limb(0.2, 0.15, 0.58).scale(0.68, 1, 1) as T.BufferGeometry, 0, 1.17, 0, 1), part(limb(0.06, 0.2, 0.08).scale(0.7, 1, 1) as T.BufferGeometry, 0, 1.5, 0, 1),
      part(limb(0.065, 0.05, 0.58), 0.07, 1.16, -0.25, 0.9, 0.3), part(limb(0.065, 0.05, 0.58), 0.12, 1.18, 0.25, 0.9, 0.5),
      part(new T.SphereGeometry(0.135, 8, 6), 0.01, 1.66, 0, 1.1), part(new T.BoxGeometry(0.06, 0.08, 0.19), 0.115, 1.66, 0, 0.03),
    ])!;
    const mesh = new T.InstancedMesh(body, new T.MeshLambertMaterial({ vertexColors: true }), Math.max(1, this.list.length));
    this.list.forEach((q, i) => { mesh.setMatrixAt(i, q.m); mesh.setColorAt(i, q.c); });
    mesh.count = this.list.length; mesh.name = 'crew'; mesh.castShadow = mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    return mesh;
  }
}

/** Flags on poles, waving in the vertex shader. */
export class Flags {
  private list: { p: T.Vector3; yaw: number; w: number; cell: number[] }[] = [];
  readonly time = { value: 0 };
  add(p: T.Vector3, yaw: number, w: number, cell?: number[]) { if (cell) this.list.push({ p, yaw, w, cell }); }
  build(map: T.Texture) {
    const g = new T.PlaneGeometry(1, 0.66, 8, 1).translate(0.5, 0, 0);
    g.setAttribute('rect', new T.InstancedBufferAttribute(new Float32Array(this.list.flatMap((f) => f.cell.slice(0, 4))), 4));
    const mat = new T.MeshLambertMaterial({ map, side: T.DoubleSide });
    mat.name = 'flags';
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.wind = this.time;
      sh.vertexShader = 'attribute vec4 rect; uniform float wind;\n' + sh.vertexShader
        .replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv=mix(rect.xy,rect.zw,uv);')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          float ph=instanceMatrix[3].x*.7+instanceMatrix[3].z*.4; transformed.z+=sin(uv.x*7.-wind*6.+ph)*.13*uv.x; transformed.y-=uv.x*uv.x*(.1+.05*sin(wind*2.+ph));`);
    };
    const mesh = new T.InstancedMesh(g, mat, Math.max(1, this.list.length));
    this.list.forEach((f, i) => mesh.setMatrixAt(i, new T.Matrix4().compose(f.p, new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), -f.yaw), new T.Vector3(f.w, f.w, f.w))));
    mesh.count = this.list.length; mesh.name = 'flags'; mesh.computeBoundingSphere();
    return mesh;
  }
}
