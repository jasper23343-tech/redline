import bpy as b, math, sys
from pathlib import Path
from mathutils import Vector, Matrix
root=Path.cwd()
b.ops.wm.read_factory_settings(use_empty=True)
# scailman, Racing Kart, CC BY. Download from the public Objaverse distribution.
file=root/'work/career/scail.glb'
if not file.exists():
 import urllib.request
 file.parent.mkdir(parents=True,exist_ok=True)
 urllib.request.urlretrieve('https://huggingface.co/datasets/allenai/objaverse/resolve/main/'+ 'glbs/000-060/f48f8e66bba6492eadc000d2585b6a32.glb',file)
b.ops.import_scene.gltf(filepath=str(root/'work/career/scail.glb'))
scene=b.context.scene
meshes=[o for o in scene.objects if o.type=='MESH']
def bounds(group):
 v=[o.matrix_world@Vector(p) for o in group for p in o.bound_box]
 return [Vector(f(a[i] for a in v) for i in range(3)) for f in (min,max)]

# Bake FBX hierarchy into metre-space meshes. Preserve local wheel pivots for steering and spin.
parts={}
for o in meshes:
 key=o.name[:2] if '_Wheel' in o.name else 'Suit' if o.name.startswith('drivers') else 'Frame'
 parts.setdefault(key,[]).append(o)
for key,group in parts.items():
 pivot=sum(bounds(group),Vector())/2 if len(key)==2 else Vector((0,.15,.38)) if key=='Suit' else Vector((0,0,0))
 for o in group:
  mat=o.matrix_world.copy()
  o.parent=None
  o.data=o.data.copy()
  o.data.transform(Matrix.Rotation(math.pi,4,'Z') @ Matrix.Translation(-pivot) @ mat)
  o.matrix_world=Matrix.Translation(Vector((-pivot.x,-pivot.y,pivot.z-.00685)))
 b.ops.object.select_all(action='DESELECT')
 for o in group:o.select_set(True)
 b.context.view_layer.objects.active=group[0]
 b.ops.object.join()
 group[0].name='wheel_'+key if len(key)==2 else key
for o in list(scene.objects):
 if o.type!='MESH':b.data.objects.remove(o,do_unlink=True)
# Save PBR values in the asset so a generic GLB viewer also shows the intended finish.
palette={
 'Tires':(0x1a1b20,.84,0),'Rims':(0xc3c6c9,.24,.84),'Engine':(0x767880,.32,.82),
 'Chassis':(0x27282b,.21,.7),'Deposit':(0xbcb3a1,.47,.1),'Body':(0xe63b1f,.24,.28),
 'Lines2':(0xffd540,.23,.1),'Mono1':(0xe43617,.65,0),'Mono2':(0x171c26,.7,0),
 'Mono2_0':(0xf4f1de,.53,0),'Visera':(0x163553,.095,.86),'Casco':(0xf4f1e8,.14,.3),'Casco2':(0xeb370e,.16,.4)}
for m in list(b.data.materials):
 if m.name not in palette:continue
 color,r,met=palette[m.name]
 m.use_nodes=True
 bs=m.node_tree.nodes.get('Principled BSDF')
 bs.inputs['Base Color'].default_value=tuple(((color>>i&255)/255)**2.2 for i in (16,8,0))+(1,)
 bs.inputs['Metallic'].default_value=met
 bs.inputs['Roughness'].default_value=r
b.ops.wm.save_as_mainfile(filepath=str(root/'work/career/racing-kart.blend'))
b.ops.export_scene.gltf(filepath=str(root/'public/career/class0.glb'),export_format='GLB',export_yup=True)
