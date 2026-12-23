from pathlib import Path
p=Path('work/fleet/extra.py')
s=p.read_text().replace("('body','paint')","('glass','glass'),('wing','carbon'),('body','paint')").replace('b.build(cid)',"""if cid=='z4':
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
  return meshes,infos
 b.load_raw=load
b.build(cid)""").replace("   for v in obj.data.vertices:", "   for v in obj.data.vertices:").replace("  return meshes,infos\n b.load_raw=load\nb.build(cid)", "  for v in glass.data.vertices:v.co.x*=1.24\n  return meshes,infos\n b.load_raw=load\nb.build(cid)")
p.write_text(s)
