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
 'Plastic':(0x22252a,.56,0),'Seat':(0x393d44,.31,.19),'Carbon':(0x191c22,.34,.32),'Hose':(0x202127,.64,0),'Alloy':(0xc7cbd0,.29,.75),'NumberPanel':(0xffcf25,.38,0),'Mono1':(0xe43617,.65,0),'Mono2':(0x171c26,.7,0),
 'Mono2_0':(0xf4f1de,.53,0),'Visera':(0x163553,.095,.86),'Casco':(0xf4f1e8,.14,.3),'Casco2':(0xeb370e,.16,.4)}
for name in palette:
 if not b.data.materials.get(name):b.data.materials.new(name)
for m in list(b.data.materials):
 if m.name not in palette:continue
 color,r,met=palette[m.name]
 m.use_nodes=True
 bs=m.node_tree.nodes.get('Principled BSDF')
 bs.inputs['Base Color'].default_value=tuple(((color>>i&255)/255)**2.2 for i in (16,8,0))+(1,)
 bs.inputs['Metallic'].default_value=met
 bs.inputs['Roughness'].default_value=r

sys.dont_write_bytecode=True
sys.path.insert(0,str(root/'tools'))
import bmesh
from career_cars import loft, box, tube, rod, skin, turn, join, parts, tau, sin, cos
frame=b.data.objects['Frame']
bm=bmesh.new()
bm.from_mesh(frame.data)
keep=set()
for f in bm.faces:
 if frame.data.materials[f.material_index].name in ('Tires','Rims') and any(v.co.z>.38685 and -.015<v.co.y<.132 for v in f.verts):
  keep.update(f.verts)
bmesh.ops.delete(bm,geom=[v for v in bm.verts if v not in keep],context='VERTS')
bm.to_mesh(frame.data)
bm.free()
hubs={o.name:(o.location.x,-o.location.y) for o in scene.objects if o.name.startswith('wheel_')}
for name in hubs:b.data.objects.remove(b.data.objects[name],do_unlink=True)
P='Plastic'
A='Alloy'
C='Chassis'
B='Body'
E='Engine'
H='Hose'
K='Carbon'
# Rear impact shell. Recess has a planar backing and raised cheeks.
def span(rows,m,sub=1):
 loft([(-x,z,y,d,h) for x,z,y,d,h in rows[:0:-1]]+rows,m,0,.42,12,sub)
span([(0,.854,.195,.041,.091),(.14,.854,.195,.041,.091),(.16,.854,.195,.041,.091),
 (.18,.863,.195,.054,.091),(.23,.861,.191,.056,.089),(.41,.841,.178,.054,.078),
 (.507,.824,.17,.045,.072),(.536,.804,.169,.029,.063),(.54,.793,.17,.015,.045)],P,2)
box((0,.2,.889),(.302,.154,.014),K,.005)
span([(0,.84,.102,.042,.022),(.17,.84,.102,.041,.022),(.36,.835,.096,.044,.024),(.5,.814,.099,.041,.024),(.533,.797,.116,.027,.017)],P)
# Full-width double return nose and number shield
span([(0,-.786,.151,.116,.099),(.12,-.78,.146,.113,.095),(.23,-.763,.129,.102,.071),
 (.4,-.732,.13,.091,.07),(.484,-.706,.152,.081,.087),(.519,-.69,.154,.066,.082),(.523,-.684,.154,.045,.065)],B,2)
span([(0,-.817,.063,.11,.018),(.26,-.785,.062,.102,.019),(.462,-.732,.077,.092,.023),(.519,-.7,.096,.055,.021)],K)
loft([(-.819,0,.204,.126,.035),(-.781,0,.234,.153,.059),(-.662,0,.287,.118,.068),(-.506,0,.383,.123,.076),(-.365,0,.482,.155,.065),(-.316,0,.513,.148,.04),(-.304,0,.523,.12,.023)],B,2,.48,12,2)
box((0,.464,-.488),(.214,.155,.024),'NumberPanel',.005,.966)
box((0,.071,.008),(.535,.015,1.16),K,.007)

