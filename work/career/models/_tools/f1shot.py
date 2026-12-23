"""workbench views of a blend or glb: -- <file> <outprefix> [flat]   views q1 q2 side top front cockpit"""
import bpy as b,sys,math
from mathutils import Vector
from pathlib import Path
a=sys.argv[sys.argv.index('--')+1:]
src=str(Path(a[0]).resolve());out=str(Path(a[1]).resolve())
if src.endswith('.blend'):b.ops.wm.open_mainfile(filepath=src)
else:
    b.ops.wm.read_factory_settings(use_empty=True);b.ops.import_scene.gltf(filepath=src)
sc=b.context.scene
ms=[o for o in sc.objects if o.type=='MESH']
pts=[o.matrix_world@Vector(c) for o in ms for c in o.bound_box]
lo=Vector([min(p[i] for p in pts) for i in range(3)]);hi=Vector([max(p[i] for p in pts) for i in range(3)])
mid=(lo+hi)/2;L=hi.y-lo.y
sc.render.engine='BLENDER_WORKBENCH';sc.render.resolution_x=1400;sc.render.resolution_y=800
s=sc.display.shading;s.light='STUDIO';s.show_cavity=False;s.show_backface_culling=False
if not sc.world:sc.world=b.data.worlds.new('w')
s.background_type='VIEWPORT';s.background_color=(.18,.2,.24)
s.color_type='SINGLE' if 'flat' in a else 'RANDOM' if src.endswith('.blend') else 'VERTEX';s.single_color=(.7,.7,.72)
cam=b.data.objects.new('cam',b.data.cameras.new('c'));sc.collection.objects.link(cam);sc.camera=cam
cam.data.type='ORTHO'
views={'q1':((1,1,.55),L*.98,mid),'q2':((-1,-1,.55),L*.98,mid),'side':((1,0,0),L*1.04,mid),'top':((0,0,1),L*1.04,mid),
 'front':((0,1,.12),(hi.x-lo.x)*1.1,mid),'rear':((0,-1,.12),(hi.x-lo.x)*1.1,mid),
 'cockpit':((.6,.55,.62),L*.34,Vector((0,mid.y+L*.02,lo.z+(hi.z-lo.z)*.62))),
 'wing':((.45,.8,.42),(hi.x-lo.x)*.75,Vector((.25*hi.x,hi.y-L*.08,lo.z+(hi.z-lo.z)*.2)))}
for k,(d,scale,at) in views.items():
    d=Vector(d).normalized();cam.location=at+d*12
    cam.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler();cam.data.ortho_scale=scale
    sc.render.filepath=f'{out}-{k}.png';b.ops.render.render(write_still=True)
