import json,struct,numpy as np
from PIL import Image,ImageDraw
image=Image.new('RGB',(850,760),'#989ea5')
draw=ImageDraw.Draw(image)
for k in range(1,5):
 d=open(f'public/career/class{k}.glb','rb').read();sz=struct.unpack_from('<I',d,12)[0];g=json.loads(d[20:20+sz]);d=d[sz+28:]
 def vals(i):
  a=g['accessors'][i];bv=g['bufferViews'][a['bufferView']]
  return np.frombuffer(d,dtype={5126:'f',5123:'H',5121:'B',5125:'I'}[a['componentType']],count=a['count']*{'VEC3':3,'VEC4':4,'SCALAR':1}[a['type']],offset=bv.get('byteOffset',0)+a.get('byteOffset',0)).reshape(a['count'],-1)
 tris=[]
 for n in g['nodes']:
  if 'mesh' not in n:continue
  for p in g['meshes'][n['mesh']]['primitives']:
   m=g['materials'][p['material']]['name']
   pos=vals(p['attributes']['POSITION'])+np.array(n.get('translation',[0,0,0]))
   color=vals(p['attributes']['COLOR_0']) if 'COLOR_0' in p['attributes'] else None
   print(k,m,len(pos),pos.min(0).round(2),pos.max(0).round(2),color is not None)
   for t in vals(p['indices']).reshape(-1,3):
    c=(225,50,22) if m=='Team' else (30,30,30) if color is None else tuple(np.rint((color[t[0],:3].astype(float)/65535)**.45*255).astype(int))
    tris.append((pos[t,0].mean(),[(425+130*z,k*190-13-130*y) for x,y,z in pos[t]],c))
 for _,tri,c in sorted(tris):draw.polygon(tri,fill=c)
image.save('work/career/shapes.png')
