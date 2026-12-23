import fs from 'node:fs'
import assert from 'node:assert/strict'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
function load(path){
 const b=fs.readFileSync(path),e=20+b.readUInt32LE(12)
 assert.equal(b.readUInt32LE(8),b.length)
 const g=JSON.parse(b.subarray(20,e))
 function data(i){
  const a=g.accessors[i],v=g.bufferViews[a.bufferView],offset=e+8+(v.byteOffset||0)+(a.byteOffset||0)
  const t={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType]
  return new t(b.buffer,b.byteOffset+offset,a.count*({VEC3:3,VEC4:4,VEC2:2,SCALAR:1}[a.type]))
 }
 const primitives=name=>g.meshes[g.nodes.find(n=>n.name===name).mesh].primitives
 const mat=p=>g.materials[p.material].name
 return {g,data,primitives,mat,b}
}
const old=load('work/career/before-kart.glb')
const wheels=['wheel_FL','wheel_FR','wheel_RL','wheel_RR']
for(const k of [0,4]){
 const model=load('public/career/class'+k+'.glb'),{g,data,primitives,mat,b}=model
 const names=[...wheels,...(k?['Chassis','flap_front','flap_rear']:['Frame','Suit'])]
 assert.deepEqual(g.scenes[g.scene].nodes.map(i=>g.nodes[i].name).sort(),names.sort())
 console.log('Class',k,g.materials.map(m=>m.name).join(' '))
 const materials=k?'Fixed Team Slick':'Rims Chassis Body Tires Engine Plastic Carbon NumberPanel Alloy Seat Hose Visera Mono1 Casco2 Casco Piel Mono2 Mono2_0'
 assert.deepEqual(g.materials.map(m=>m.name).sort(),materials.split(' ').sort())
 let total=0,min=Infinity
 for(const n of g.nodes){
  const t=n.translation||[0,0,0]
  let count=0,low=Infinity
  for(const p of primitives(n.name)){
   const a=g.accessors[p.attributes.POSITION],idx=data(p.indices)
   assert(idx.every(i=>i<a.count)&&idx.length%3===0)
   for(const i of Object.values(p.attributes))assert(data(i).every(Number.isFinite)&&g.accessors[i].count===a.count)
   assert(p.attributes.NORMAL!=null)
   if(k){
    const col=data(p.attributes.COLOR_0)
    if(mat(p)==='Team')assert(col.every(x=>x===255||x===65535||x===1))
   }
   low=Math.min(low,t[1]+a.min[1])
   count+=idx.length/3
  }
  if(n.name!=='Suit')total+=count
  if(n.name.startsWith('wheel')){
   assert(Math.abs(low)<.00001)
   const front=n.name.includes('_F')
   const a=primitives(n.name).map(p=>g.accessors[p.attributes.POSITION])
   const width=Math.max(...a.map(x=>x.max[0]))-Math.min(...a.map(x=>x.min[0]))
   assert(Math.abs(width-(k?(front?.28:.375):(front?.115:.18)))<.003)
   if(k)assert(Math.abs(Math.abs(t[0])+width/2-.95)<.00001&&Math.abs(Math.abs(t[2])-1.7)<.00001)
   else for(const i of [0,2])assert.equal(t[i],old.g.nodes.find(a=>a.name===n.name).translation[i])
  }
  min=Math.min(min,low)
  console.log(n.name,count,t.map(x=>+x.toFixed(6)).join(','),'minY',+low.toFixed(6))
 }
 console.log('budget',total,'minY',min)
 assert(total<=(k?40000:45000))
 if(!k){
  assert.equal(g.nodes.find(n=>n.name==='Suit').mesh,1)
  for(const p of primitives('Suit')){
   const q=old.primitives('Suit').find(a=>old.mat(a)===mat(p))
   for(const key in q.attributes)assert(data(p.attributes[key]).every((x,i)=>x===old.data(q.attributes[key])[i]))
   assert.deepEqual(data(p.indices),old.data(q.indices))
   assert.deepEqual(g.materials[p.material],old.g.materials[q.material])
  }
  console.log('Suit attributes, indices and materials identical')
  for(const m of ['Tires','Rims']){
   function steering(o){
    const p=o.primitives('Frame').find(a=>o.mat(a)===m),v=o.data(p.attributes.POSITION)
    const pts=[]
    for(let i=0;i<v.length;i+=3)if(v[i+1]>.38685&&v[i+2]>-.132&&v[i+2]<.015)pts.push(v.slice(i,i+3).join(','))
    return pts.sort()
   }
   const a=steering(old),d=steering(model)
   assert.deepEqual(a,d)
   console.log(m,'steering vertices',a.length,d.length,a.join('|')===d.join('|'))
  }
 }
 if(k){
  for(const [name,edge] of [['flap_front',.827],['flap_rear',.539]]){
   let extent=0,low=Infinity
   const h=g.nodes.find(n=>n.name===name).translation[1]
   for(const p of primitives(name)){
    const v=data(p.attributes.POSITION)
    for(let i=0;i<v.length;i+=3){
     extent=Math.max(extent,Math.abs(v[i]))
     for(let deg=0;deg<=35;deg++){
      const r=deg*Math.PI/180
      low=Math.min(low,h+v[i+1]*Math.cos(r)-v[i+2]*Math.sin(r))
     }
    }
   }
   // Rotation around X leaves the lateral extent unchanged. Endplate inner
   // limits above use the thickest control sections before subdivision.
   assert(extent<edge&&low>0)
   console.log(name,'endplate clearance mm >=',((edge-extent)*1000).toFixed(2),'min swept Y',low.toFixed(4))
  }
 }else{
  assert.deepEqual(g.nodes.find(n=>n.name==='Suit').translation,old.g.nodes.find(n=>n.name==='Suit').translation)
  let back=0
  for(const p of primitives('Frame')){
   const v=data(p.attributes.POSITION)
   for(let i=0;i<v.length;i+=3)if(Math.abs(v[i])<=.145&&Math.abs(v[i+1]-.20685)<=.0725)back=Math.max(back,v[i+2])
  }
  console.log('Rear centre max vertex Z',back)
  assert(back<.897)
 }
 const scene=(await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),'')).scene
 assert(names.every(name=>scene.children.some(n=>n.name===name)))
 console.log('Three.js parse OK')
}
