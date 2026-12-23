"""Run Blender -b -P tools/kart_shells.py from the game root after racing_kart.py."""
import bpy, bmesh
from pathlib import Path
root = Path.cwd() / 'public/career'
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(root/'class0.glb'))
obj = bpy.data.objects['Frame']
mesh = obj.data
bm = bmesh.new()
bm.from_mesh(mesh)
bmesh.ops.delete(bm, geom=[f for f in bm.faces if mesh.materials[f.material_index].name!='Body'], context='FACES')
bm.to_mesh(mesh)
bm.free()
bpy.ops.object.select_all(action='DESELECT')
obj.select_set(True)
obj.location=(0,0,0)
obj.data.materials.clear()
obj.data.materials.append(bpy.data.materials['Body'])
for f in mesh.polygons: f.material_index=0

while mesh.uv_layers: mesh.uv_layers.remove(mesh.uv_layers[0])
uv=mesh.uv_layers.new()
# Identify the connected mouldings before unwrapping. This keeps the print
# continuous where the steering fairing overlaps the front bumper.
adj=[set() for v in mesh.vertices]
for a,b in mesh.edge_keys:
    adj[a].add(b)
    adj[b].add(a)
shared={}
for a,v in enumerate(mesh.vertices):
    b=shared.setdefault(tuple(round(x,5) for x in v.co),a)
    adj[a].add(b)
    adj[b].add(a)
kind={}
for start in range(len(adj)):
    if start in kind: continue
    seen={start}
    todo=[start]
    while todo:
        for k in adj[todo.pop()]:
            if k not in seen:
                todo.append(k)
                seen.add(k)
    coords=[mesh.vertices[k].co for k in seen]
    part='rear' if max(v.y for v in coords)<-.8 else 'pod' if max(v.y for v in coords)<.25 else 'shield' if max(v.z for v in coords)>.4 else 'nose'
    print(part,len(seen),[tuple(round(fn(v[j] for v in coords),3) for j in range(3)) for fn in (min,max)])
    for k in seen: kind[k]=part
for j,loop in enumerate(mesh.loops):
    k=loop.vertex_index
    x,y,h=mesh.vertices[k].co
    if kind[k]=='rear':
        u=.5+x/1.10
        v=1+(h-.08)/.25
    elif kind[k]=='pod':
        u=.5+(y+.10)*(1 if x>0 else -1)/.71
        v=max(.025,min(.975,(h-.051+.53*(.54-abs(x)))/.318))
    elif kind[k]=='shield':
        u=.5-x/.35
        v=2+max(.025,min(.975,(.86-y+.44*(h-.21))/.73))
    else:
        u=.5-x/1.10
        v=1+max(.025,min(.975,(h-.02+.41*(.891-y-.17*abs(x)))/.295))
    uv.data[j].uv=(u,v/3)
orig=[v.co.copy() for v in mesh.vertices]
# Retain the fairing and side pods. Build the centre bumper and two floating
# shoulder blades as closed lofts with independent decal coordinates.
from math import sin,pi
faces=[]; patches=[]
for f in mesh.polygons:
    if kind[f.vertices[0]]!='nose':
        faces.append(tuple(f.vertices))
        patches.append([(uv.data[j].uv.x,uv.data[j].uv.y*.75) for j in f.loop_indices])
def smooth(a,b,x):
    t=max(0,min(1,(x-a)/(b-a)))
    return t*t*(3-2*t)
def wing(points,polys,coords,variant):
    # Profile in depth, height, and position on the artwork. Front lip at depth zero.
    section=[(.11,0,239),(.025,.055,224),(0,.13,209),(.009,.22,194),
             (.054,.29,181),(.066,.36,170),(.064,.69,115),(.099,.83,91),
             (.163,.93,75),(.28,1,55),(.67,.965,31),(.91,.83,20),
             (.99,.65,13),(1,.34,10),(.96,.21,9),(.73,.08,8),(.33,.01,7)]
    def loft(rings,profile):
        start=len(points); n=len(profile)
        for x,y,z,depth,height,u in rings:
            for d,h,v in profile:
                points.append((x,y-depth*d,z+height*h))
        for j in range(len(rings)-1):
            for a in range(n):
                b=(a+1)%n
                first=start+j*n
                polys.append((first+a,first+b,first+b+n,first+a+n))
                ua,ub=rings[j][-1],rings[j+1][-1]
                va,vb=profile[a][2],profile[b][2] if b else 4
                def artwork(v):
                    if profile is section: return max(v,64+.29*v)
                    return max(2, min(60, (v-36)*1.48))
                coords.append([(u,1-artwork(v)/1024) for u,v in [(ua,va),(ua,vb),(ub,vb),(ub,va)]])
        for j in [0,len(rings)-1]:
            ids=[start+n*j+k for k in range(n)]
            polys.append(tuple(ids if j==0 else ids[::-1]))
            coords.append([(.012,1-234/1024)]*n)
    sweep=[0,.009,-.008,.006,-.003][variant]
    def beam(x):
        a=abs(x); w=a/.538
        tip=smooth(.418,.538,a)
        shoulder=smooth(.118,.285,a)
        lip=.913-.113*w**1.6-.028*tip+sweep*shoulder
        base=.061+.026*w**3
        height=.173-.087*shoulder+.074*tip
        edge=smooth(.518,.538,a)
        return (x,lip-.019*edge,base+.018*edge,.212-.061*w-.025*edge,height-.043*edge,.5-x/1.1)
    loft([beam(j*.538/76) for j in range(-76,77)],section)
    # Upturned outer shoulders with a slot between the two elements.
    blade=[(.17,.03,38),(.048,.098,43),(0,.29,47),(.015,.47,50),(.085,.67,54),
           (.21,.87,58),(.53,1,62),(.81,.94,65),(.978,.78,69),(1,.58,73),(.91,.38,76),(.61,.135,79)]
    for side in [-1,1]:
        rings=[]
        for j in range(57):
            t=j/56
            a=.145+t*.377
            foot=smooth(0,.22,t);tip=smooth(.70,1,t)
            front=.874-.095*t-.026*tip+sweep*foot
            z=.167+.036*sin(t*pi)+.012*tip
            height=.033+.009*foot+.013*tip
            rings.append((side*a,front,z,.131+.039*foot-.025*tip,height,.5-side*a/1.10))
        loft(sorted(rings),blade)
for i,(flare,rise) in enumerate([(0,.014),(.026,-.012),(-.015,.023),(.016,.004),(-.009,-.017)]):
    points=[]
    for k,(x,y,h) in enumerate(orig):
        if kind[k]=='pod':
            x*=1+flare*(.6-y)
            h+=rise*max(0,(h-.12)/.18)*(.72-y)
        elif kind[k]=='shield':
            x*=1+3*flare*max(0,min(1,(h-.25)*6))
        points.append((x,y,h))
    polys=faces.copy(); coords=patches.copy()
    wing(points,polys,coords,i)
    out=bpy.data.meshes.new('AeroShell')
    out.from_pydata(points,[],polys)
    out.materials.append(bpy.data.materials['Body'])
    layer=out.uv_layers.new()
    for f,patch in zip(out.polygons,coords):
        f.use_smooth=len(f.vertices)<=4
        for j,st in zip(f.loop_indices,patch):layer.data[j].uv=st
    bm=bmesh.new();bm.from_mesh(out)
    bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS')
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bm.to_mesh(out);bm.free();out.update()
    obj.data=out
    bpy.ops.export_scene.gltf(filepath=str(root/f'karts/{i}.glb'),use_selection=True,export_format='GLB',export_yup=True)
