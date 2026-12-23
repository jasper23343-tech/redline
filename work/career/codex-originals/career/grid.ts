import * as T from 'three';

// Keep the original UVs and normals. Alternate indices share vertex buffers with the player.
export async function driverLod(base:T.Object3D) {
  const result=new Map<T.BufferGeometry,T.BufferGeometry>();
  const response=await fetch('./career/driver-lod.bin');
  if(!response.ok) return result;
  const bytes=await response.arrayBuffer();
  const view=new DataView(bytes);
  const indices=new Map<number,Uint16Array>();
  for(let at=0; at+8<=bytes.byteLength;){
    const n=view.getUint32(at,true), len=view.getUint32(at+4,true);
    if(at+8+len*2>bytes.byteLength) break;
    indices.set(n,new Uint16Array(bytes,at+8,len));
    at+=8+len*2;
  }
  base.getObjectByName('Suit')?.traverse(o=>{
    if(!(o instanceof T.Mesh))return;
    const geometry=o.geometry as T.BufferGeometry;
    const index=indices.get(geometry.attributes.position.count);
    if(!index)return;
    const lod=new T.BufferGeometry();
    for(const [key,attr] of Object.entries(geometry.attributes))lod.setAttribute(key,attr);
    lod.setIndex(new T.BufferAttribute(index,1));
    result.set(geometry,lod);
  });
  return result;
}

// The field shares the same wheels. Keep the original hub transforms for steering
// and rotation but submit each unique primitive just once per pass.
export function batchWheels(scene:T.Scene, cars:{model:T.Object3D,wheels:T.Object3D[]}[]){
  const groups=new Map<T.BufferGeometry,{batch:T.InstancedMesh,parts:T.Mesh[]}>();
  for(const {wheels} of cars)for(const wheel of wheels)wheel.traverse(o=>{
    if(!(o instanceof T.Mesh))return;
    let group=groups.get(o.geometry);
    if(!group){
      const batch=new T.InstancedMesh(o.geometry,o.material,cars.length*4);
      batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
      batch.castShadow=batch.receiveShadow=true;
      batch.frustumCulled=false;
      scene.add(batch);
      group={batch,parts:[]};
      groups.set(o.geometry,group);
    }
    group.parts.push(o);
    o.visible=false;
  });
  const eye=new T.Vector3(), axis=new T.Vector3(), offset=new T.Vector3();
  return (camera:T.Camera)=>{
    camera.getWorldDirection(axis);
    eye.copy(camera.position);
    for(const {model} of cars)if(model.visible){
      // Keep the immediately trailing car for shadows. More distant cars
      // behind the camera shouldn't consume instances or shadow-map work.
      if(offset.subVectors(model.position,eye).dot(axis)<-7)model.visible=false;
      else model.updateMatrixWorld();
    }
    for(const {batch,parts} of groups.values()){
      batch.count=0;
      for(let i=0;i<parts.length;i++){
        const part=parts[i];
        let parent=part.parent;
        while(parent && parent.visible && parent!==scene)parent=parent.parent;
        if(parent===scene)batch.setMatrixAt(batch.count++,part.matrixWorld);
      }
      batch.instanceMatrix.needsUpdate=true;
    }
  };
}
