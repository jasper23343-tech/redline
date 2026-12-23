import bpy as b
from pathlib import Path
from mathutils import Vector
for file in Path('work/career').glob('f*.glb'):
 b.ops.wm.read_factory_settings(use_empty=True)
 b.ops.import_scene.gltf(filepath=str(file.absolute()))
 print(file)
 for o in [o for o in b.context.scene.objects if o.type=='MESH'][:24]:
  print(o.name, [round(x,3) for x in o.matrix_world @ (sum([Vector(p) for p in o.bound_box],Vector())/8)], [round(x,3) for x in o.dimensions], [s.name for s in o.material_slots][:6])
