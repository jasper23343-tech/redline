import bpy as b,sys,math,bmesh
from mathutils import Vector
src=sys.argv[-1]
b.ops.wm.read_factory_settings(use_empty=True)
b.ops.import_scene.gltf(filepath=src)
for o in [o for o in b.context.scene.objects if o.type=='MESH']:
    bm=bmesh.new();bm.from_mesh(o.data);bm.transform(o.matrix_world)
    bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5)
    seen=set();comps=[]
    for v in bm.verts:
        if v in seen:continue
        stack=[v];seen.add(v);vs=[];fs=set()
        while stack:
            a=stack.pop();vs.append(a.co.copy());fs.update(a.link_faces)
            for e in a.link_edges:
                w=e.other_vert(a)
                if w not in seen:seen.add(w);stack.append(w)
        lo=[round(min(p[i] for p in vs),2) for i in range(3)];hi=[round(max(p[i] for p in vs),2) for i in range(3)]
        comps.append((sum(len(f.verts)-2 for f in fs),lo,hi))
    comps.sort(key=lambda c:-c[0])
    print('OBJ',o.name,[m.name for m in o.data.materials],'loc',[round(x,3) for x in o.matrix_world.translation],'comps',len(comps))
    for c in comps[:int(sys.argv[-2]) if sys.argv[-2].isdigit() else 12]:print('   ',c)
