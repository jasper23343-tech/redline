/** Broad basins in world metres, shared by tyre contacts and the road shader.
 * Small texture detail only disturbs the optical boundary of each pool. */
export function standingWater(x: number, z: number, edge: number, wet: number) {
  const basin = Math.sin(.49*x + .27*z) + .72*Math.sin(.63*z - .84*x)
    + .46*Math.sin(1.58*x + 1.19*z) + .32*Math.sin(2.4*z - .91*x);
  const t = Math.max(0, Math.min(1, (basin + .65*edge*edge + 3*(wet-.9) - .73) / .84));
  return t*t*(3-2*t);
}

export const waterGLSL = /* glsl */ `
float basinAt(vec2 p, float edge, float wet) {
  return sin(dot(p,vec2(.49,.27))) + .72*sin(dot(p,vec2(-.84,.63)))
     + .46*sin(dot(p,vec2(1.58,1.19))) + .32*sin(dot(p,vec2(-.91,2.4)))
     + .65*edge*edge + 3.*(wet-.9);
}
// Staggered impacts within a cell, with a trough behind each expanding crest.
// Keep the whole wave inside the cell so no neighbouring searches are needed.
vec2 dropWave(vec2 p, float sec) {
  vec2 cell = floor(p);
  float hash = fract(dot(fract(cell * vec2(.1031,.11369)), vec2(19.71,31.39)));
  float age = fract(sec + hash);
  vec2 q = fract(p) - .5 + .22*(fract(vec2(17.3,43.7)*(hash+floor(sec+hash)*.37))-.5);
  float r = length(q);
  float d = r - .39*age;
  return q/max(.018,r) * sin(104.*d) * exp(-420.*d*d) * (1.-age) * smoothstep(.0,.09,age);
}
`;