rod((0,.453,-.088),(0,.285,-.618),.012,C)
# Seat shell follows the lower back and curls around the ribs.
for s in (-1,1):
 loft([(-.221,s*.378,.171,.063,.028),(-.2,s*.39,.187,.1,.047),(-.141,s*.404,.192,.132,.076),
 (.055,s*.413,.199,.135,.086),(.253,s*.418,.166,.126,.072),(.391,s*.417,.149,.111,.053),(.429,s*.419,.145,.087,.042),(.432,s*.419,.146,.059,.031)],B,2,.43,12,2)
 loft([(-.202,s*.394,.093,.088,.015),(-.109,s*.41,.102,.12,.04),(.331,s*.414,.093,.112,.038),(.419,s*.411,.089,.089,.016)],P)
 tube([(s*.251,.114,-.731),(s*.248,.097,-.543),(s*.226,.098,-.28),(s*.248,.094,.174),(s*.266,.093,.617),(s*.259,.128,.792),(s*.25,.167,.839)],.015,C,8,1)
 for z in (-.105,.319):rod((s*.201,.102,z),(s*.461,.106,z),.013,C)
 rod((s*.159,.128,-.412),(s*.442,.128,-.412),.018,C)
 rod((0,.127,-.322),(s*.42,.146,-.364),.006,A)
 rod((s*.16,.094,-.523),(s*.16,.239,-.604),.009,A)
 box((s*.16,.215,-.596),(.076,.09,.015),P,.007,-.42)
 rod((s*.138,.415,.43),(s*.26,.096,.586),.01,A)
 box((s*.26,.145,.62),(.046,.109,.106),E,.019)
 rod((s*.225,.14,.6215),(s*.306,.14,.6215),.04,A,20)
 # moulded returns and mounting caps
 loft([(.18,.908,.204,.008,.046),(.201,.914,.206,.012,.058),(.306,.903,.2,.012,.051),(.456,.873,.191,.009,.043),(.511,.851,.182,.005,.027)] if s>0 else
 [(-.511,.851,.182,.005,.027),(-.456,.873,.191,.009,.043),(-.306,.903,.2,.012,.051),(-.201,.914,.206,.012,.058),(-.18,.908,.204,.008,.046)],B,0,.58)
 rod((s*.249,.146,.893),(s*.249,.146,.92),.009,A,12)
for z in (-.543,-.288,.416,.766):rod((-.255,.097,z),(.255,.097,z),.015,C)
def seatrow(y,w,z,d):
 points=[(-1,0),(-1,.71),(-.87,.96),(-.47,1),(0,1),(.47,1),(.87,.96),(1,.71),(1,0),(.92,0),(.91,.7),(.79,.87),(.44,.91),(0,.91),(-.44,.91),(-.79,.87),(-.91,.7),(-.92,0)]
 return [(x*w,y,z+t*d) for x,t in points]
skin([seatrow(*r) for r in [(.107,.182,.012,.329),(.142,.202,.022,.351),(.271,.211,.106,.314),(.433,.198,.218,.242),(.482,.194,.249,.221),(.492,.19,.26,.21)]],'Seat',1)
rod((-.463,.14,.6215),(.463,.14,.6215),.022,A,24)
for x,r in [(-.164,.084),(.206,.089)]:
 rod((x-.005,.14,.6215),(x+.005,.14,.6215),r,A,36)
 rod((x-.011,.14,.6215),(x+.011,.14,.6215),r*.61,E,24)
 for i in range(8):
  y=.14+.068*cos(i*tau/8)
  z=.6215+.068*sin(i*tau/8)
  rod((x-.006,y,z),(x+.006,y,z),.006,K,8)
box((-.164,.205,.654),(.067,.066,.079),C,.014)
# Chain follows the outside of both sprockets, with exposed link pins.
for s in (-1,1):
 a=Vector((.206,.14+s*.09,.6215))
 d=Vector((.206,.18+s*.035,.425))
 rod(a,d,.006,K,8)
 for j in range(1,14):
  p=a.lerp(d,j/14)
  rod((.199,p.y,p.z),(.213,p.y,p.z),.0032,E,6)
for y,z,r,sign,n in [(.14,.6215,.09,1,20),(.18,.425,.035,-1,8)]:
 arc=[(.206,y+r*cos(tau*i/(2*n)),z+sign*r*sin(tau*i/(2*n))) for i in range(n+1)]
 tube(arc,.006,K,8)
 for _,py,pz in arc:
  rod((.199,py,pz),(.213,py,pz),.0032,E,6)
rod((.196,.18,.425),(.217,.18,.425),.034,E,20)
# Crankcase, cylinder, water jacket, intake and tuned exhaust
box((.296,.205,.424),(.145,.18,.166),E,.035)
rod((.28,.2,.474),(.37,.2,.474),.071,A,24)
rod((.369,.2,.474),(.376,.2,.474),.054,E,24)
rod((.289,.23,.427),(.289,.408,.476),.062,E,20)
for i in range(7):
 box((.289,.29+.014*i,.442+.004*i),(.139,.007,.129),A,.003,.27)
