import bpy as b,sys,math,os
from mathutils import Vector
src,out=[os.path.abspath(a) for a in sys.argv[-2:]]
b.ops.wm.read_factory_settings(use_empty=True)
b.ops.import_scene.gltf(filepath=src)
s=b.context.scene;s.render.engine='BLENDER_WORKBENCH';s.display.shading.light='STUDIO';s.display.shading.color_type='VERTEX';s.display.shading.show_cavity=True
s.render.resolution_x,s.render.resolution_y=1100,700
b.ops.object.camera_add();c=s.camera=b.context.object;c.data.lens=60
c.location=(2.6,3.2,2.0);c.rotation_euler=(Vector((0,.2,.6))-c.location).to_track_quat('-Z','Y').to_euler()
s.render.filepath=out;b.ops.render.render(write_still=True)
