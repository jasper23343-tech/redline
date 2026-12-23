"""import once, weld, turn the nose to +Y, save raw.blend and list the parts"""
import bpy as b,bmesh,math,json
from pathlib import Path
from mathutils import Matrix,Vector
root=Path.cwd();W=root/'work/career/models/f1/work'
b.ops.wm.read_factory_settings(use_empty=True)
b.ops.import_scene.gltf(filepath=str(root/'work/career/downloads/models/f1-2026-user/scene.gltf'))
b.context.view_layer.update()
turn=Matrix.Rotation(math.pi,4,'Z')
info=[]
ms=[o for o in b.context.scene.objects if o.type=='MESH']
for o in ms:
    M=turn@o.matrix_world
    me=o.data.copy();me.transform(M)
    if M.determinant()<0:me.flip_normals()
    o.data=me
for o in ms:o.parent=None;o.matrix_world=Matrix.Identity(4)
for o in list(b.context.scene.objects):
    if o.type!='MESH':b.data.objects.remove(o)
for o in ms:
    # the CAD body name sits on the parent node, keep it
    bm=bmesh.new();bm.from_mesh(o.data)
    bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=5e-5)
    bm.to_mesh(o.data);bm.free()
    c=o.data.vertices
    lo=[round(min(v.co[i] for v in c),3) for i in range(3)];hi=[round(max(v.co[i] for v in c),3) for i in range(3)]
    info.append([o.name,sum(len(p.vertices)-2 for p in o.data.polygons),[m.name for m in o.data.materials],lo,hi])
info.sort(key=lambda q:-q[1])
json.dump(info,open(W/'parts.json','w'))
b.ops.wm.save_as_mainfile(filepath=str(W/'raw.blend'),compress=False)
for q in info:print(q)
