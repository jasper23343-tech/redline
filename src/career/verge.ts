import * as T from 'three';
import type { Road } from './sim';
import { apron } from './scene/ground';

// A small moving window of static grass clumps keeps the cost independent of
// lap length. Triangle tips lean away from the kerb, with darker roots.
export function verge(scene:T.Scene, road:Road, light:boolean, bare:(s:number,side:number)=>boolean) {
  const g=new T.BufferGeometry(), pos:number[]=[],rgb:number[]=[];
  for(let i=0;i<9;i++) {
    const x=Math.sin(i*8.1)*.39,z=Math.cos(i*5.3)*.29,h=.03+.035*(i%4)/3;
    pos.push(x-.016,0,z-.012,x+.016,0,z+.012,x+.032,h,z+.03);
    rgb.push(.2,.32,.07,.2,.32,.07,.27,.42,.11);
  }
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(pos.map((_,i)=>i%3===1?1:0),3));
  const blades=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  // lit like the ground they stand on, whichever way a blade faces
  blades.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;');};
  const span=light?40:66, density=light?6:10;
  const grass=new T.InstancedMesh(g,blades,span*density*2);
  grass.frustumCulled=false; grass.receiveShadow=true;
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
        const pit=side===1 && (road.inPits(dist) || apron(road,dist)>.5);
        const idx=slot*density*2+j;
        mat.makeRotationY(-a+random()*3).setPosition(p.x,bare(dist,side)||pit?-1e3:p.y-.02,p.z);
        grass.setMatrixAt(idx,mat);
        grass.setColorAt(idx,tint.setScalar(.46+random()*.43));
      }
    }
    grass.instanceMatrix.needsUpdate=true;
    grass.instanceColor!.needsUpdate=true;
    last=head;
  };
}
