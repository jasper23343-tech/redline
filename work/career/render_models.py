import bpy as b,sys,math,shutil
from mathutils import Vector
from pathlib import Path
k,i=sys.argv[-2:]
kart=k=='kart'
out=Path.cwd()/'work/model-previews'
b.ops.wm.read_factory_settings(use_empty=True)
b.ops.import_scene.gltf(filepath=str(Path.cwd()/('public/career/class0.glb' if kart else 'public/career/class4.glb')))
s=b.context.scene
s.render.engine='CYCLES'
s.cycles.samples=4 if i not in ('final','fine') else 12
s.cycles.max_bounces=3
s.cycles.use_denoising=True
s.render.resolution_percentage=100
s.render.resolution_x=720 if i not in ('final','fine') else 1080
s.render.resolution_y=s.render.resolution_x*9//16
s.world=b.data.worlds.new('Sky')
s.world.use_nodes=True
bg=s.world.node_tree.nodes.get('Background')
bg.inputs[0].default_value=(.68,.78,.94,1)
bg.inputs[1].default_value=.85
b.ops.object.light_add(type='SUN',rotation=(.55,-.54,-.4))
b.context.object.data.energy=3
b.context.object.data.angle=.23
b.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.001))
floor=b.data.materials.new('Neutral')
floor.diffuse_color=(.28,.29,.31,1)
b.context.object.data.materials.append(floor)
m=b.data.materials['Body' if kart else 'Team']
m.use_nodes=True
bs=m.node_tree.nodes.get('Principled BSDF')
for link in list(bs.inputs[0].links):m.node_tree.links.remove(link)
bs.inputs[0].default_value=(.004,.42,.39,1)
b.ops.object.camera_add()
cam=s.camera=b.context.object
views={'rear':((0,-3.2,1.3),.42,40),'front34':((1.94,2.54,1.31),.43,39),'side':((3.37,0,.89),.52,48),'top':((0,0,4),0,39)} if kart else {'rear':((0,-5.1,1.3),.38,37),'front34':((4.56,5.9,2.45),.32,43),'side':((8,0,1.68),.48,46),'top':((0,0,9),0,30),'aero-open':((3.9,-5.7,1.96),.37,46)}
for name,(loc,h,lens) in views.items():
 if name=='aero-open':
  for a in ('front','rear'):b.data.objects['flap_'+a].rotation_euler.x=math.radians(35)
 cam.location=loc
 cam.rotation_euler=(Vector((0,0,h))-cam.location).to_track_quat('-Z','Y').to_euler()
 cam.data.lens=lens
 path=out/(k+'-'+name+'.png')
 s.render.filepath=str(path)
 b.ops.render.render(write_still=True)
 shutil.copyfile(path,out/(k+i+'-'+name+'.png'))
