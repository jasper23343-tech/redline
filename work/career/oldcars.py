"""Blender 5.2, run from redline root. Formula bodywork and Kenney CC0 wheelsets. For class 0 see racing_kart.py."""
import bpy as b, math, urllib.request
from pathlib import Path
from mathutils import Vector
root=Path.cwd()
def col(name,c):
 m=b.data.materials.new(name);m.diffuse_color=(*c,1);m.roughness=.38;m.metallic=.25;return m
def obj(name,v,f,m,bevel=.012):
 mesh=b.data.meshes.new(name);mesh.from_pydata(v,[],f);mesh.update()
 ob=b.data.objects.new(name,mesh);b.context.collection.objects.link(ob);ob.data.materials.append(m)
 if bevel:
  mod=ob.modifiers.new("rounded","BEVEL");mod.width=bevel;mod.segments=2
 return ob
def shell(name,rows,m,x=0,bev=.02):
 v=[];f=[]
 for y,w,z,t in rows:
  v.extend([(x-w,y,z),(x+w,y,z),(x+w*.86,y,t),(x-w*.86,y,t)])
  if len(v)>4:
   i=len(v)-8
   for j in range(4):f.append((i+j,i+j+4,i+(j+1)%4+4,i+(j+1)%4))
 i=len(v)-4
 return obj(name,v,f+[(0,1,2,3),(i+3,i+2,i+1,i)],m,bev)
def box(x,y,z,w,d,h,m):
 shell("element",[(y-d/2,w/2,z-h/2,z+h/2),(y+d/2,w/2,z-h/2,z+h/2)],m,x,.008)
def rod(a,c,r,m):
 a=Vector(a);c=Vector(c);d=c-a
 b.ops.mesh.primitive_cylinder_add(vertices=10,radius=r,depth=d.length,location=(a+c)/2)
 ob=b.context.object;ob.rotation_euler=d.to_track_quat("Z","Y").to_euler();ob.data.materials.append(m)
def ball(x,y,z,w,d,h,m):
 b.ops.mesh.primitive_uv_sphere_add(segments=20,ring_count=12,location=(x,y,z))
 ob=b.context.object;ob.scale=(w,d,h);ob.data.materials.append(m)
for k in range(1,5):
 b.ops.wm.read_factory_settings(use_empty=True)
 paint=col('Team',(.7,.04,.015));black=col('Carbon',(.018,.021,.025));white=col('Ivory',(.96,.91,.78));gold=col('Gold',(.96,.55,.018));visor=col('Glass',(.025,.09,.12))
 source='race' if k else 'kart-oobi'
 file=root/'work/career'/(source+'.glb')
 file.parent.mkdir(parents=True,exist_ok=True)
 if not file.exists():urllib.request.urlretrieve('https://raw.githubusercontent.com/Arslan12216775/kenney_car-kit/HEAD/Models/GLB%20format/'+file.name,file)
 b.ops.import_scene.gltf(filepath=str(file))
 # Blender +Y maps to glTF -Z. Detach before removing the donor chassis.
 for o in list(b.context.scene.objects):
  mat=o.matrix_world.copy();o.parent=None;o.matrix_world=mat
 for o in list(b.context.scene.objects):
  if 'wheel' in o.name:
   side=1 if 'left' in o.name else -1
   front='front' in o.name
   r=(.29+k*.017) if k else .147
   o.location=(side*(-.64-.017*k if k else -.48),(1.24+.104*k if front else -1.22-.092*k) if k else (.54 if front else -.52),r)
   o.scale=(1.02 if front else 1.19,r/.3,r/.3) if k else (.72,.70,.70)
  elif k or 'character' in o.name:b.data.objects.remove(o,do_unlink=True)
  else:o.scale=(1.31,1.42,.76)
 if not k:
  box(0,-.59,.38,1.01,.09,.24,paint)
  box(0,.86,.19,1.2,.12,.16,paint)
  for side in (-1,1):box(.59*side,0,.24,.18,.68,.23,paint)
  ball(0,-.12,.56,.26,.23,.32,paint)
  for s in (-1,1):rod((s*.21,-.1,.68),(s*.16,.27,.5),.068,paint)
  cy=-.13;cz=.94
 else:
  F=1.24+.104*k;R=-1.22-.092*k;w=.72+.063*k
  box(0,0,.105,1.32+k*.1,2.4+.13*k,.072,black)
  shell('tub',[(R-.26,.17,.21,.48),(R+.35,.34,.14,.56),(-.64,.42,.12,.72),(.48,.35,.14,.68),(F,.17,.26,.46),(F+.65,.098,.14,.23)],paint)
  shell('airbox',[(R,.07,.38,.54),(-.56,.22,.46,1.01),(-.38,.18,.45,1.04)],paint)
  ball(0,-.362,.91,.138,.03,.103,black)
  ball(0,.01,.655,.31,.42,.095,black)
  for s in (-1,1):
   shell('sidepod',[(R+.24,.075,.16,.3),(-.58,.245,.14,.53),(.49,.245,.18,.63),(.62,.16,.28,.59)],paint,s*(.49+.021*k))
   box(s*(.49+.021*k),.624,.44,.29,.032,.18,black)
   box(s*.52,-.05,.591,.114,.92,.025,white)
   for y in [F,R]:
    for a in [-.35,.35]:
     for z in [.2,.43]:rod((s*.15,y+a,z),(s*.82,y,.32),.021,black)
   box(s*(w-.012),F+.5,.21,.046,.47,.24,paint)
   box(s*w*.74,R-.28,.76,.043,.48,.4,paint)
   rod((.25*s,R+.21,.32),(.17*s,R-.28,.81),.04,black)
   box(.46*s,.28,.74,.16,.105,.08,paint)
   rod((s*.29,.3,.63),(s*.46,.28,.74),.015,black)
   if k>1:rod((s*.31,-.36,.74),(s*.285,.21,.94),.033,black);rod((s*.285,.21,.94),(0,.39,.946),.031,black)
  if k>1:rod((0,.39,.946),(0,.46,.65),.028,black)
  for i in range(k+1):box(0,F+.62-i*.074,.112+.035*i,w*2,.155,.042,black if i<k else paint)
  for i in range(2+(k>=3)):box(0,R-.2-i*.132,.74+.087*i,1.48*w,.18,.066,black if not i else paint)
  box(0,R-.44,.47,.15,.06,.126,gold)
  for j in range(-3,4):box(j*.158,R-.06,.185,.023,.66,.16,black)
  cy=-.094;cz=.858
 ball(0,cy,cz,.176,.188,.18,white);ball(0,cy+.052,cz+.011,.18,.168,.087,visor);ball(0,cy,cz+.095,.161,.166,.093,gold)
 # Merge fixed bodywork into a single mesh with material groups.
 b.ops.object.select_all(action='DESELECT')
 for o in list(b.context.scene.objects):
  if o.type!='MESH' or 'wheel' in o.name:continue
  b.context.view_layer.objects.active=o
  for mod in list(o.modifiers):b.ops.object.modifier_apply(modifier=mod.name)
  o.select_set(True)
 b.ops.object.join();b.context.object.name='Chassis'
 b.ops.export_scene.gltf(filepath=str(root/f'public/career/class{k}.glb'),export_format='GLB',export_yup=True)
