import sys,os
sys.path.append(os.path.abspath('tools/cars'))
import build_cars as b
for cid in ['mustang','bentley','z4']:
 objs,keys=b.load_raw('data/raw/cars/'+cid+'/scene.glb')
 for o in objs:
  k=keys[o.name]
  if cid=='mustang' and not any(x in k for x in ('tire','tyre','tread','twall')):continue
  v=b.verts(o)
  if cid=='bentley' and len(v)<1800 and not any(x in k for x in ['wheel','tire','livery','glasswindow']):continue
  print('DIM',cid,len(v),v.min(0).round(2),v.max(0).round(2),k[:90])
