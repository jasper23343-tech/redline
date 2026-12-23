import * as T from 'three';
import type { Heat } from '/src/career/sim.ts';

// One batch, with no texture or feedback buffer. Sample the route behind each
// rear axle rather than attaching a rigid plume to the heading of the car.
export function spray(scene:T.Scene, h:Heat, light:boolean, level=.6){
  const steps=light?8:14;
  const geom=new T.PlaneGeometry();
  const opacity=new T.InstancedBufferAttribute(new Float32Array(h.field.length*steps*2),1);
  geom.setAttribute('density',opacity);
  const mat=new T.ShaderMaterial({
    depthWrite:false, transparent:true,
    vertexShader:`
      attribute float density;
      varying float strength;
      varying vec2 coord;
      void main(){
        coord=uv*2.-1.;
        strength=density;
        vec4 center=modelViewMatrix*instanceMatrix[3];
        center.xy+=position.xy*vec2(instanceMatrix[0].x,instanceMatrix[1].y);
        gl_Position=projectionMatrix*center;
      }`,
    uniforms:{level:{value:level}},
    fragmentShader:`
      uniform float level;
      varying float strength;
      varying vec2 coord;
      void main(){
        float falloff=max(0.,1.-dot(coord,coord));
        gl_FragColor=vec4(vec3(.50,.56,.60)*level,strength*falloff*falloff);
      }`
  });
  const batch=new T.InstancedMesh(geom,mat,opacity.count);
  batch.frustumCulled=false;
  batch.count=0;
  batch.layers.set(1);
  batch.renderOrder=3;
  scene.add(batch);
  const matrix=new T.Matrix4();
  const scale=h.k?1:.56;
  return (hidePlayer=false)=>{
    batch.count=0;
    for(const r of h.field){
      const lead=r.s-h.you.s;
      if(r.done || r.v<5 || lead>88 || lead< -7)continue;
      const speed=Math.min(1,(r.v-5)/26);
      const driver=r===h.you;
      if (driver && hidePlayer)continue;
      for(let i=0;i<steps;i++){
        const age=(i+((h.clock*3.2+i*.14)%1))/steps;
        const trail=age*r.v*(driver?.105:.38);
        if(driver && trail> (h.k?3.2:1.3))continue;
        const {p,a}=h.road.at(r.s-(h.k?2.1:.84)-trail,r.t);
        const width=(.58+age*(driver?.65:3.4))*scale;
        const height=width*.78;
        for(const side of [-1,1]){
          const dx=side*scale*(.82+age*.48+.12*Math.sin(i*3.1+h.clock*7+r.id));
          matrix.makeScale(width,height,1).setPosition(p.x-Math.sin(a)*dx,p.y+height*.33,p.z+Math.cos(a)*dx);
          batch.setMatrixAt(batch.count,matrix);
          opacity.setX(batch.count++,speed*(1-age)*(driver?.18:.34)*(8/steps));
        }
      }
    }
    opacity.needsUpdate=batch.instanceMatrix.needsUpdate=true;
  };
}
