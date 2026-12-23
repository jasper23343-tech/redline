import bpy as b,bmesh,sys
b.ops.wm.read_factory_settings(use_empty=True)
b.ops.import_scene.gltf(filepath=sys.argv[-1])
for o in list(b.context.scene.objects):
    if o.type!='MESH' or not o.name.startswith('Body'):continue
    bm=bmesh.new();bm.from_mesh(o.data);bm.transform(o.matrix_world);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=2e-5)
    seen=set();res=[]
    for v in bm.verts:
        if v in seen:continue
        st=[v];seen.add(v);c=[]
        while st:
            x=st.pop();c.append(x)
            for e in x.link_edges:
                y=e.other_vert(x)
                if y not in seen:seen.add(y);st.append(y)
        fs={f for x in c for f in x.link_faces};t=sum(len(f.verts)-2 for f in fs)
        P=[(x.co.x,x.co.z,-x.co.y) for x in c]
        res.append((t,[(round(min(p[i] for p in P),3),round(max(p[i] for p in P),3)) for i in range(3)]))
    res.sort(key=lambda r:-r[0]);print('##',o.name,len(res))
    for t,q in res[:46]:
        if q[0][1]>=-.01:print('  ',t,*q)
