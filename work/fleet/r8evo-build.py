# Blender: build the Audi R8 LMS GT3 Evo.  Usage (repo root):
#   blender -b -P work/fleet/r8evo-build.py        then gltf-transform optimize work/cars/r8evo.raw.glb -> public/models/r8evo.glb
import sys,os
sys.path.append(os.path.abspath('tools/cars'))
import build_cars as b
C=b.C
shared=[('damage_glass|glass_damage|blur|int_glass|int_windows|rim_decal|banner','drop')]
rules=shared+[
 (r'badge|oem_audi|lambert1|edge_color','drop'),
 (r'wheel1a_tire','tyre'),(r'wheel1a_rim','rim'),(r'rotor','disc'),(r'callip','caliper'),
 (r'interior','interior'),
 (r'glassred','taillight'),
 (r'csr2_light|glassclear','headlight'),   # one mesh holds head and tail lamps: split_lamps divides them by position
 (r'_window','glass'),
 (r'carbon','carbon'),
 (r'carpaint|csr2_coloured|csr2_base','paint'),
]
C.CARS['r8evo']=dict(src='data/raw/cars/r8evo/scene.glb',rules=rules,split_lamps=r'csr2_light|glassclear',fix_normals=True,
 license=dict(title='2019 Audi R8 LMS GT3',author='David_Holiday',authorUrl='https://sketchfab.com/David_Holiday',
  license='CC Attribution',source='https://sketchfab.com/3d-models/a5621c367db344ecb2b802daa8b0d88a'))
orig=b.load_raw
def load(*args):
 meshes,infos=orig(*args)
 b.apply_matrix(meshes,b.Matrix.Scale(.0225,4))
 return meshes,infos
b.load_raw=load
b.build('r8evo')
