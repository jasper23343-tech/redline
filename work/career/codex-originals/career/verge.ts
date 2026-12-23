import * as T from 'three';
import type { Road } from './sim';

// A small moving window of static grass clumps keeps the cost independent of
// lap length. Triangle tips lean away from the kerb, with darker roots.
export function verge(scene:T.Scene, road:Road, light:boolean) {
  const g=new T.BufferGeometry(), pos:number[]=[],rgb:number[]=[];
  for(let i=0;i<9;i++) {
    const x=Math.sin(i*8.1)*.39,z=Math.cos(i*5.3)*.29,h=.045+.072*(i%4)/3;
    pos.push(x-.016,0,z-.012,x+.016,0,z+.012,x+.032,h,z+.03);
    rgb.push(.03,.033,.009,.03,.033,.009,.16,.195,.055);
  }
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  const span=light?40:66, density=light?6:10;
  const grass=new T.InstancedMesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),span*density*2);
  grass.frustumCulled=false;
  const mat=new T.Matrix4(),tint=new T.Color();
  let last=-Infinity;
  scene.add(grass);
  return (s:number)=>{
    const head=Math.floor(s);
    if(last===head) return;
    const start=head-9;
    for(let meter=start;meter<start+span;meter++){
      if(meter>=last-9 && meter<last-9+span) continue;
      const slot=((meter%span)+span)%span;
      let seed=(Math.abs(meter)+1)*137;
      const random=()=> (seed=seed*16807%2147483647)/2147483647;
      for(let j=0;j<density*2;j++){
        const side=j%2?1:-1, dist=meter+random();
        const {p,a}=road.at(dist,side*(road.w+1.28+random()*2.42));
        const pit=side===1 && ((dist%road.L+road.L)%road.L<36 || (dist%road.L+road.L)%road.L>road.L-55);
        const idx=slot*density*2+j;
        mat.makeRotationY(-a+random()*3).setPosition(p.x,pit?-2:-.014,p.z);
        grass.setMatrixAt(idx,mat);
        grass.setColorAt(idx,tint.setScalar(.46+random()*.43));
      }
    }
    grass.instanceMatrix.needsUpdate=true;
    grass.instanceColor!.needsUpdate=true;
    last=head;
  };
}