box((.289,.397,.47),(.128,.048,.123),C,.018,.27)
rod((.289,.406,.473),(.289,.459,.49),.016,H)
tube([(.289,.449,.49),(.308,.491,.483),(.342,.462,.417),(.336,.306,.407)],.007,H,8,1)
rod((.289,.333,.434),(.296,.31,.245),.032,A,16)
box((.293,.289,.345),(.072,.079,.066),E,.012)
loft([(-.09,.298,.307,.048,.029),(-.064,.309,.316,.082,.06),(.118,.327,.333,.099,.074),(.244,.307,.318,.08,.062),(.282,.298,.31,.047,.042)],P)
for x in (.28,.339):rod((x,.31,-.08),(x,.326,.014),.023,H,16)
tube([(.292,.323,.494),(.303,.332,.602),(.287,.338,.705),(.212,.346,.754),(.105,.351,.754),(-.072,.354,.729),(-.16,.333,.665),(-.178,.321,.579),(-.207,.327,.534),(-.231,.335,.552)],[.022,.026,.037,.048,.063,.066,.042,.024,.02,.019],E,12,1)
rod((-.231,.335,.555),(-.231,.373,.841),.045,A,24)
rod((-.231,.372,.834),(-.231,.377,.859),.037,K,24)
rod((-.231,.377,.859),(-.231,.381,.894),.021,E,24)
rod((-.231,.381,.894),(-.231,.381,.895),.016,K,20)
box((-.295,.343,.36),(.188,.299,.057),A,.013,.26)
box((-.295,.343,.36),(.162,.25,.061),K,.005,.26)
for i in range(15):
 t=(i-7)*.015
 rod((-.376,.335+t,.392+t*.266),(-.214,.335+t,.392+t*.266),.0025,E,6)
for y in (.223,.467):
 tube([(-.293,y,.354),(-.236,y,.507),(-.105,y-.052,.55),(.159,y-.054,.54),(.288,y*.53+.16,.457)],.013,H,10,1)
rod((-.299,.102,.274),(-.299,.331,.364),.012,C)
# Compression ribs on the two raised impact pads, rolled shell edge and pipe joints.
for side in (-1,1):
 for j in range(2):
  tube([(side*x,y-j*.021,z) for x,y,z in [(.203,.218,.924),(.224,.219,.926),(.32,.217,.915),(.388,.209,.902),(.409,.205,.897)]], [.002,.006,.006,.005,.002],P,8,1)
 tube([(side*.185,.48,.263),(side*.192,.487,.421),(side*.132,.489,.468),(0,.489,.469)],.009,K,8,1)
 for z in (.628,.793):
  if side<0:rod((-.231,.335+(z-.555)*.133,z),(-.231,.337+(z-.555)*.133,z+.013),.047,C,20)
for x,r,z in [(.119,.06,.747),(.083,.064,.748),(-.049,.063,.731)]:
 rod((x,.352,z),(x+.005,.352,z+.001),r,C,20)
for x in (.28,.339):
 rod((x,.351,-.074),(x,.355,-.109),.022,E,12)
 rod((x,.355,-.109),(x,.355,-.11),.018,K,12)
join([frame]+parts(),'Frame',(0,-.00685,0))
for name,(x,z) in hubs.items():
 s=1 if x>0 else -1
 r,w=(.1275,.0575) if 'F' in name else (.14,.09)
 turn([(-w,.070),(-w,r-.023),(-w*.97,r-.011),(-w*.89,r-.003),(-w*.76,r),(w*.76,r),(w*.89,r-.003),(w*.97,r-.011),(w,r-.023),(w,.079),(w-.003,.070)],s,'Tires',40)
 turn([(-w,.012),(-w,.071),(w+.002,.071),(w,.065),(w-.007,.063),(w-.024,.059),(w-.031,.037),(w-.022,.025),(w-.019,.012)],s,'Rims')
 for i in range(3):
  y=.033*cos(i*tau/3)
  a=.033*sin(i*tau/3)
  rod((s*(w-.032),y,a),(s*(w-.019),y,a),.006,C,6)
 rod((s*(w-.025),0,0),(s*(w-.009),0,0),.013,E,12)
 join(parts(),name,(x,r,z),True)
b.ops.export_scene.gltf(filepath=str(root/'public/career/class0.glb'),export_format='GLB',export_yup=True)
