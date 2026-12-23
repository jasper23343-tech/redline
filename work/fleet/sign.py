from pathlib import Path
p=Path('src/club/House.ts')
s=p.read_text(encoding='utf8').replace('cafe.position.set(0,2.68,6.25)','cafe.position.set(0,3.29,6.25)')
s=s.replace('    box(oak,9.5,-.075', '''    const landing=art(1024,512,c=>{
      c.fillStyle='#123630';
      c.fillRect(0,0,1024,512);
      c.strokeStyle='#c3a16c';
      c.lineWidth=5;
      c.strokeRect(17,17,990,478);
      c.fillStyle='#ffe4ae';
      c.font='italic 700 124px "Barlow Semi Condensed"';
      c.fillText('Garage',85,241);
      c.font='600 45px "Barlow Semi Condensed"';
      c.fillText('P I T   L A N E    /    0 1',91,353);
      c.lineWidth=22;
      c.beginPath();
      c.moveTo(685,153);c.lineTo(881,349);c.lineTo(881,174);
      c.moveTo(881,349);c.lineTo(706,349);c.stroke();
    });
    const guide=new T.Mesh(new T.PlaneGeometry(2.32,1.16),landing);
    guide.rotation.y=-Math.PI/2;
    guide.position.set(10.89,1.68,-4.22);
    scene.add(guide);
    box(warm,10.82,2.39,-4.22,.04,.025,1.64);
    box(oak,9.5,-.075''')
p.write_text(s,encoding='utf8')
