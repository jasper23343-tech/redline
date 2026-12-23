import * as T from 'three';

export const PLAIN = 0, WINDOWS = 1, GLOW = 2, SIGNAL = 3, GLASS = 4;
type Item = { m: T.Matrix4; color: number; kind: number };

/** Boxes for everything built, batched per 260 m tile so the parts out of sight cost nothing. */
export class Kit {
  private tiles = new Map<string, Item[]>();
  readonly signal = { value: new T.Vector4(0.1, 1, 0.25, 0) };
  readonly material: T.MeshStandardMaterial;
  constructor(night: boolean) {
    const mat = (this.material = new T.MeshStandardMaterial({ roughness: 0.72, metalness: 0.05 }));
    mat.name = 'built';
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.signal = this.signal;
      sh.vertexShader = 'attribute float kind; varying float vKind; varying vec3 vBox; varying vec3 vCell;\n' + sh.vertexShader.replace(
        '#include <begin_vertex>', `#include <begin_vertex>
        vec3 size=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
        vKind=kind; vBox=(position+vec3(0.,.5,0.))*size; if(abs(normal.x)>.5)vBox.x=vBox.z;
        if(abs(normal.y)>.5)vKind=kind==1.?0.:kind;
        vCell=vec3(fract(instanceMatrix[3].x*.137),fract(instanceMatrix[3].z*.171),size.y);`);
      sh.fragmentShader = `varying float vKind; varying vec3 vBox,vCell; uniform vec4 signal; float pane0;\n
        float h21(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*45758.5);}\n` + sh.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>
        pane0=0.;
        if(vKind>.5&&vKind<1.5){
          vec2 g=vBox.xy/vec2(2.6,3.4); vec2 f=abs(fract(g)-.5); vec2 a=clamp(fwidth(g),.004,.5);
          pane0=(1.-smoothstep(.34-a.x,.34+a.x,f.x))*(1.-smoothstep(.3-a.y,.3+a.y,f.y))*step(3.4,vBox.y);
          diffuseColor.rgb*=.86+.14*h21(floor(g)+vCell.xy*7.);
          diffuseColor.rgb*=1.-.3*(1.-smoothstep(0.,.05+a.y,abs(fract(g.y)-.02)));
        }
        if(vKind>3.5)pane0=1.-.9*step(.485,abs(fract(vBox.x/1.7)-.5));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.018,.028,.037),pane0);`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,.08,pane0);')
        .replace('#include <emissivemap_fragment>', `
        if(vKind>1.5&&vKind<2.5)totalEmissiveRadiance+=diffuseColor.rgb*7.;
        if(vKind>2.5&&vKind<3.5)totalEmissiveRadiance+=mix(signal.rgb,vec3(1.),0.)*signal.w*6.;
        ${night ? 'if(pane0>.5){float r=h21(floor(vBox.xy/vec2(2.6,3.4))+floor(vCell.xy*50.));if(r>.52)totalEmissiveRadiance+=mix(vec3(1.,.62,.3),vec3(.7,.85,1.),step(.86,r))*(.25+r*.6);}' : ''}`);
    };
  }
  add(m: T.Matrix4, color: number, kind = PLAIN) {
    const e = m.elements, key = Math.floor(e[12] / 260) + ',' + Math.floor(e[14] / 260);
    (this.tiles.get(key) ?? this.tiles.set(key, []).get(key)!).push({ m, color, kind });
  }
  /** A frame at a point: x along `yaw`, y up, z to the right. */
  frame(p: T.Vector3, yaw: number) {
    const base = new T.Matrix4().makeRotationY(-yaw).setPosition(p), one = new T.Quaternion();
    const box = (x: number, y: number, z: number, sx: number, sy: number, sz: number, color: number, kind = PLAIN, q = one) =>
      this.add(new T.Matrix4().compose(new T.Vector3(x, y, z), q, new T.Vector3(sx, sy, sz)).premultiply(base), color, kind);
    const beam = (a: [number, number, number], b: [number, number, number], w: number, color: number, d = w) => {
      const v = new T.Vector3(...b).sub(new T.Vector3(...a)), len = v.length();
      const mid = new T.Vector3(...a).addScaledVector(v, 0.5);
      box(mid.x, mid.y, mid.z, len, w, d, color, PLAIN, new T.Quaternion().setFromUnitVectors(new T.Vector3(1, 0, 0), v.normalize()));
    };
    return { box, beam };
  }
  build() {
    const group = new T.Group(), shape = new T.BoxGeometry(), tint = new T.Color();
    for (const list of this.tiles.values()) {
      const g = shape.clone(), kinds = new Float32Array(list.length);
      const mesh = new T.InstancedMesh(g, this.material, list.length);
      list.forEach((o, i) => {
        mesh.setMatrixAt(i, o.m);
        mesh.setColorAt(i, tint.setHex(o.color));
        kinds[i] = o.kind;
      });
      g.setAttribute('kind', new T.InstancedBufferAttribute(kinds, 1));
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.computeBoundingSphere();
      group.add(mesh);
    }
    shape.dispose();
    return group;
  }
}

export function sign(width: number, height: number, draw: (c: CanvasRenderingContext2D) => void, aniso = 8) {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  draw(canvas.getContext('2d')!);
  const t = new T.CanvasTexture(canvas);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = aniso;
  return t;
}
