import * as THREE from 'three';
import type { TrackData } from './TrackData';

/** Track-relative markers survive circuit elevation and changes to the start-line position. */
export function pitSigns(track: TrackData, scene: THREE.Scene) {
  const pit = track.pit;
  if (!pit) return;
  const group = new THREE.Group();
  group.name = 'pit-signs';
  const steel = new THREE.MeshStandardMaterial({color:0x383e41,roughness:.48});
  function board(s:number, offset:number, text:string, width:number, height:number, colour:string, post:number) {
    const canvas = document.createElement('canvas');
    canvas.width = 768; canvas.height = 160;
    const c = canvas.getContext('2d')!;
    c.fillStyle='#10151a'; c.fillRect(0,0,768,160);
    c.fillStyle=colour; c.fillRect(0,148,768,12);
    c.font='italic 900 102px Arial'; c.textAlign='center'; c.fillText(text,384,112,735);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy=4;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(width,width*160/768),new THREE.MeshBasicMaterial({map:tex}));
    const t = pit!.side*(track.halfWidth(s)+offset);
    const point = track.worldPoint(s,t);
    const right = track.rightAt(s);
    face.rotation.y = Math.atan2(-right.z,right.x);
    face.position.copy(point); face.position.y+=height;
    const pole = new THREE.Mesh(new THREE.BoxGeometry(.12,height,.12),steel);
    pole.position.copy(point).addScaledVector(right,pit!.side*post);
    pole.position.y+=height/2;
    group.add(face,pole);
  }
  const arrow = pit.side>0 ? 'PIT  →' : '←  PIT';
  board(pit.s0-90,1.3,arrow+'   90 m',4.6,3.6,'#ffcf36',0);
  board(pit.s1-6,pit.width*.5,'PIT   /   '+Math.round(pit.limit*3.6),6.8,4.4,'#ffcf36',pit.width*.5);
  board(pit.box+3.38,pit.width-2.2,'YOUR BOX',4.0,3.55,'#c6f135',2.2);
  board(pit.s2-5,pit.width*.5,'PIT EXIT',5,4,'#ffffff',pit.width*.5);
  scene.add(group);
}
