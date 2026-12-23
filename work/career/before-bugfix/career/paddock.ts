import * as T from 'three';
import { colors } from './state';
import { wheelAxis, wheelPivot } from './kartDash';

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

// The steering wheel, gloves and sleeves share one tilted shaft. Vertex colour red runs
// from 0 at the shoulder to 1 at the wrist, so the sleeves fade to the still pose.
export function rigControls(mesh: T.Mesh, angle: { value: number }) {
  const mat = mesh.material as T.MeshStandardMaterial;
  const wheel = mesh.name === 'Steering';
  if (!wheel && mat.name !== 'Mono1') return;
  const m = mat.clone();
  mesh.material = m;
  const offset = wheel ? 'vec3(0.)' : 'vec3(0.,.37315,.15)';
  const influence = wheel ? '1.' : 'uv.x<.25 ? smoothstep(.40,.98,color.r) : uv.x<.75 ? 1. : 0.';
  m.customProgramCacheKey = () => 'kart-column-' + wheel;
  m.onBeforeCompile = (shader) => {
    shader.uniforms.wheelAngle = angle;
    shader.uniforms.wheelHub = { value: wheelPivot };
    shader.uniforms.wheelAxis = { value: wheelAxis };
    shader.vertexShader =
      'uniform float wheelAngle; uniform vec3 wheelHub, wheelAxis;\n' +
      shader.vertexShader.replace(
        '#include <beginnormal_vertex>',
        `#include <beginnormal_vertex>
   vec3 point=position+${offset};
   float rotation=wheelAngle*(${influence});
   vec3 axis=wheelAxis;
   objectNormal=objectNormal*cos(rotation)+cross(axis,objectNormal)*sin(rotation)+axis*dot(axis,objectNormal)*(1.-cos(rotation));`,
      ).replace('#include <begin_vertex>', `#include <begin_vertex>
   vec3 v=point-wheelHub;
   transformed+=v*(cos(rotation)-1.)+cross(axis,v)*sin(rotation)+axis*dot(axis,v)*(1.-cos(rotation));
  `,
      );
  };
}

