import * as T from 'three';

// Sample a periodic ridgeline once at build time. Its three depth planes and
// the sky share one draw, without extra shadow casters or a post-process.
export function horizon(scene:T.Scene, sky:T.Texture, wet:boolean, dusk:boolean, desert:boolean, urban:boolean, relief:number,direction:T.Vector3) {
  const count = 2048;
  const bytes = new Uint8Array(count*4);
  for(let i=0;i<count;i++) {
    const angle=i*Math.PI*2/count;
    for(let j=0;j<3;j++){
      let height=.49;
      for(let k=0;k<9;k++) {
        height+=Math.sin(angle*(3<<k)+j*12.34+k*1.73)*.18*Math.pow(.68,k);
        height+=Math.sin(angle*(5<<k)-j*4.93+k*3.77)*.11*Math.pow(.64,k);
      }
      bytes[i*4+j]=Math.max(0,Math.min(255,height*255));
    }
    bytes[i*4+3]=255;
  }
  const peaks=new T.DataTexture(bytes,count,1);
  peaks.wrapS=T.RepeatWrapping;
  peaks.magFilter=peaks.minFilter=T.LinearFilter;
  peaks.needsUpdate=true;
  const dome=new T.Mesh(new T.SphereGeometry(600,36,20),new T.ShaderMaterial({
    depthWrite:false,side:T.BackSide,
    uniforms:{
      image:{value:sky}, ridge:{value:peaks},
      sunDir:{value:direction},
      haze:{value:new T.Color(wet?0x98a8b4:dusk?0xf7b47a:0xd7dfdf)},
      tint:{value:new T.Color(wet?0xaebaca:dusk?0xffc39d:0xffffff)},
      rock:{value:new T.Color(desert?0x976754:0x344b55)},
      elevation:{value:urban ? .035 : desert ? .105 : relief},
      strength:{value:wet?.08:dusk?1.25:.76},
    },
    vertexShader:`varying vec3 ray;
    void main(){ray=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position.z=gl_Position.w;}`,
    fragmentShader:`uniform sampler2D image,ridge;
    uniform vec3 sunDir,haze,tint,rock;
    uniform float elevation,strength;
    varying vec3 ray;
    void main(){
      vec3 dir=normalize(ray);
      float u=atan(dir.z,dir.x)*.15915494+.5;
      float v=asin(dir.y)*.31830989+.5;
      vec3 sky=texture2D(image,vec2(fract(u+.28648),v)).rgb*tint*.74;
      if(strength<.1){
        float cloud=dot(sky,vec3(.21,.72,.07));
        sky=mix(haze,vec3(.73,.82,.92)*cloud,.44)*.74;
      }
      float light=max(0.,dot(dir,sunDir));
      sky=mix(haze,sky,smoothstep(.01,.42,dir.y));
      vec3 h=texture2D(ridge,vec2(u,.5)).rgb*elevation*vec3(1.,.64,.39);
      float fade=max(.001,fwidth(dir.y));
      float slope=texture2D(ridge,vec2(u+.002,.5)).r-h.r/elevation;
      vec3 farHill=mix(rock,haze,.66+slope*.27);
      sky=mix(sky,farHill,1.-smoothstep(h.x,h.x+fade,dir.y));
      sky=mix(sky,mix(rock,haze,.48),1.-smoothstep(h.y,h.y+fade,dir.y));
      sky=mix(sky,mix(rock,haze,.29),1.-smoothstep(h.z,h.z+fade,dir.y));
      sky=mix(haze,sky,smoothstep(-.035,.089,dir.y));
      if(strength>.1)sky+=strength*vec3(1.,.64,.32)*(.56*pow(light,9.)+2.*pow(light,220.)+12.*smoothstep(.99991,.99996,light));
      gl_FragColor=vec4(sky,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  }));
  dome.frustumCulled=false;
  dome.renderOrder=50;
  scene.add(dome);
  return peaks;
}
