import * as T from 'three';
import { horizon } from './horizon';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';

export async function lighting(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  light: boolean,
  wet: boolean,
  dusk: boolean,
  desert: boolean,
  urban: boolean,
  width: number,
  relief: number,
  direction:T.Vector3,
  id:string,
) {
  const loader = new T.TextureLoader();
  async function tile(name: string, color = true) {
    const t = await loader.loadAsync(light && name.startsWith('asphalt_track/')
      ? './career/' + (color ? 'surface' : 'normal') + '.webp'
      : './assets/ph/' + name + '.webp');
    if (color) t.colorSpace = T.SRGBColorSpace;
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), light ? 4 : 8);
    return t;
  }
  const [sky, road, normal, ground, concrete] = await Promise.all([
    new HDRLoader().loadAsync('./assets/ph/kloppenheim_06_puresky/kloppenheim_06_puresky_2k.hdr'),
    tile('asphalt_track/asphalt_track_diff_2k'),
    tile('asphalt_track/asphalt_track_nor_gl_2k', false),
    tile(
      urban
        ? 'concrete_wall_006/concrete_wall_006_diff_1k'
        : desert
          ? 'dirt/dirt_diff_1k'
          : 'sparse_grass/sparse_grass_diff_1k',
    ),
    tile('concrete_wall_006/concrete_wall_006_diff_1k'),
  ]);
  sky.mapping = T.EquirectangularReflectionMapping;
  scene.environment = sky;
  scene.environmentIntensity = wet ? 0.44 : dusk ? .32 : .49;
  const peaks = horizon(scene, sky, wet, dusk, desert, urban, relief, direction);
  scene.environmentRotation.y = 1.8;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = wet ? 1.02 : dusk ? 1.12 : 1.04;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  scene.fog = new T.FogExp2(wet ? 0x8b99a3 : dusk ? 0xe6ab80 : 0xd1d7db, wet ? 0.007 : 0.0048);
  const sun = new T.DirectionalLight(wet ? 0xe2eafa : dusk ? 0xffab63 : 0xffe0b2, wet ? 0.92 : dusk ? 4.4 : 4.05);
  sun.castShadow = true;
  const resolution = light ? 1024 : 2048;
  sun.shadow.mapSize.set(resolution, resolution);
  Object.assign(sun.shadow.camera, { left: -25, right: 25, bottom: -17, top: 17, near: 0.5, far: 130 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.018;
  sun.shadow.bias = -0.00018;
  scene.add(sun, sun.target, new T.HemisphereLight(wet ? 0xc0d4eb : 0xcbe1ff, 0x938373, wet ? .83 : dusk ? .48 : .66));
  const wall=new T.Color(({'au-1953':0x125545,'be-1925':0x922125,'it-1922':0x126448,'nl-1948':0xdf620d,
    'us-2022':0x0f8192,'ae-2009':0x157689,'sg-2008':0x283c70,'gb-1948':0x175883} as Record<string,number>)[id]??0x233040);
  const plain = new T.Mesh(
    new T.PlaneGeometry(10000, 10000),
    new T.MeshLambertMaterial({ map: ground, color: desert ? 0xffe4bc : urban ? 0x94969a : 0xb1bf90 }),
  );
  const uv = plain.geometry.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 1400, uv.getY(i) * 1400);
  plain.rotation.x = -Math.PI / 2;
  plain.position.y = -0.065;
  plain.receiveShadow = true;
  scene.add(plain);
  const mirror = wet ? new T.WebGLRenderTarget(light ? 320 : 608, light ? 180 : 342, { depthBuffer: true }) : null;
  const virtual = new T.PerspectiveCamera();
  const virtualAim=new T.Vector3();
  const matrix = new T.Matrix4();
  let ticks = 0;
  const roadMat = new T.MeshStandardMaterial({ roughness: wet ? 0.48 : 0.89, metalness: 0, side: T.DoubleSide });
  roadMat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      groundTex: { value: ground },
      trackTex: { value: road },
      detail: { value: normal },
      cement: { value: concrete },
      mirrorTex: { value: mirror?.texture || road },
      mirrorVP: { value: matrix },
      wallPaint:{value:wall},
    });
    shader.vertexShader =
      'attribute vec3 route; varying vec3 worldP; varying vec3 across;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nworldP=position;across=route;',
      );
    shader.fragmentShader =
      `varying vec3 worldP; varying vec3 across;
   const float trackWidth=${width.toFixed(2)};
   uniform vec3 wallPaint;
   uniform sampler2D groundTex,trackTex,detail,cement,mirrorTex;uniform mat4 mirrorVP;
   const bool rainy=${wet ? 'true' : 'false'};
   ` +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
   vec2 asphaltUV=worldP.xz*.175;
   vec3 texel=texture2D(trackTex,asphaltUV).rgb;
   float largeNoise=texture2D(groundTex,worldP.xz*.039).r;
   vec3 grain=texture2D(detail,asphaltUV).rgb*2.-1.;
   float sheen=smoothstep(.066,.19,largeNoise+texel.r*.32);
   float lane=abs(across.x);
   float arc=across.z;
   float edge=lane-trackWidth;
   float tyre=abs(abs(across.x-.37*sin(arc*.073))-(trackWidth<6.?.61:.96));
   float rubber=1.-.24*exp(-pow(tyre*2.3,2.))-.09*exp(-tyre);
   if(across.y<.5){
    float scuff=texture2D(trackTex,vec2(across.x*.58,arc*.034)).r;
    diffuseColor.rgb=texel*vec3(.88,.89,.90)*rubber*(.81+largeNoise+scuff*.64)* (rainy?.61:1.);
    diffuseColor.rgb*=1.+.21*smoothstep(-1.15,-.22,edge);
   }else if(across.y<1.5){
    vec3 turf=texture2D(groundTex,worldP.xz*.19).rgb;
    vec3 grass=turf*${desert ? 'vec3(1.,.86,.63)' : urban ? 'vec3(.65)' : 'vec3(.67,.83,.42)'};
    grass*=.88+.14*smoothstep(-.15,.15,sin(arc*.95))+.55*largeNoise;
    diffuseColor.rgb=mix(vec3(.18,.115,.065)*(.65+texel.r),grass,smoothstep(.83,1.19,edge+grain.y*.24));
    diffuseColor.rgb*=.46+.54*smoothstep(0.,.85,4.-edge);
   }else if(across.y<2.5){
    vec3 cementRGB=texture2D(cement,vec2(arc*.26,worldP.y*.48)).rgb;
    float joint=abs(fract(arc*.25+.5)-.5);
    float panel=.55+.45*smoothstep(.002,.008+fwidth(arc)*.2,joint);
    float foot=.36+.64*smoothstep(.0,.35,worldP.y+cementRGB.r*.18);
    diffuseColor.rgb=vColor.rgb*(.28+cementRGB)*foot*panel;
    if(worldP.y<.87 && mod(arc,48.)<16.){
      float dash=step(.55,fract((arc+worldP.y*.59)*.72));
      diffuseColor.rgb=(.52+cementRGB)*mix(wallPaint,vec3(.95),dash*step(mod(arc,16.),3.));
      diffuseColor.rgb*=foot*panel;
    }
   }else diffuseColor.rgb=vColor.rgb*(.6+texel*.88);
   `,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
    if(across.y<.5)roughnessFactor=rainy?.65-.415*sheen:.83-.11*sheen-.17*(1.-rubber);
   `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
    if(across.y<.5)normal=normalize(normal+mat3(viewMatrix)*vec3(grain.x,0.,grain.y)*.18);
   `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
    if(rainy&&across.y<.5){
     vec4 clip=mirrorVP*vec4(worldP,1.);
     vec2 screen=clip.xy/clip.w*.5+.5;
     vec2 jitter=grain.xy*vec2(.012,.03)*(1.-sheen*.78);
     vec3 reflection=texture2D(mirrorTex,clamp(screen+jitter,.002,.998)).rgb;
     float fresnel=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
     vec2 fade=smoothstep(vec2(.0),vec2(.045),min(screen,1.-screen));
     outgoingLight=mix(outgoingLight,reflection,fade.x*fade.y*clamp((.1+.4*fresnel)*(.42+sheen),0.,.52));
    }
    #include <opaque_fragment>`,
        );
  };
  roadMat.vertexColors = true;
  function update(cam: T.PerspectiveCamera, center: T.Vector3, surface: T.Mesh) {
    sun.target.position.copy(center).addScaledVector(cam.getWorldDirection(virtualAim),8);
    sun.target.position.y=0;
    sun.position.copy(sun.target.position).addScaledVector(direction,62);
    if (!mirror || ticks++ % (light ? 3 : 2)) return;
    virtual.copy(cam);
    virtual.layers.set(0);
    virtual.position.y = -cam.position.y;
    const aim = cam.getWorldDirection(new T.Vector3());
    aim.y *= -1;
    virtual.up.set(0, -1, 0);
    virtual.lookAt(aim.add(virtual.position));
    virtual.updateMatrixWorld();
    matrix.multiplyMatrices(virtual.projectionMatrix, virtual.matrixWorldInverse);
    surface.visible = plain.visible = false;
    renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(mirror);
    renderer.render(scene, virtual);
    renderer.setRenderTarget(null);
    renderer.shadowMap.autoUpdate = true;
    surface.visible = plain.visible = true;
  }
  return {
    roadMat,
    update,
    dispose() {
      mirror?.dispose();
      sun.shadow.dispose();
      for (const t of [sky, normal, road, concrete, ground, peaks]) t.dispose();
    },
  };
}
