import json,struct
from pathlib import Path
file=Path('public/career/class4.glb')
d=bytearray(file.read_bytes())
sz=struct.unpack_from('<I',d,12)[0];g=json.loads(d[20:20+sz])
p=next(p for m in g['meshes'] for p in m['primitives'] if g['materials'][p['material']]['name']=='Fixed')
def start(key):
 a=g['accessors'][p['attributes'][key]]
 return sz+28+g['bufferViews'][a['bufferView']].get('byteOffset',0)+a.get('byteOffset',0),a
off,a=start('POSITION')
color,c=start('COLOR_0')
assert c['componentType']==5123
moved=0
for i in range(a['count']):
 x,y,z=struct.unpack_from('<fff',d,off+12*i)
 r,gr,bl=struct.unpack_from('<HHH',d,color+8*i)
 if abs(x)<.19 and .67<y<1.05 and -.15<z<.29 and (gr>10000 or bl>2200):
  struct.pack_into('<fff',d,off+12*i,x,y+.07,z-.33)
  moved+=1
print('Helmet vertices',moved)
assert 342<=moved<=453
file.write_bytes(d)
script=Path('tools/career_cars.py')
script.write_text(script.read_text().replace('location=(0,-.09+dy,z)','location=(0,-.09+dy+(.33 if k==4 else 0),z+(.07 if k==4 else 0))'))

