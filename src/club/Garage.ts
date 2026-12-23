import * as T from 'three';
import type { House } from './House';

// Collision and road samples in the same metre-scale coordinates as the building.
export class Garage {
  readonly spawn = new T.Vector3();
  readonly rotation = new T.Quaternion();
  private origin = new T.Vector3();
  private right = new T.Vector3(1,0,0);
  private back = new T.Vector3(0,0,1);
  private lip: T.Vector3[] = [];
  private walls:T.Box3[]=[];
  private x=0;
  private z=0;
  private ray=new T.Ray();
  private hit=new T.Vector3();

  constructor(h:House, readonly bay:number){
    this.origin.copy(h.scene.position);
    this.rotation.copy(h.scene.quaternion);
    this.right.applyQuaternion(this.rotation);
    this.back.applyQuaternion(this.rotation);
    this.spawn.set(h.cars[bay].x,-4.6,0).applyQuaternion(this.rotation).add(this.origin);
    for(let i=0;i<=66;i++)this.lip.push(h.lip(i*.5-24));
    const wall=(x:number,z:number,w:number,d:number,height=4.5)=>{
      this.walls.push(new T.Box3(new T.Vector3(x-w/2,-4.7,z-d/2),new T.Vector3(x+w/2,-4.6+height,z+d/2)));
    };
    for(const x of [-23,8]){
      wall(x,0,.3,12);
      wall(x+Math.sign(x),-5.98,2,.48);
    }
    wall(-7.5,6.43,31,1.2);
    for(const x of [-22.78,-17.5,-12.5,-7.5,-2.5,2.5,7.78])wall(x,-5.96,.58,.38);
    h.cars.forEach((slot,i)=>{
      if(i===bay)return;
      wall(slot.x,-5.96,5,.25);
      wall(slot.x,0,2.05,4.9,1.4);
    });
  }

  private local(p:T.Vector3){
    const dx=p.x-this.origin.x,dz=p.z-this.origin.z;
    if(Math.abs(dx)>30||Math.abs(dz)>30)return false;
    this.x=dx*this.right.x+dz*this.right.z;
    this.z=dx*this.back.x+dz*this.back.z;
    return this.x> -24.5 && this.x<9.5 && this.z<7.6 && this.z> -11;
  }

  manoeuvring(p:T.Vector3){
    const dx=p.x-this.origin.x,dz=p.z-this.origin.z;
    return Math.abs(dx*this.right.x+dz*this.right.z+7.5)<17 && Math.abs(dx*this.back.x+dz*this.back.z+3)<10.6;
  }

  private height(x:number,z:number){
    if(z>=-5.96)return -4.6;
    const k=T.MathUtils.clamp((x+24)*2,0,66),i=Math.min(65,Math.floor(k));
    const a=this.lip[i],b=this.lip[i+1];
    const edge=T.MathUtils.lerp(a.z,b.z,k-i);
    if(z<edge)return NaN;
    return T.MathUtils.lerp(-4.6,T.MathUtils.lerp(a.y,b.y,k-i),(z+5.96)/(edge+5.96));
  }

  ground(p:T.Vector3,n:T.Vector3){
    if(!this.local(p))return NaN;
    const x=this.x,z=this.z,y=this.height(x,z);
    if(!Number.isFinite(y))return NaN;
    const dx=(this.height(x+.04,z)-y)/.04||0;
    const dz=(this.height(x,z+.04)-y)/.04;
    n.set(0,1,0).addScaledVector(this.right,-dx).addScaledVector(this.back,-dz).normalize();
    return this.origin.y+y;
  }

  // Negative means use circuit barriers. Zero is the unobstructed apron or floor.
  contact(p:T.Vector3,n:T.Vector3){
    if(!this.local(p))return -1;
    const x=this.x,z=this.z;
    let depth=0;
    for(const {min,max} of this.walls){
      if(x<min.x||x>max.x||z<min.z||z>max.z)continue;
      const d=Math.min(x-min.x,max.x-x,z-min.z,max.z-z);
      if(d<=depth)continue;
      depth=d;
      if(d===x-min.x||d===max.x-x)n.copy(this.right).multiplyScalar(d===x-min.x?-1:1);
      else n.copy(this.back).multiplyScalar(d===z-min.z?-1:1);
    }
    return depth;
  }

  constrainCamera(car:T.Vector3,camera:T.PerspectiveCamera){
    if(!this.local(car)&&!this.local(camera.position))return;
    const {origin,direction}=this.ray;
    origin.copy(car);origin.y+=1;
    direction.subVectors(camera.position,origin);
    const distance=direction.length();
    if(distance<1.6)return;
    origin.sub(this.origin);
    const inv=this.rotation.clone().invert();
    origin.applyQuaternion(inv);direction.normalize().applyQuaternion(inv);
    let limit=distance;
    for(const wall of this.walls){
      if(this.ray.intersectBox(wall,this.hit))limit=Math.min(limit,origin.distanceTo(this.hit)-.18);
    }
    if(limit<distance){
      this.ray.at(Math.max(.15,limit),camera.position).applyQuaternion(this.rotation).add(this.origin);
      camera.position.y=Math.max(camera.position.y,car.y+1.34);
    }
  }
}
