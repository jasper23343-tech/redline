from pathlib import Path
p=Path('src/world/PitLane.ts')
s=p.read_text().replace('  readonly root = new T.Group();','''  readonly root = new T.Group();
  private workLight=new T.PointLight(0xe2eeff,52,7);
  private fillLight=new T.PointLight(0xffedd9,29,7);''').replace('    b.paint.color.set(e.color);', '''    if(e.you){
      // Share the two work lights across sessions, regardless of starting grid size.
      b.g.add(this.workLight,this.fillLight);
      this.workLight.position.set(.35*p.side,2.78,1.68);
      this.fillLight.position.set(-1.55*p.side,2.75,-1.9);
    }
    b.paint.color.set(e.color);
    const dark=Math.max(b.paint.color.r,b.paint.color.g,b.paint.color.b)<.09;
    const accent=dark?'#c6ef39':e.color;
    b.paint.emissive.copy(b.paint.color).multiplyScalar(.19);''').replace("'#'+e.number,e.color","'#'+e.number,accent").replace("ctx.fillStyle=e.color;","ctx.fillStyle=accent;").replace("ctx.fillText((e.team?.name??'PRIVATEER').toUpperCase()", "ctx.fillText((e.team?.name??e.car.name).toUpperCase()")
s=s.replace('const helmet=new T.Mesh(lid,rubber),glass=', '''const helmet=new T.Mesh(lid,b.paint),glass=''').replace('helmet.add(glass);man.add(helmet);','''const stripe=new T.Mesh(new T.TorusGeometry(.178,.014,6,24),new T.MeshBasicMaterial({color:0xe4e7ea}));
      stripe.rotation.x=Math.PI/2;
      stripe.position.y=.054;
      helmet.add(glass,stripe);man.add(helmet);''')
s=s.replace('addScaledVector(right,-4.9*p.side)','addScaledVector(right,-5.65*p.side)').replace('multiplyScalar(3.95)','multiplyScalar(3.55)').replace('camera.position.y+=2.52;', 'camera.position.y+=2.66;').replace('target.y+=.89;camera.lookAt(target);','target.y+=1.29;camera.lookAt(target);')
p.write_text(s)
p=Path('src/club/House.ts')
s=p.read_text().replace('0xdff2ff,21,6.15','0xdff2ff,38,7.25').replace('l.position.set(x,3.67,.32)','l.position.set(x,3.58,1.01)')
p.write_text(s)
p=Path('src/world/track/furniture.ts')
p.write_text(p.read_text().replace('const radius=T.clubOpening(s,side)?.21:.38;', 'const radius = T.clubOpening(s, side) ? .21 : .38;'))
p=Path('src/club/Club.ts')
s=p.read_text().replace('    if(!slot || !this.busy && document.activeElement!==swap){\n      if(!slot)swap.blur();\n      else if(swap.value!==slot.id)swap.value=slot.id;\n    }','''    if(!slot)swap.blur();
    else if(!this.busy && document.activeElement!==swap && swap.value!==slot.id)swap.value=slot.id;''')
p.write_text(s)
