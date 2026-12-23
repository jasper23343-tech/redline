import sys,os
sys.path.append(os.path.abspath('tools/cars'))
import build_cars as b
for cid in ['z4','hgt']:
 meshes,infos=b.load_raw('data/raw/cars/'+cid+'/scene.glb',True)
 for o in meshes:
  v=b.verts(o)
  print('DIM',cid,infos[o.name][:60],len(v),v.min(0).round(2),v.max(0).round(2))
