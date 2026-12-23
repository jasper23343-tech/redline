import sys,os,json
sys.path.append(os.path.abspath('tools/cars'))
import build_cars as b
C=b.C
shared=[('damage_glass|glass_damage|blur|int_glass|int_windows|rim_decal|banner','drop'),('glass_wind|ext_window','glass'),('front_light|lights_front|light_front','headlight'),('rear_light|lights_rear|light_rear','taillight'),('brake_disk','disc')]+C._UNREAL
cfg={
'rcf':dict(rules=[('ext_tyre','tyre'),('ext_carpaint','paint'),('rim_blur|rim_decal','drop'),('lex_rim|ext_rim','rim')]+shared,key_mats=False),
'z4':dict(flip=True,rules=[('tyre','wheel'),('wheel','rim'),('glass','glass'),('wing','carbon'),('body','paint'),('disc','disc')]+shared),
'hgt':dict(rules=[('rim|wheel','wheel'),('carbody|body_20','paint'),('drlwhite|xenonhead','headlight')]+shared),

'audi':dict(rules=[('car_livery','paint'),('windows|glass','glass'),('red_lights','taillight'),('front_light','headlight'),('rims','rim'),('brake_discs','disc')]+shared),
'gtr':dict(rules=shared,key_mats=False),
'sls':dict(rules=shared),
'mp650':dict(rules=shared),
'gt911':dict(rules=shared),
'mustang':dict(rules=[('polystyrene|vidro_int|blur','drop'),('twall|tread','tyre'),('egt_rim','rim'),('vidro_ext','glass'),('vidro_farois_frente','headlight'),('farois_tras','taillight'),(' body','paint')]+shared),
'gr':dict(rules=[('body-body','paint'),('glass-red|glass-tail','taillight'),('glass-headlight|glass-light','headlight'),('glass-glass|sidewindow|windshield','glass'),('tire-','tyre'),('wheel-wheel','rim'),('wheel-disc','disc'),('wheel-hub|wheel-nut','metal')]+shared,key_mats=False),
'bentley':dict(rules=[(r'\.col_|badge','drop'),('object_20[79] |object_210 ','tyre'),('wheel_lf','rim'),('object_20[35] ','taillight'),('object_1(39|41) ','headlight'),('livery','paint'),('glasswindows|glass_strong','glass'),('taillight','taillight')]+shared)
}
creds=json.load(open('work/fleet/credits.json'))
cid=sys.argv[-1]
C.CARS[cid]=dict(src='data/raw/cars/'+cid+'/scene.glb',license=creds[cid],**cfg[cid])
if cid=='audi':
 orig=b.load_raw
 def load(*args):
  meshes,infos=orig(*args)
  b.apply_matrix(meshes,b.Matrix.Scale(.435,4))
  return meshes,infos
 b.load_raw=load
if cid=='bentley':
 orig=b.load_raw
 def load(*args):
  meshes,infos=orig(*args)
  for obj in list(meshes):
   if 'wheel_lf.child' not in infos[obj.name]:continue
   for right,rear in [(True,False),(False,True),(True,True)]:
    cp=obj.copy();cp.data=obj.data.copy()
    b.bpy.context.collection.objects.link(cp)
    if right:
     cp.data.transform(b.Matrix.Diagonal((-1,1,1,1)))
     cp.data.flip_normals()
    cp.data.transform(b.Matrix.Translation((.22 if right else 0,-2.95 if rear else 0,0)))
    meshes.append(cp);infos[cp.name]=infos[obj.name]
  return meshes,infos
 b.load_raw=load
if cid=='z4':
 orig=b.load_raw
 def load(*args):
  meshes,infos=orig(*args)
  import bmesh
  for obj in list(meshes):
   if 'bomber_z4_body ' in infos[obj.name]:
    glass=obj.copy()
    glass.data=obj.data.copy()
    b.bpy.context.collection.objects.link(glass)
    meshes.append(glass)
    infos[glass.name]='glass'
    for mesh in (obj,glass):
     bm=bmesh.new()
     bm.from_mesh(mesh.data)
     def window(f):
      c=f.calc_center_median()
      return 84<c.z<146 and -125<c.x<56 and abs(c.y)<77 and abs(f.normal.z)<.94
     bmesh.ops.delete(bm,geom=[f for f in bm.faces if window(f)!=(mesh==glass)],context='FACES')
     bm.to_mesh(mesh.data)
     bm.free()
   for v in obj.data.vertices:
    if 'wheel' in infos[obj.name] or 'disc' in infos[obj.name]:
     v.co.x+=30 if v.co.x>0 else -30
    else:v.co.x*=1.24
  for v in glass.data.vertices:v.co.x*=1.24
  return meshes,infos
 b.load_raw=load
b.build(cid)

