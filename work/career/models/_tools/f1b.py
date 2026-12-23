"""first coarse decimation (2.17M down to about 250k), then pre.blend and a point cloud per part"""
import bpy as b,json
import numpy as np
from pathlib import Path
W=Path.cwd()/'work/career/models/f1/work'
b.ops.wm.open_mainfile(filepath=str(W/'raw.blend'))
ms=sorted([o for o in b.context.scene.objects if o.type=='MESH'],key=lambda o:o.name)
# the source stacks two or three skins on the same surface: keep the first, then decimate each family as one mesh
import bmesh
from mathutils.bvhtree import BVHTree
import math
from mathutils import Vector
dirs=[]
for i in range(64):
    z=1-2*(i+.5)/64;r=math.sqrt(1-z*z);a=i*2.39996
    if z>-.2:dirs.append(Vector((r*math.cos(a),r*math.sin(a),z)))
def seen(objs,others):
    """drop the inner skins while the geometry is still dense, so decimation cannot push them through"""
    v=[];f=[]
    for o in others:
        n=len(v);v+=[q.co.copy() for q in o.data.vertices];f+=[[n+i for i in p.vertices] for p in o.data.polygons]
    n=len(v);v+=[Vector((x,y,-.384)) for x,y in ((-20,-20),(20,-20),(20,20),(-20,20))];f.append([n,n+1,n+2,n+3])
    occ=BVHTree.FromPolygons(v,f);del v,f
    for o in objs:
        me=o.data;vis=[]
        for p in me.polygons:
            c=p.center;nr=p.normal
            order=sorted(dirs,key=lambda d:-abs(d.dot(nr)))
            s=False
            for d in order:
                if occ.ray_cast(c+d*.0015,d)[0] is None:s=True;break
            vis.append(s)
        bm=bmesh.new();bm.from_mesh(me);bm.faces.ensure_lookup_table()
        keep=list(vis)
        for q in bm.faces:
            if not vis[q.index] and sum(vis[g.index] for e in q.edges for g in e.link_faces if g is not q)>=2:keep[q.index]=True
        print('SEEN',o.name,sum(keep),'of',len(keep))
        bmesh.ops.delete(bm,geom=[q for q in bm.faces if not keep[q.index]],context='FACES');bm.to_mesh(me);bm.free()
for key in ('FRONT NOSE','Body572','Body557','Body491','Body447'):
    group=sorted([o for o in ms if o.name.split('_')[0]==key],key=lambda o:(-len(o.data.polygons),o.name))
    v=[];f=[]
    for i,o in enumerate(group):
        bm=bmesh.new();bm.from_mesh(o.data)
        if i:
            t=BVHTree.FromPolygons(v,f);near=[];total=[]
            dead=[]
            for q in bm.faces:
                c=q.calc_center_median();h=t.find_nearest(c,.02)
                if h[0] is not None:
                    total.append(h[3])
                    if h[3]<.004 and all(t.find_nearest(w.co,.006)[0] is not None for w in q.verts):dead.append(q)
            total.sort()
            print('DOUBLE',o.name,len(dead),'of',len(bm.faces),'near',len(total),'quartiles',[round(total[len(total)*j//4],4) for j in (1,2,3)] if total else None)
            bmesh.ops.delete(bm,geom=dead,context='FACES')
        bm.verts.index_update();n=len(v)
        v+=[w.co.copy() for w in bm.verts];f+=[[n+w.index for w in q.verts] for q in bm.faces]
        bm.to_mesh(o.data);bm.free()
    if key in ('FRONT NOSE','Body572'):seen(group,[o for o in ms if o.name.split('_')[0] in ('FRONT NOSE','Body572','Body433','Body391')])
    if len(group)>1:
        bm=bmesh.new()
        for o in group:bm.from_mesh(o.data)
        bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=3e-4);bm.to_mesh(group[0].data);bm.free()
        for o in group[1:]:ms.remove(o);b.data.objects.remove(o)
def tris(o):return sum(len(p.vertices)-2 for p in o.data.polygons)
for o in ms:
    t=tris(o)
    if t>800:
        ratio=max(800/t,.1 if t<40000 else 5000/t if t<70000 else 9000/t)
        if o.name.split('_')[0] in ('FRONT NOSE','Body572'):ratio=min(1,16000/t)
        m=o.modifiers.new('d','DECIMATE');m.ratio=ratio
        dg=b.context.evaluated_depsgraph_get()
        old=o.data;o.data=b.data.meshes.new_from_object(o.evaluated_get(dg));o.modifiers.clear();b.data.meshes.remove(old)
pts={}
for o in ms:
    a=np.empty(len(o.data.vertices)*3,np.float32);o.data.vertices.foreach_get('co',a);pts[o.name]=a.reshape(-1,3)
np.savez_compressed(W/'points.npz',**pts)
print('TRIS',sum(map(tris,ms)))
b.ops.wm.save_as_mainfile(filepath=str(W/'pre.blend'),compress=False)
