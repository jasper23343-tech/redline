import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as T from 'three'; import fs from 'fs';
const b=fs.readFileSync('public/models/mechanic.glb'),size=b.readUInt32LE(12),j=JSON.parse(b.slice(20,20+size));delete j.images;delete j.textures;delete j.materials;delete j.meshes[0].primitives[0].material;j.buffers[0].uri='data:application/octet-stream;base64,'+b.slice(size+28).toString('base64');
globalThis.ProgressEvent=class {};
const g=await new GLTFLoader().parseAsync(JSON.stringify(j),'');
const m=new T.AnimationMixer(g.scene);m.clipAction(g.animations[0]).play();m.setTime(.25);
g.scene.traverse(o=>{if(o.isBone)console.log(o.name,o.getWorldPosition(new T.Vector3()).toArray().map(n=>n.toFixed(2)).join(' '))})
