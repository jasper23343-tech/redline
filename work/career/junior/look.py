"""blender -b -P look.py -- <glb> <outprefix> <views,comma> [w h]  close perspective views"""
import bpy as b,sys,math,os
from mathutils import Vector
src,out,views,*wh=sys.argv[sys.argv.index('--')+1:]
W,H=(int(wh[0]),int(wh[1])) if wh else (960,540)
b.ops.wm.read_factory_settings(use_empty=True);b.ops.import_scene.gltf(filepath=os.path.abspath(src));s=b.context.scene
for m in b.data.materials:
    if m.name=='Team':
        n=m.node_tree.nodes.get('Principled BSDF')
        for l in list(n.inputs[0].links):m.node_tree.links.remove(l)
        n.inputs[0].default_value=(.02,.09,.42,1);n.inputs['Roughness'].default_value=.3
s.render.engine='CYCLES';s.cycles.samples=12;s.cycles.max_bounces=3;s.cycles.use_denoising=True
s.render.resolution_x=W;s.render.resolution_y=H
s.world=b.data.worlds.new('S');s.world.use_nodes=True;bg=s.world.node_tree.nodes.get('Background');bg.inputs[0].default_value=(.75,.8,.9,1);bg.inputs[1].default_value=.9
b.ops.object.light_add(type='SUN',rotation=(.55,-.54,-.4));b.context.object.data.energy=2.6;b.context.object.data.angle=.2
b.ops.mesh.primitive_plane_add(size=200);f=b.data.materials.new('fl');f.use_nodes=True;f.node_tree.nodes.get('Principled BSDF').inputs[0].default_value=(.22,.23,.25,1);b.context.object.data.materials.append(f)
b.ops.object.camera_add();c=s.camera=b.context.object
# game coordinates of eye, target and lens
V={'front34':((-3.9,1.45,-5.2),(0,.42,-.45),45),'side':((-9.5,.75,-.1),(0,.5,-.18),62),'rear34':((-3.6,1.7,5.0),(0,.45,.35),45),'front':((0,1.9,-6.3),(0,.4,-.4),50),'rear':((0,.75,7),(0,.55,1),75),'top':((-.01,9,-.18),(0,0,-.18),56),'nose':((-2.1,1.1,-4.2),(0,.35,-2.1),50),'tail':((-2.2,1.35,4.1),(0,.62,1.6),50),'pod':((-3.2,1.0,-1.5),(0,.45,.1),45),'cockpit':((-1.6,1.7,-1.6),(0,.75,0),45)}
for n in views.split(','):
    e,t,l=V[n];q=lambda p:Vector((p[0],-p[2],p[1]))
    c.location=q(e);c.rotation_euler=(q(t)-q(e)).to_track_quat('-Z','Y').to_euler();c.data.lens=l
    s.render.filepath=os.path.abspath(out)+'-'+n+'.png';b.ops.render.render(write_still=True)
