"""blender -b --disable-autoexec -P render.py -- <glb> <outprefix> [yaw degrees to put the nose on +Y]"""
import bpy as b,sys,math,json,bmesh
from mathutils import Vector,Matrix
src,out,*rest=sys.argv[sys.argv.index('--')+1:]
import os;out=os.path.abspath(out);src=os.path.abspath(src)
yaw=float(rest[0]) if rest else 0
b.ops.wm.read_factory_settings(use_empty=True)
b.ops.import_scene.gltf(filepath=src)
s=b.context.scene
dg=b.context.evaluated_depsgraph_get()
meshes=[o for o in s.objects if o.type=='MESH']
drop=rest[1].split(',') if len(rest)>1 else []
for o in [o for o in meshes if o.name in drop]:
    meshes.remove(o);o.hide_render=True
R=Matrix.Rotation(math.radians(yaw),4,'Z')
roots=[o for o in s.objects if not o.parent]
for o in roots:o.matrix_world=R@o.matrix_world
b.context.view_layer.update()
def bounds(objs):
    pts=[o.matrix_world@v.co for o in objs for v in o.data.vertices]
    lo=Vector([min(p[i] for p in pts) for i in range(3)]);hi=Vector([max(p[i] for p in pts) for i in range(3)])
    return lo,hi
lo,hi=bounds(meshes);size=hi-lo;mid=(lo+hi)/2
info=dict(size=[round(x,3) for x in size],tris=0,objects=len(meshes),parts=[],materials=sorted({m.name for o in meshes for m in o.data.materials if m}),images=[(i.name,list(i.size)) for i in b.data.images])
for o in meshes:
    t=sum(len(p.vertices)-2 for p in o.data.polygons);info['tris']+=t
    l,h=bounds([o]) if o.data.vertices else (Vector(),Vector())
    info['parts'].append(dict(n=o.name,t=t,uv=len(o.data.uv_layers),size=[round(x,3) for x in h-l],mid=[round(x,3) for x in (l+h)/2]))
info['parts'].sort(key=lambda p:-p['t'])
json.dump(info,open(out+'.json','w'),indent=1)
if 'Team' in b.data.materials:
    m=b.data.materials['Team'];m.use_nodes=True
    bs=m.node_tree.nodes.get('Principled BSDF')
    for l in list(bs.inputs[0].links):m.node_tree.links.remove(l)
    bs.inputs[0].default_value=(.004,.42,.39,1)
s.render.engine='CYCLES';s.cycles.samples=8;s.cycles.max_bounces=3;s.cycles.use_denoising=True
s.render.resolution_x=720;s.render.resolution_y=405
s.world=b.data.worlds.new('Sky');s.world.use_nodes=True
bg=s.world.node_tree.nodes.get('Background');bg.inputs[0].default_value=(.68,.76,.9,1);bg.inputs[1].default_value=.8
b.ops.object.light_add(type='SUN',rotation=(.55,-.54,-.4));b.context.object.data.energy=2.6;b.context.object.data.angle=.23
b.ops.mesh.primitive_plane_add(size=200,location=(mid.x,mid.y,lo.z-.001))
fl=b.data.materials.new('floor_');fl.diffuse_color=(.3,.31,.33,1);fl.use_nodes=True
fl.node_tree.nodes.get('Principled BSDF').inputs[0].default_value=(.22,.23,.25,1)
b.context.object.data.materials.append(fl)
b.ops.object.camera_add();cam=s.camera=b.context.object;cam.data.type='ORTHO'
L=max(size.x,size.y)
for name,d,scale in [('front34',(.72,.68,.36),1.02),('side',(1,0,.02),1.08),('rear34',(-.66,-.72,.4),1.02),('top',(0,0,1),1.08)]:
    v=Vector(d).normalized()
    cam.location=mid+v*L*4
    cam.rotation_euler=(-v).to_track_quat('-Z','Y').to_euler()
    if name=='top':cam.rotation_euler=(0,0,math.pi/2)
    cam.data.ortho_scale=L*scale;cam.data.clip_end=L*20
    s.render.filepath=out+'-'+name+'.png'
    b.ops.render.render(write_still=True)
