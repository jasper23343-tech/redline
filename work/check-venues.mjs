import { registerHooks } from 'node:module'
import fs from 'node:fs'
import * as T from 'three'
registerHooks({ resolve(spec,context,next){if(spec.startsWith('./')&&!spec.endsWith('.ts')) spec+='.ts';return next(spec,context)} })
const {Road}=await import('../src/career/sim.ts')
const {addVenue}=await import('../src/career/venues.ts')
const {tracks}=await import('../src/career/state.ts')
globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})})}
const routes=JSON.parse(fs.readFileSync('public/career/routes.json'))
for(const id in tracks){
 const rd=new Road(id,routes), scene=new T.Scene()
 addVenue(scene,rd,id)
 const mesh=scene.children[0],m=new T.Matrix4(),a=new T.Box3(),v=new T.Vector3()
 let min=Infinity
 for(let i=0;i<mesh.count;i++){
   mesh.getMatrixAt(i,m)
   a.setFromCenterAndSize(v.set(0,0,0),v.clone().setScalar(1)).applyMatrix4(m)
   if(a.min.y>4.5)continue
   for(const p of rd.path)min=Math.min(min,a.distanceToPoint(v.copy(p).setY(a.min.y))-rd.w)
 }
 console.log(id,mesh.count,min)
}
