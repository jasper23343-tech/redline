import bpy as b,bmesh,sys,json
from pathlib import Path
from mathutils import Vector
root=Path(sys.argv[-1]).resolve();out=root/'work/career/models/kart'
res={}
for team in range(5):
    b.ops.wm.read_factory_settings(use_empty=True)
    b.ops.import_scene.gltf(filepath=str(root/f'public/career/karts/{team}.glb'))
    faces=[]
    for o in b.context.scene.objects:
        if o.type!='MESH':continue
        me=o.data;uv=me.uv_layers.active.data
        for p in me.polygons:
            px=[[round(uv[i].uv.x*2048,1),round((1-uv[i].uv.y)*1024,1)] for i in p.loop_indices]
            c=o.matrix_world@p.center
            faces.append([o.name,[c.x,c.z,-c.y],px])
    res[team]=faces
json.dump(res,open(out/'uv.json','w'))
