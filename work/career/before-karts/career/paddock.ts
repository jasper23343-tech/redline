import * as T from 'three';
import { colors } from './state';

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
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\npaintPos=position+vec3(0.,.062,0.);');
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
/** The scanned driver sits with the helmet on a long bare neck. Settle it onto the collar. */
const DROP = 0.062;
export function seatHelmet(model: T.Object3D) {
  model.getObjectByName('Suit')?.traverse((o) => {
    if (!(o instanceof T.Mesh) || o.geometry.userData.seated) return;
    const at = o.geometry.getAttribute('position');
    for (let i = 0; i < at.count; i++) {
      const y = at.getY(i);
      if (y > 0.4 && Math.abs(at.getX(i)) < 0.14 && at.getZ(i) > -0.05) at.setY(i, y - DROP * T.MathUtils.smoothstep(y, 0.4, 0.5));
    }
    at.needsUpdate = true;
    o.geometry.userData.seated = true;
    o.geometry.computeBoundingBox();
    o.geometry.computeBoundingSphere();
  });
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

