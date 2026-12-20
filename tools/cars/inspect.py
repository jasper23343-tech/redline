# Dump structure of a raw car as JSON: blender -b -P inspect.py -- <path-to-gltf/glb> <out.json>
import bpy, sys, json, mathutils
src, out = sys.argv[sys.argv.index('--')+1:][:2]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
bpy.context.view_layer.update()
def iter_anc(o):
    out=[]
    while o.parent:
        o=o.parent; out.append(o.name)
    return out
rows=[]
for o in bpy.context.scene.objects:
    if o.type!='MESH': continue
    me=o.data; mw=o.matrix_world
    vs=[mw@v.co for v in me.vertices]
    if not vs: continue
    mn=[min(v[i] for v in vs) for i in range(3)]; mx=[max(v[i] for v in vs) for i in range(3)]
    rows.append(dict(name=o.name,parent=o.parent.name if o.parent else None,anc=[a for a in iter_anc(o)],tris=sum(len(p.vertices)-2 for p in me.polygons),
      mn=[round(x,3) for x in mn],mx=[round(x,3) for x in mx],mats=[m.name if m else None for m in me.materials]))
mats={}
for m in bpy.data.materials:
    mats[m.name]=[n.image.name for n in m.node_tree.nodes if n.type=='TEX_IMAGE' and n.image] if m.node_tree else []
json.dump(dict(objs=rows,mats=mats),open(out,'w'))
print('DONE',len(rows))
