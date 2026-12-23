import * as T from 'three';
import { wheelAxis, wheelPivot } from './kartDash';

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

