import * as T from 'three';
import { clock } from './surface';

/** A flat sheet of water with moving ripples; at night it carries the lights of the shore. */
export function water(level: number, cx: number, cz: number, color: number, night: boolean, wet: boolean) {
  const g = new T.CircleGeometry(6500, 40).rotateX(-Math.PI / 2);
  const mat = new T.MeshStandardMaterial({ color, roughness: 0.1, metalness: 0 });
  mat.name = 'water';
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.clock = clock;
    sh.vertexShader = 'varying vec3 vSpot;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvSpot=(modelMatrix*vec4(position,1.)).xyz;');
    sh.fragmentShader = `varying vec3 vSpot; uniform float clock; vec2 rip; float farAway;
      float h3(vec2 p){p=fract(p*vec2(.1031,.1137));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
      float soft3(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h3(i),h3(i+vec2(1.,0.)),f.x),mix(h3(i+vec2(0.,1.)),h3(i+vec2(1.,1.)),f.x),f.y);}
      float swell(vec2 p){return soft3(p*.21+vec2(clock*.31,clock*.17))+.55*soft3(p*.57-vec2(clock*.42,-clock*.3))+.3*soft3(p*1.45+vec2(clock*.7,clock*.5));}\n` + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 ray=vSpot-cameraPosition; farAway=length(ray); vec2 e=vec2(.35,0.);
        float s0=swell(vSpot.xz); rip=vec2(swell(vSpot.xz+e.xy)-s0,swell(vSpot.xz+e.yx)-s0)*${wet ? '.75' : '.5'}/(1.+farAway*.012);
        diffuseColor.rgb*=(.8+.3*soft3(vSpot.xz*.011)+.1*s0)${night ? '*.14' : ''};`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(.09+farAway*.00016,.09,.36);')
      .replace('#include <normal_fragment_maps>', 'normal=normalize(normal+mat3(viewMatrix)*vec3(-rip.x,0.,-rip.y));')
      .replace('#include <emissivemap_fragment>', night ? `{
        // lights ashore stretch towards the viewer
        vec2 d=normalize(ray.xz); float a=atan(d.y,d.x)*46.+rip.x*2.5, v=-normalize(ray).y;
        // broad columns with soft edges, broken up by the waves and gone in the distance
        float c1=soft3(vec2(a,3.)), c2=h3(vec2(floor(a*.31),9.)), broken=soft3(vec2(a*3.+rip.y*5.,vSpot.x*.35+vSpot.z*.35+clock*.7));
        vec3 lamp=mix(vec3(1.,.62,.32),mix(vec3(.55,.72,1.),vec3(1.,.35,.5),step(.85,c2)),step(.62,c2));
        totalEmissiveRadiance+=lamp*smoothstep(.55,.95,c1)*(.25+.9*broken)*smoothstep(.0,.03,v)*(1.-smoothstep(.12,.5,v))*smoothstep(12.,90.,farAway)*(1.-smoothstep(500.,1500.,farAway))*.3;
      }` : '');
  };
  const m = new T.Mesh(g, mat);
  m.name = 'water';
  m.position.set(cx, level, cz);
  m.receiveShadow = true;
  return m;
}

/** Haze lit from below by the town: strongest at the horizon, gone overhead. */
export function glow(color: number, cx: number, low: number, cz: number) {
  const g = new T.CylinderGeometry(7600, 7600, 3000, 40, 1, true).translate(0, 1400, 0);
  const mat = new T.MeshBasicMaterial({ color, side: T.BackSide, transparent: true, depthWrite: false, fog: false, blending: T.AdditiveBlending, toneMapped: false });
  mat.name = 'glow';
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = 'varying vec3 vSpot;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvSpot=position;');
    sh.fragmentShader = 'varying vec3 vSpot;\n' + sh.fragmentShader.replace('#include <color_fragment>', `float up=max(0.,vSpot.y/2900.), a=atan(vSpot.z,vSpot.x);
      diffuseColor.rgb*=(exp(-up*5.)*(.75+.2*sin(a*2.+1.)+.12*sin(a*5.))-.0067)*1.1*step(0.,vSpot.y+100.);`);
  };
  const m = new T.Mesh(g, mat);
  m.name = 'water'; m.position.set(cx, low, cz); m.renderOrder = -1;
  return m;
}
