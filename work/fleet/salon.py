from pathlib import Path
p=Path('src/club/House.ts')
s=p.read_text(encoding='utf8').replace('  doorOpen=false;', '''  private slide=0;
  private hold=0;
  get doorOpen(){ return this.slide>.93 }
  openDoor(){ this.hold=1.4 }
  resetDoor(){
    this.hold=0;
    this.slide=0;
    this.updateDoor(0);
  }
  private updateDoor(dt:number){
    const p=this.camera.position;
    if((!this.lower || p.x>8) && Math.abs(p.x-8)<1.65 && Math.abs(p.z+4.22)<1.35)this.openDoor();
    this.hold=Math.max(0,this.hold-dt);
    this.slide=T.MathUtils.clamp(this.slide+dt*(this.hold>0?1.55:-1.15),0,1);
    const travel=.42+.84*T.MathUtils.smoothstep(this.slide,0,1);
    this.door.children[0].position.z=-travel;
    this.door.children[1].position.z=travel;
  }''')
a=s.index('    this.door.position.set')
b=s.index("    label('02",a)
s=s[:a]+'''    // The two leaves run behind the jambs on the stair side of the wall.
    this.door.position.set(8.18,0,-4.22);
    scene.add(this.door);
    const smoked=new T.MeshStandardMaterial({color:0x496658,roughness:.14,transparent:true,opacity:.42,depthWrite:false});
    for(const side of [-1,1]){
      box(steel,8,1.41,-4.22+side*.995,.24,2.82,.31);
      box(brass,7.851,1.41,-4.22+side*.88,.05,2.82,.064);
      const leaf=new T.Group();
      this.door.add(leaf);
      leaf.position.z=side*.42;
      box(oak,0,.37,0,.084,.74,.837,0,leaf);
      box(smoked,0,1.73,0,.033,1.98,.8,0,leaf);
      for(const edge of [-1,1])box(brass,0,1.39,.394*edge,.087,2.78,.05,0,leaf);
      for(const y of [.07,.74,1.18,1.23,2.74])box(brass,0,y,0,.09,.036,.83,0,leaf);
      box(warm,-.049,.77,0,.012,.014,.74,0,leaf);
    }
    box(brass,7.85,2.81,-4.22,.06,.072,1.83);
    box(warm,7.85,2.76,-4.22,.04,.018,1.68);
    label('GARAGE   ↓',7.84,3.14,-4.22,1.92,-Math.PI/2);
'''+s[b:]
s=s.replace('this.doorOpen&&this.door.position.z>2.18&&z> -5.03&&z< -3.42','this.doorOpen&&Math.abs(z+4.22)<.64').replace('Math.abs(x-8)<.39','x>7.61&&x<8.49').replace('    this.door.position.z=T.MathUtils.damp(this.door.position.z,this.doorOpen?2.44:0,6,dt);','    this.updateDoor(dt);')
s=s.replace("    label('APEX    /    CIRCUIT',1.3,2.4,6.85,6,Math.PI);",'''    this.loader.load(base+'club/salon.glb',({scene:salon})=>{
      salon.traverse(o=>{if(o instanceof T.Mesh)o.receiveShadow=true});
      scene.add(salon);
    });
    this.bounds.push([-4.59,4.59,4.02,7],[-6.9,-2.39,.04,2.96],[4.68,5.69,-4.11,-3.32],[4.69,5.68,.51,1.34]);
    for(const x of [-3.24,-2.16,-1.08,1.08,2.16,3.24])this.shadow(x,4.38,1.18,1.18);
    this.shadow(0,5.3,13,2.65);
    this.shadow(-4.64,1.96,6.1,2.43);
    for(const x of [-5.58,-3.69])this.shadow(x,.77,1.55,1.55);
    for(const x of [-2.68,2.68]){
      const pool=new T.PointLight(0xffb366,7,4.75);
      pool.position.set(x,2.24,4.88);
      scene.add(pool);
    }
    const reading=new T.PointLight(0xffbc73,5,3.9);
    reading.position.set(-4.55,1.64,1.12);
    scene.add(reading);
    const lettering=art(1024,512,c=>{
      c.fillStyle='#ffdd98';
      c.textAlign='center';
      c.font='italic 160px Georgia';
      c.fillText('Salon',512,275);
      c.font='500 36px "Barlow Semi Condensed"';
      c.fillText('A P E X    •    C A F É',512,375);
      c.fillRect(210,346,103,2);
      c.fillRect(711,346,103,2);
    });
    const cafe=new T.Mesh(new T.PlaneGeometry(2.87,1.435),lettering);
    cafe.rotation.y=Math.PI;
    cafe.position.set(0,2.68,6.25);
    scene.add(cafe);''')
s=s.replace('    for(let x=-8;x<=8;x+=2)box(steel', '    for(let x=-8;x<=8;x+=2)box(steel')
p.write_text(s,encoding='utf8')
p=Path('src/club/Club.ts')
s=p.read_text(encoding='utf8').replace('this.house.doorOpen=false;','').replace('this.panel(false);this.house.doorOpen=true;', 'this.panel(false);').replace('this.house.camera.position.set(.2,1.65,4.62);','this.house.camera.position.set(5.9,1.65,3.44);\n    this.house.resetDoor();').replace('this.yaw=.26;', 'this.yaw=.96;').replace('[.2,4.62]','[5.9,3.44]').replace('this.house.lower?0:.26','this.house.lower?0:.96')
s=s.replace('if(this.byDoor()){this.house.doorOpen=true;this.jump();return}', '''if(this.byDoor()){
      if(this.house.lower)this.jump();
      else this.house.openDoor();
      return;
    }''')
s=s.replace("garage?'E   /   Upstairs':'E   /   Open stair door'", "garage?'E   /   Upstairs':this.house.doorOpen?'Walk through   /   Garage':'E   /   Open stair door'")
s=s.replace('      const dst=new T.Vector3(t[0]', '''      if(Math.abs(t[0]-8)<1.65&&Math.abs(t[1]+4.22)<1.35&&(t[3]??0)>-1)this.house.openDoor();
      const dst=new T.Vector3(t[0]''')
s=s.replace('const aisle=p.z<-4.16', 'const aisle=p.x< -2.38&&p.z<3.1?[[-1.62,p.z],[-1.62,3.55]]:p.z<-4.16')
p.write_text(s,encoding='utf8')
