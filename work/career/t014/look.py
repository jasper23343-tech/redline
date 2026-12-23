import bpy,sys,math,os
from mathutils import Vector
a=sys.argv[sys.argv.index('--')+1:]; src,out=a[0],a[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.abspath(src))
ms=[o for o in bpy.data.objects if o.type=='MESH']
bpy.context.view_layer.update()
P=[o.matrix_world@Vector(c) for o in ms for c in o.bound_box]
lo=Vector([min(p[i] for p in P) for i in range(3)]); hi=Vector([max(p[i] for p in P) for i in range(3)])
s=hi-lo; c=(lo+hi)/2; print('SIZE',[round(x,3) for x in s],'polys',sum(len(o.data.polygons) for o in ms),'neg',sum(o.matrix_world.determinant()<0 for o in ms))
if '--parts' in a:
  for o in ms:
    b=[o.matrix_world@Vector(q) for q in o.bound_box]; print('PART',o.name,len(o.data.polygons),[m.name for m in o.data.materials],[round(min(p[i] for p in b),2) for i in range(3)],[round(max(p[i] for p in b),2) for i in range(3)])
r=max(s); sc=bpy.context.scene; sc.render.engine='BLENDER_WORKBENCH'; sc.display.shading.light='STUDIO'; sc.display.shading.color_type='MATERIAL'; sc.display.shading.show_cavity=True; sc.display.shading.cavity_type='BOTH'
sc.render.resolution_x,sc.render.resolution_y=900,520; w=bpy.data.worlds.new('w'); sc.world=w; w.color=(.6,.6,.62)
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co; cam.type='ORTHO'; cam.ortho_scale=r*1.12; cam.clip_end=r*20
for n,d in {'q1':(1,1,.55),'q2':(-1,-1,.55),'side':(1,0,0.02) if s.y>s.x else (0,-1,.02),'top':(.0,.001,1)}.items():
  v=Vector(d).normalized(); co.location=c+v*r*4; co.rotation_euler=(-v).to_track_quat('-Z','Y').to_euler(); sc.render.filepath=os.path.abspath(f'{out}_{n}.png'); bpy.ops.render.render(write_still=True)
