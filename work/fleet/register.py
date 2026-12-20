from pathlib import Path
import json
cars=[
('audi','Audi R8 LMS','huracan',1285,'eaeef3','121824','ed273b','08','Mid-engine V10','Quick rotation and a high-revving V10.'),
('gtr','Nissan GT-R Nismo GT3','bmw',1315,'b0b7c0','20212a','e32133','23','Front twin-turbo V6','A wide stance and strong turbo pull.'),
('mustang','Ford Mustang GT3','amg',1320,'154ed1','091736','43e7ff','64','Front V8','Long gearing and muscle out of slow corners.'),
('gr','Toyota GR GT3','amg',1290,'f2efea','da1b27','151619','39','Front V8','Low bonnet and a balanced front axle.'),
('mp650','McLaren 650S GT3','mclaren',1255,'17192a','f15f12','ffdc45','59','Mid twin-turbo V8','Light on its feet through fast changes of direction.'),
('sls','Mercedes SLS AMG GT3','amg',1330,'9ba3b0','28313f','e9ff25','35','Front V8','Long nose and naturally aspirated torque.'),
('bentley','Bentley Continental GT3','bmw',1335,'03493c','e3e4ca','a2ed39','07','Front twin-turbo V8','Longest wheelbase in the field.'),
('gt911','Porsche 911 GT3','porsche',1275,'532dad','121126','f18dce','91','Rear flat-six','Compact wheelbase with strong rear traction.')]
ids=[x[0] for x in cars]
creds=json.load(open('work/fleet/credits.json'))
fleet=[]
for i,(id,name,base,mass,color,primary,accent,num,layout,tag) in enumerate(cars):
 m=json.load(open('work/cars/'+id+'.meta.json'))
 fleet.append(dict(id=id,name=name,layout=layout+' · RWD',tagline=tag,base=base,mass=mass,paint=int(color,16),primary=int(primary,16),accent=int(accent,16),number=num,wheels=[m['wheels'][k]['pos'] for k in ('fl','fr','rl','rr')],nose=m['noseZ'],tail=m['tailZ'],width=m['width'],eye=m['eye'],bonnetEye=m['bonnetEye'],credit=creds[id]))
Path('src/car/fleet.ts').write_text("""// Measurements from the converted meshes in metres. Driving balance and cockpit rigs use
// the nearest existing chassis, with each entrant's mass, wheel layout and final drive.
export const fleet = [
"""+',\n'.join('  '+json.dumps(x,ensure_ascii=False) for x in fleet)+'\n] as const;\n',encoding='utf8')
p=Path('src/car/cars.ts')
s=p.read_text('utf8')
s="import { fleet } from './fleet';\n"+s.replace("export type CarId = ", "export type CarId = typeof fleet[number]['id'] | ")
idx=s.index('export const carById')
s=s[:idx]+"""for (const f of fleet) {
  const donor = CARS.find(c => c.id === f.base)!;
  const wheels = f.wheels.map(p => [...p]) as CarSpec['wheelPos'];
  const radius = wheels[2][1];
  const model: ModelConfig = {
    ...donor.model, url: 'models/' + f.id + '.glb', paint: f.paint, livery: f.id,
    tyreRadius: radius, aoSize: [f.width + .45, f.tail - f.nose + .6],
    eye: [...f.eye], bonnetEye: [0, f.bonnetEye[1]+.1, f.bonnetEye[2]],
    headZ: f.nose + 1, liveryFit: [2.258/f.width, 4.523/(f.tail-f.nose), (f.nose+f.tail)/2],
    hull: donor.model.hull.map(([x,y,z]) => [x*f.width/(donor.model.aoSize[0]-.45), y, z*(f.tail-f.nose)/(donor.model.aoSize[1]-.6)]),
  };
  const spec = { ...donor.spec, mass:f.mass, wheelPos:wheels, wheelRadius:radius,
    gearbox:{...donor.spec.gearbox, final:donor.spec.gearbox.final * donor.spec.wheelRadius / radius} };
  CARS.push({id:f.id, name:f.name, layout:f.layout, tagline:f.tagline, model, spec});
}

"""+s[idx:]
p.write_text(s,'utf8')
p=Path('src/car/livery.ts')
p.write_text("import { fleet } from './fleet';\n"+p.read_text('utf8')+"""
for (const f of fleet) {
  LIVERIES[f.id] = team(f.name, {base:f.paint,primary:f.primary,band:f.accent,accent:f.accent,pin:0xf7f7f4,lower:0x101216},
    f.number, {brand:f.name.split(' ')[0].toUpperCase(), door:'APEX CIRCUIT', quarter:'RACEWORKS'});
}
""",'utf8')
p=Path('src/game/Race.ts')
p.write_text(p.read_text('utf8').replace("const rivals = CARS.filter((c) => c.id !== player.car.id).slice(0, o.rivals ?? 5);","""const pool = CARS.filter(c => c.id !== player.car.id);
    for (let i=pool.length-1; i>0; i--) {
      const j = Math.floor(Math.random()*(i+1));
      [pool[i],pool[j]] = [pool[j],pool[i]];
    }
    const rivals = pool.slice(0, Math.min(DRIVERS.length, o.rivals ?? 5));"""),'utf8')
p=Path('src/ui/front.ts')
p.write_text(p.read_text('utf8').replace('CARS.length - 1, o[k]', '7, o[k]').replace("'AI drivers', CARS.length - 1","'AI drivers', 7"),'utf8')
