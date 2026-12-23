"""drop doubled skins and everything no eye outside can reach; save culled.blend"""
import bpy as b,bmesh,math,time
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from pathlib import Path
W=Path.cwd()/'work/career/models/f1/work'
b.ops.wm.open_mainfile(filepath=str(W/'pre.blend'))
T=time.time()
WHEEL=('Body433','Body391','Body579','Body580','Body537','Body538')
base=lambda o:o.name.split('_')[0]
ms=sorted([o for o in b.context.scene.objects if o.type=='MESH'],key=lambda o:(-len(o.data.polygons),o.name))
def tree(objs,ground=True):
    v=[];f=[]
    for o in objs:
        n=len(v);v+=[q.co.copy() for q in o.data.vertices]
        f+=[[n+i for i in p.vertices] for p in o.data.polygons]
    if ground:
        n=len(v);v+=[Vector((x,y,-.384)) for x,y in ((-20,-20),(20,-20),(20,20),(-20,20))];f.append([n,n+1,n+2,n+3])
    return BVHTree.FromPolygons(v,f)
dirs=[]
for i in range(72):
    z=1-2*(i+.5)/72;r=math.sqrt(1-z*z);a=i*2.39996
    if z>-.2:dirs.append(Vector((r*math.cos(a),r*math.sin(a),z)))
def cull(objs,occ):
    total=kept=0
    for o in objs:
        me=o.data;vis=[False]*len(me.polygons)
        for p in me.polygons:
            c=p.center;pts=[c]+[c.lerp(me.vertices[i].co,.8) for i in p.vertices]
            order=sorted(dirs,key=lambda d:-abs(d.dot(p.normal)))
            for d in order:
                if occ.ray_cast(c+d*.002,d)[0] is None:vis[p.index]=True;break
            if not vis[p.index]:
                for q in pts[1:]:
                    for d in order[:24:2]:
                        if occ.ray_cast(q+d*.002,d)[0] is None:vis[p.index]=True;break
                    if vis[p.index]:break
        bm=bmesh.new();bm.from_mesh(me);bm.faces.ensure_lookup_table()
        # one ring of neighbours, so no pinholes open along the edge of what is seen
        keep=list(vis)
        for f in bm.faces:
            if not vis[f.index] and sum(vis[g.index] for e in f.edges for g in e.link_faces if g is not f)>=2:keep[f.index]=True
        total+=len(keep);kept+=sum(keep)
        bmesh.ops.delete(bm,geom=[f for f in bm.faces if not keep[f.index]],context='FACES')
        bm.to_mesh(me);bm.free()
    print('CULL kept',kept,'of',total,round(time.time()-T))
wheels=[o for o in ms if base(o) in WHEEL];rest=[o for o in ms if o not in wheels]
occ=tree(rest+wheels)
cull(rest,occ)
for side in (-1,1):
    for y in (-1.46,-4.48):
        pass
cull(wheels,tree(wheels,False))
for o in list(ms):
    if not o.data.polygons:print('GONE',o.name);b.data.objects.remove(o)
print('TRIS',sum(len(p.vertices)-2 for o in b.context.scene.objects if o.type=='MESH' for p in o.data.polygons))
b.ops.wm.save_as_mainfile(filepath=str(W/'culled.blend'),compress=False)
