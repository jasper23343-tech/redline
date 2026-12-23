"""Racing kart chassis, wheels and seated driver. Original geometry.
blender -b -P tools/racing_kart.py, then kart_shells.py for the bodywork and node tools/kart-lod.mjs."""
import bpy as b, math, sys, bmesh
from pathlib import Path
from mathutils import Vector, Matrix, noise
root=Path.cwd()
b.ops.wm.read_factory_settings(use_empty=True)
sys.dont_write_bytecode=True
sys.path.insert(0,str(root/'tools'))
# colour, roughness, metalness. All fittings share one draw: see 'Parts' in kartKit.ts.
palette={
 'Tires':(0x1a1b20,.84,0),'Engine':(0x8b8c8e,.46,.85),'Fin':(0xa3a5a6,.4,.9),'Chassis':(0x24262b,.3,.55),'Plastic':(0x17191d,.6,0),
 'Seat':(0x1b1e23,.3,.1),'Carbon':(0x15171b,.34,.2),'Hose':(0x15161a,.66,0),'Alloy':(0xc3c7cc,.3,.92),'Rims':(0xb4aea2,.36,.92),
 'Steel':(0x9b9790,.33,.95),'Gold':(0xc9973a,.32,.9),'Red':(0xc21a20,.36,.45),'Tank':(0xcfc8b4,.42,0),'Core':(0x3a3d42,.5,.7),'Grip':(0x101115,.78,0)}
for name in ('Parts','Mono1','Body',*palette):
 m=b.data.materials.new(name)
 m.use_nodes=True
import career_cars
from career_cars import loft, box, tube, rod, skin, turn, join, parts, raw, xyz, tau, sin, cos
from math import pi, exp
P='Plastic'
A='Alloy'
C='Chassis'
E='Engine'
H='Hose'
K='Carbon'
S='Steel'

def finish(o):
 """Fold the palette into vertex colour, with roughness and metalness in the UV."""
 me=o.data
 names=[m.name for m in me.materials]
 while me.uv_layers:me.uv_layers.remove(me.uv_layers[0])
 uv=me.uv_layers.new()
 col=me.color_attributes.new('Color','FLOAT_COLOR','POINT')
 for f in me.polygons:
  hexed,r,met=palette[names[f.material_index]]
  rgb=[((hexed>>i&255)/255) for i in (16,8,0)]
  rgb=[c/12.92 if c<.04045 else ((c+.055)/1.055)**2.4 for c in rgb]
  for j,v in zip(f.loop_indices,f.vertices):
   uv.data[j].uv=(r,1-met)
   col.data[v].color=(*rgb,1)
  f.material_index=0
 me.materials.clear()
 me.materials.append(b.data.materials['Parts'])
 return o
def bolt(p,q,r,m=S):rod(p,q,r,m,6)
def plate(c,d,m):box(c,d,m,0)

# ------------------------------------------------------------------ rear protection
def span(rows,m,sub=1):
 loft([(-x,z,y,d,h) for x,z,y,d,h in rows[:0:-1]]+rows,m,0,.42,12,sub)
span([(0,.854,.195,.041,.091),(.14,.854,.195,.041,.091),(.16,.854,.195,.041,.091),
 (.18,.863,.195,.054,.091),(.23,.861,.191,.056,.089),(.41,.841,.178,.054,.078),
 (.507,.824,.17,.045,.072),(.536,.804,.169,.029,.063),(.54,.793,.17,.015,.045)],P,1)
box((0,.2,.889),(.302,.154,.014),K,.004)
span([(0,.84,.102,.042,.022),(.17,.84,.102,.041,.022),(.36,.835,.096,.044,.024),(.5,.814,.099,.041,.024),(.533,.797,.116,.027,.017)],P)

# ------------------------------------------------------------------ frame
rails=[(.17,.098,-.66),(.232,.097,-.60),(.248,.097,-.50),(.226,.098,-.28),(.248,.094,.174),(.262,.093,.60),(.257,.12,.76),(.25,.16,.835)]
for s in (-1,1):
 tube([(s*x,y,z) for x,y,z in rails],.0145,C,8,1)
 # side pod bars: two arms through the pod, tied by a loop you can see from above
 tube([(s*.23,.106,-.15),(s*.36,.106,-.15),(s*.398,.112,-.118),(s*.404,.114,.05),(s*.398,.112,.30),(s*.36,.106,.335),(s*.245,.106,.335)],.0095,A,8,1)
 for z in (-.15,.335):
  rod((s*.262,.106,z),(s*.29,.106,z),.015,K,10)
  bolt((s*.276,.12,z),(s*.276,.126,z),.006)
 # stub axle: yoke, king pin, spindle, spacers and steering arm
 rod((s*.24,.1,-.43),(s*.345,.127,-.412),.014,C)
 for y in (.098,.157):box((s*.351,y,-.412),(.04,.009,.036),A,.002)
 rod((s*.352,.085,-.412),(s*.352,.172,-.412),.0075,S,8)
 bolt((s*.352,.17,-.412),(s*.352,.178,-.412),.011)
 box((s*.362,.1275,-.412),(.036,.046,.034),E,.005)
 rod((s*.37,.1275,-.412),(s*.46,.1275,-.412),.0125,S,12)
 for x in (.39,.4):rod((s*(x-.003),.1275,-.412),(s*(x+.003),.1275,-.412),.0165,'Gold',12)
 rod((s*.36,.112,-.42),(s*.335,.112,-.51),.007,A,8)
 rod((s*.335,.115,-.508),(s*.03,.128,-.545),.0058,A,8)
 for x,z in ((.335,-.508),(.31,-.511)):bolt((s*x,.107,z),(s*x,.126,z),.0085)
 # pedals: post, foot pad with grip bars, return spring and rod
 rod((s*.158,.094,-.56),(s*.158,.205,-.628),.0075,A,8)
 tube([(s*.205,.094,-.562),(s*.158,.094,-.56),(s*.12,.094,-.56)],.0075,S,8)
 box((s*.158,.214,-.632),(.078,.075,.007),'Red' if s<0 else A,.003,-.5)
 for j in range(4):box((s*.158,.19+.0155*j,-.6135-.0085*j),(.066,.004,.006),K,0,-.5)
 rod((s*.115,.13,-.582),(s*.2,.13,-.582),.0045,S,6)
 tube([(s*.158,.16,-.602),(s*.19,.13,-.52),(s*.215,.12,-.2),(s*.215,.13,.3),(s*.16,.17,.6)],.0032 if s>0 else .0042,H if s>0 else S,6)
 # heel stop and front bumper bars
 tube([(s*.075,.085,-.46),(s*.075,.115,-.47),(s*.19,.115,-.47),(s*.19,.085,-.46)],.006,S,6)
 tube([(s*.17,.098,-.64),(s*.2,.1,-.72),(s*.215,.1,-.80)],.009,A,8)
 tube([(s*.232,.1,-.60),(s*.235,.15,-.65),(s*.235,.158,-.76)],.009,A,8)
 # seat strut, bolts and bearing carrier
 rod((s*.139,.415,.445),(s*.255,.11,.586),.0095,A)
 bolt((s*.128,.425,.436),(s*.15,.408,.447),.016,'Gold')
 box((s*.257,.142,.6215),(.04,.092,.082),E,.012)
 rod((s*.232,.14,.6215),(s*.283,.14,.6215),.037,A,20)
 for i in range(3):
  t=i*tau/3+.5
  bolt((s*.283,.14+.03*cos(t),.6215+.03*sin(t)),(s*.288,.14+.03*cos(t),.6215+.03*sin(t)),.0055)
 # rear hub sleeve on the axle
 rod((s*.30,.14,.6215),(s*.385,.14,.6215),.031,'Gold',20)
 rod((s*.372,.14,.6215),(s*.386,.14,.6215),.05,'Gold',20)
 bolt((s*.32,.168,.6215),(s*.32,.177,.6215),.006)
 # rear bumper mounts
 rod((s*.249,.146,.893),(s*.249,.146,.921),.009,S,8)
for x,z in ((.2,-.655),(.243,-.43),(.236,-.19),(.254,.40),(.258,.735)):rod((-x,.097,z),(x,.097,z),.0145,C)
box((0,.079,-.29),(.47,.004,.74),K,.0015)
for s in (-1,1):
 for z in (-.62,-.36,-.02):bolt((s*.215,.08,z),(s*.215,.084,z),.007)
# steering: column, uprights, top bush, lower boss and track-rod plate
rod((0,.478,-.082),(0,.402,-.204),.0115,A,12)
rod((0,.402,-.204),(0,.146,-.614),.0105,S,12)
for s in (-1,1):tube([(s*.125,.1,-.43),(s*.09,.2,-.36),(s*.02,.375,-.242)],.0085,C,8,1)
box((0,.379,-.241),(.05,.028,.03),K,.005,.55)
rod((0,.146,-.614),(0,.13,-.64),.016,A,10)
box((0,.128,-.56),(.09,.006,.05),A,.002)
# fuel tank under the column
loft([(-.36,0,.125,.05,.03),(-.345,0,.13,.078,.042),(-.25,0,.145,.09,.058),(-.13,0,.147,.093,.06),(-.10,0,.143,.088,.054),(-.088,0,.14,.06,.035)],'Tank',2,.42,14,1)
rod((0,.196,-.15),(0,.215,-.146),.026,'Red',16)
tube([(.05,.18,-.12),(.1,.19,-.02),(.19,.16,.1),(.24,.18,.28)],.004,H,6)

# ------------------------------------------------------------------ seat: a shell with a rolled edge
def seatrow(y,w,z,d):
 points=[(-1,0),(-1,.71),(-.87,.96),(-.47,1),(0,1),(.47,1),(.87,.96),(1,.71),(1,0),(.94,0),(.93,.7),(.81,.89),(.44,.94),(0,.94),(-.44,.94),(-.81,.89),(-.93,.7),(-.94,0)]
 return [(x*w,y,z+t*d) for x,t in points]
skin([seatrow(*r) for r in [(.107,.182,-.02,.36),(.142,.205,-.01,.383),(.21,.212,.055,.355),(.271,.212,.12,.312),(.36,.206,.185,.278),(.433,.199,.23,.25),(.482,.193,.262,.231),(.494,.19,.272,.222)]],'Seat',1)
tube([(-.187,.494,.28),(-.187,.497,.42),(-.16,.499,.478),(-.09,.5,.492),(.09,.5,.492),(.16,.499,.478),(.187,.497,.42),(.187,.494,.28),(.2,.44,.235),(.21,.36,.19),(.214,.27,.122),(.207,.17,.02)],.0065,K,6,1)
tube([(-.187,.494,.28),(-.2,.44,.235),(-.21,.36,.19),(-.214,.27,.122),(-.207,.17,.02)],.0065,K,6,1)

# ------------------------------------------------------------------ rear axle, disc, sprocket and chain
rod((-.463,.14,.6215),(.463,.14,.6215),.0215,S,20)
def disc(x,r,m,n=36):
 rod((x-.004,.14,.6215),(x+.004,.14,.6215),r,m,n)
disc(-.164,.09,S)
disc(.206,.086,A)
rod((-.176,.14,.6215),(-.152,.14,.6215),.047,'Gold',20)
rod((.194,.14,.6215),(.218,.14,.6215),.044,'Gold',20)
for i in range(12):
 for r,q in ((.062,.0062),(.077,.0045)):
  t=(i+(r>.07)*.5)*tau/12
  rod((-.169,.14+r*cos(t),.6215+r*sin(t)),(-.159,.14+r*cos(t),.6215+r*sin(t)),q,K,8)
for i in range(6):
 t=i*tau/6
 for x in (-.178,.219):bolt((x,.14+.037*cos(t),.6215+.037*sin(t)),(x+.003,.14+.037*cos(t),.6215+.037*sin(t)),.005)
 rod((.201,.14+.063*cos(t),.6215+.063*sin(t)),(.211,.14+.063*cos(t),.6215+.063*sin(t)),.0115,K,10)
# caliper straddles the disc with a machined bridge
for x in (-.189,-.139):box((x,.215,.6),(.026,.05,.088),'Red',.007)
box((-.164,.238,.6),(.062,.014,.07),'Red',.004)
for z in (.575,.625):
 bolt((-.206,.215,z),(-.122,.215,z),.006)
tube([(-.164,.245,.6),(-.16,.27,.52),(-.2,.13,.42),(-.222,.112,.1),(-.212,.112,-.3),(-.165,.13,-.54)],.0033,S,6,1)
box((-.19,.14,-.5),(.05,.04,.07),E,.008)
for s in (-1,1):
 a=Vector((.206,.14+s*.09,.6215))
 d=Vector((.206,.18+s*.035,.425))
 rod(a,d,.0055,K,6)
 for j in range(1,14):
  p=a.lerp(d,j/14)
  rod((.199,p.y,p.z),(.213,p.y,p.z),.0034,S,6)
for y,z,r,sign,n in [(.14,.6215,.09,1,20),(.18,.425,.035,-1,8)]:
 arc=[(.206,y+r*cos(tau*i/(2*n)),z+sign*r*sin(tau*i/(2*n))) for i in range(n+1)]
 tube(arc,.0055,K,6)
 for _,py,pz in arc:rod((.199,py,pz),(.213,py,pz),.0034,S,6)
rod((.196,.18,.425),(.217,.18,.425),.034,E,20)
tube([(.206,.262,.50),(.206,.268,.60),(.206,.24,.705)],[.004,.016,.006],P,8,1)

# ------------------------------------------------------------------ engine
box((.296,.192,.424),(.135,.15,.166),E,.03)
box((.292,.112,.42),(.10,.03,.19),A,.004)
rod((.28,.2,.474),(.367,.2,.474),.066,E,28)
rod((.366,.2,.474),(.374,.2,.474),.056,A,28)
rod((.373,.2,.474),(.379,.2,.474),.03,K,20)
for i in range(6):
 t=i*tau/6
 bolt((.373,.2+.047*cos(t),.474+.047*sin(t)),(.378,.2+.047*cos(t),.474+.047*sin(t)),.0055)
rod((.289,.24,.43),(.289,.402,.474),.048,E,24)
for i in range(10):
 w=.134-.012*abs(i-6)/6
 box((.289,.283+.0112*i,.4405+.00305*i),(w,.0042,w-.006),'Fin',.0012,.27)
box((.289,.402,.4745),(.122,.022,.118),E,.008,.27)
box((.289,.417,.4785),(.096,.012,.094),'Gold',.004,.27)
for x in (-.043,.043):
 for z in (-.041,.041):bolt((.289+x,.414-z*.27,.476+z),(.289+x,.428-z*.27,.48+z),.006)
rod((.289,.42,.479),(.289,.45,.487),.011,'Tank',10)
rod((.289,.445,.486),(.289,.474,.493),.0145,K,10)
tube([(.289,.466,.491),(.303,.492,.48),(.342,.462,.417),(.35,.306,.407)],.0055,H,8,1)
box((.35,.285,.392),(.034,.05,.06),K,.006)
# carburettor, manifold and intake silencer with two trumpets
rod((.289,.325,.42),(.294,.316,.345),.026,A,16)
box((.294,.314,.318),(.056,.07,.056),E,.008)
box((.294,.268,.318),(.044,.032,.044),A,.006)
rod((.294,.345,.318),(.294,.372,.318),.017,K,14)
rod((.327,.318,.318),(.335,.318,.318),.012,'Gold',10)
rod((.295,.32,.292),(.297,.324,.25),.03,H,16)
for lid,y,w,h,m in ((0,.327,.052,.043,P),(1,.327,.0545,.007,K)):
 loft([(-.052,.301,y,w-.016,h*.7),(-.045,.301,y,w-.005,h*.93),(-.02,.301,y,w,h),(.215,.301,y,w,h),(.243,.301,y,w-.005,h*.93),(.25,.301,y,w-.016,h*.7)],m,2,.3,16,0)
for x in (.277,.325):
 rod((x,.334,-.105),(x,.334,-.045),.0195,K,16)
 rod((x,.334,-.107),(x,.334,-.104),.0215,P,16)
 rod((x,.334,-.1085),(x,.334,-.107),.0165,H,16)
for z in (.02,.17):box((.301,.327,z),(.112,.02,.012),S,.002)
# tuned pipe: header, expansion chamber, stinger and silencer
tube([(.292,.323,.494),(.303,.332,.602),(.287,.338,.705),(.212,.346,.754),(.105,.351,.754),(-.072,.354,.729),(-.16,.333,.665),(-.178,.321,.579),(-.207,.327,.534),(-.231,.335,.552)],[.022,.026,.037,.048,.063,.066,.042,.024,.02,.019],S,12,1)
rod((-.231,.335,.555),(-.231,.373,.841),.045,A,24)
rod((-.231,.372,.834),(-.231,.377,.859),.037,K,24)
rod((-.231,.377,.859),(-.231,.381,.894),.021,S,16)
rod((-.231,.381,.894),(-.231,.381,.895),.016,K,16)
for z in (.62,.79):rod((-.231,.335+(z-.555)*.133,z),(-.231,.337+(z-.555)*.133,z+.012),.0468,K,24)
for x,r,z in [(.119,.0605,.7475),(-.049,.0635,.731)]:rod((x,.352,z),(x+.004,.352,z+.001),r,A,20)
for x in (.2,.21,.22):tube([(x-.012,.31,.765),(x-.012,.39,.76)],.002,S,6)

# ------------------------------------------------------------------ radiator
c,t=Vector((-.292,.397,.372)),.26
rot=Matrix.Rotation(t,3,'X')
def at(x,y,z):return c+rot@Vector((x,y,z))
box(c,(.166,.262,.034),'Core',.002,t)
for j in range(34):
 plate(at(0,-.125+j*.00757,0),(.16,.0022,.039),A)
for x in (-.052,-.017,.017,.052):rod(at(x,-.125,-.0205),at(x,.125,-.0205),.0022,S,4)
for s in (-1,1):
 box(at(s*.088,0,0),(.014,.292,.05),A,.004,t)
 box(at(0,s*.14,0),(.18,.026,.05),A,.007,t)
 for y in (-.11,.11):bolt(at(s*.094,y,0),at(s*.099,y,0),.0055)
rod(at(.05,.15,0),at(.05,.17,0),.017,'Gold',14)
for y,z in ((.223,.38),(.467,.43)):
 tube([(-.24,y+.05,z+.012),(-.2,y+.03,.52),(-.105,y-.052,.565),(.159,y-.054,.545),(.24,y*.53+.17,.50),(.285,y*.45+.2,.47)],.0125,H,8,1)
rod((-.262,.102,.31),(-.262,.262,.345),.0095,C)
rod((-.262,.102,.42),(-.262,.35,.395),.0095,C)
finish(join(parts(),'Frame',(0,-.00685,0)))

# ------------------------------------------------------------------ steering wheel on its shaft
hub=Vector((0,.492,-.06))
A3=Vector((0,.53,.85)).normalized()
X3=Vector((1,0,0))
Y3=A3.cross(X3).normalized()
if Y3.y<0:Y3=-Y3
def on(x,y,z=0):return hub+x*X3+y*Y3+z*A3
R=.135
rim=[]
for i in range(49):
 a=tau*i/48
 y=max(-.115,min(.128,R*sin(a)))
 rim.append(on(R*cos(a)*(1.02 if abs(sin(a))<.6 else 1),y,0))
rows=[]
for i in range(48):
 d=(rim[i+1]-rim[i-1 if i else 47]).normalized()
 u=d.cross(A3).normalized()
 rows.append([rim[i]+.0138*(cos(tau*k/10)*u+sin(tau*k/10)*A3) for k in range(10)])
v=sum(rows,[])
raw(v,[(j*10+k,j*10+(k+1)%10,((j+1)%48)*10+(k+1)%10,((j+1)%48)*10+k) for j in range(48) for k in range(10)],'Grip')
for a in (.2,pi-.2,-pi/2):
 q,n=Vector((cos(a),sin(a))),Vector((-sin(a),cos(a)))
 prof=[(.018,.021),(.05,.015),(.09,.012),(.126 if a>-1 else .112,.016)]
 skin([[on(*(q*d+n*w*s),-.012+.007*d/.13+e) for s,e in ((1,.0028),(1,-.0028),(-1,-.0028),(-1,.0028))] for d,w in prof],A,0,.001)
 for d in (.068,.095):rod(on(*(q*d),-.0145),on(*(q*d),-.0015),.0058,K,10)
rod(on(0,0,-.034),on(0,0,-.004),.026,A,20)
rod(on(0,0,-.004),on(0,0,.001),.021,K,20)
for i in range(6):bolt(on(.02*cos(i*tau/6+.3),.02*sin(i*tau/6+.3),-.004),on(.02*cos(i*tau/6+.3),.02*sin(i*tau/6+.3),.003),.0036)
finish(join(parts(),'Steering'))

# ------------------------------------------------------------------ wheels
hubs={'FL':(-.463,-.41228),'FR':(.46342,-.41228),'RL':(-.463,.62151),'RR':(.46342,.62151)}
for name,(x,z) in hubs.items():
 s=1 if x>0 else -1
 r,w=(.1275,.0575) if name[0]=='F' else (.14,.09)
 turn([(-w*.9,.0695),(-w*.985,.076),(-w,r-.036),(-w*.99,r-.023),(-w*.955,r-.0125),(-w*.895,r-.0055),(-w*.8,r-.0018),(-w*.55,r),(w*.55,r),(w*.8,r-.0018),(w*.895,r-.0055),(w*.955,r-.0125),(w*.99,r-.023),(w,r-.036),(w*.985,.076),(w*.9,.0695)],s,'Tires',44)
 tyre=join(parts(),'tyre'+name,(0,0,0))
 lip=w+.0015
 turn([(-w,.030),(-w+.03,.052),(-w-.001,.0695),(-w-.001,.072),(-w*.9,.0705),(w*.9,.0705),(lip,.0725),(lip+.0015,.071),(lip+.0005,.068),(lip-.006,.0655),(lip-.012,.0605),(lip-.030,.0565),(lip-.0365,.052),(lip-.0345,.047),(lip-.0335,.03),(lip-.0335,.012),(-w,.012)],s,'Rims',44)
 f=lip-.0335
 for i in range(3):
  t=i*tau/3
  y,a=.0365*cos(t),.0365*sin(t)
  bolt((s*(f-.001),y,a),(s*(f+.010),y,a),.0068)
  rod((s*(f-.001),y,a),(s*(f+.0015),y,a),.0105,A,12)
  y,a=.0405*cos(t+tau/6),.0405*sin(t+tau/6)
  rod((s*(f-.004),y,a),(s*(f+.0008),y,a),.0085,K,12)
  # bead screws through the rim flange
  y,a=cos(t+.5),sin(t+.5)
  bolt((s*(lip-.0075),.0585*y,.0585*a),(s*(lip-.0075),.0655*y,.0655*a),.0036,'Gold')
 rod((s*(f-.001),0,0),(s*(f+.012),0,0),.022,S if name[0]=='R' else A,20)
 rod((s*(f+.012),0,0),(s*(f+.0125),0,0),.0165,K,16)
 if name[0]=='F':
  bolt((s*(f+.012),0,0),(s*(f+.021),0,0),.0115)
 rod((s*(lip-.022),.05,.02),(s*(lip-.004),.049,.0185),.0026,K,6)
 metal=finish(join(parts(),'rim'+name,(0,0,0)))
 b.ops.object.select_all(action='DESELECT')
 tyre.select_set(True)
 metal.select_set(True)
 b.context.view_layer.objects.active=tyre
 b.ops.object.join()
 tyre.name='wheel_'+name
 tyre.data.name='hub'+name
 tyre.location=xyz((x,r,z))

# ------------------------------------------------------------------ driver, in game axes until the end
def ball(c,r,rot=None):
 b.ops.mesh.primitive_uv_sphere_add(segments=18,ring_count=10,location=(0,0,0))
 o=b.context.object
 o.name='part'
 m=Matrix.Translation(xyz(c))
 if rot:m=m@rot
 o.data.transform(m@Matrix.Diagonal((r[0],r[2],r[1],1)))
def capsule(a,d,ra,rb,steps=9,flat=1):
 a,d=Vector(a),Vector(d)
 for i in range(steps+1):
  t=i/steps
  r=ra+(rb-ra)*t
  ball(a.lerp(d,t),(r,r*flat,r))
def chain(points,r,steps=4):
 for i in range(len(points)-1):
  ra,rb=(r[i],r[i+1]) if isinstance(r,(list,tuple)) else (r,r)
  capsule(points[i],points[i+1],ra,rb,steps)
def melt(name,voxel,smooth,count):
 o=join(parts(),name)
 m=o.modifiers.new('r','REMESH')
 m.mode='VOXEL'
 m.voxel_size=voxel
 m=o.modifiers.new('s','SMOOTH')
 m.factor=.55
 m.iterations=smooth
 b.ops.object.convert(target='MESH')
 return b.context.object
def reduce(o,count):
 b.ops.object.select_all(action='DESELECT')
 o.select_set(True)
 b.context.view_layer.objects.active=o
 m=o.modifiers.new('d','DECIMATE')
 m.ratio=min(1,count/(len(o.data.polygons)*2))
 b.ops.object.convert(target='MESH')
 for f in o.data.polygons:f.use_smooth=True
 return o
def near(p,a,d):
 q=d-a
 t=max(0,min(1,(p-a).dot(q)/q.length_squared))
 return t,(p-a-q*t).length
def bell(x,c,w):return exp(-((x-c)/w)**2)

grip=math.radians(14)
limb={}
for s in (-1,1):
 N=(cos(grip)*X3*s+sin(grip)*Y3)
 T=(-sin(grip)*X3*s+cos(grip)*Y3)
 G=hub+N*R*1.02
 wrist=G+N*.027+A3*.077-T*.036
 shoulder=Vector((s*.178,.624,.372))
 mid=(shoulder+wrist)/2
 bend=(wrist-shoulder).normalized()
 out=Vector((s*.80,-.60,.05))
 out=(out-bend*out.dot(bend)).normalized()
 elbow=mid+out*.176
 hip,knee,ankle=Vector((s*.088,.178,.20)),Vector((s*.172,.352,-.152)),Vector((s*.156,.128,-.492))
 limb[s]=(shoulder,elbow,wrist,hip,knee,ankle,N,T,G)
spine=[Vector(p) for p in ((0,.185,.225),(0,.30,.292),(0,.44,.338),(0,.56,.366),(0,.655,.373))]
lean=Matrix.Rotation(.24,4,'X')
ball((0,.186,.22),(.166,.096,.128))
ball((0,.27,.272),(.158,.11,.112),lean)
ball((0,.38,.315),(.162,.13,.112),lean)
ball((0,.5,.345),(.176,.13,.114),lean)
for s in (-1,1):ball((s*.066,.54,.312),(.10,.085,.062),lean)
capsule((-.14,.625,.374),(.14,.625,.374),.071,.071)
capsule((0,.64,.374),(0,.705,.365),.092,.071,5)
for s in (-1,1):
 shoulder,elbow,wrist,hip,knee,ankle,*_=limb[s]
 capsule(shoulder,elbow,.071,.054)
 capsule(elbow,wrist-(wrist-elbow).normalized()*.012,.055,.041)
 capsule(hip,knee,.093,.066)
 capsule(knee,ankle,.066,.052)
suit=melt('cloth',.0072,8,0)
me=suit.data
def three(co):return Vector((co.x,co.z,-co.y))
def measure(p):
 """arm 0 to 1, leg 0 to 1, how far round the limb faces outward, and which limb"""
 s=-1 if p.x<0 else 1
 shoulder,elbow,wrist,hip,knee,ankle,*_=limb[s]
 t1,d1=near(p,shoulder,elbow)
 t2,d2=near(p,elbow,wrist)
 t3,d3=near(p,hip,knee)
 t4,d4=near(p,knee,ankle)
 da,dl=min(d1,d2),min(d3,d4)
 db=min(near(p,spine[i],spine[i+1])[1] for i in range(4))
 arm=t1*.5 if d1<d2 else .5+t2*.5
 leg=t3*.5 if d3<d4 else .5+t4*.5
 armed=da<.085 and arm>.07 and abs(p.x)>.165 and p.y>.4 and da<db
 legged=dl<.105 and leg>.03 and p.y<.47 and not armed and (p.z<.13 or leg>.12)
 c=shoulder.lerp(elbow,t1) if d1<d2 else elbow.lerp(wrist,t2)
 if legged:c=hip.lerp(knee,t3) if d3<d4 else knee.lerp(ankle,t4)
 side=p-c
 turned=.5+.5*max(-1,min(1,side.x*s/max(.001,side.length)))
 return (arm if armed else 0,leg if legged else 0,turned if armed or legged else .5,s)
bend=[(three(v.co),three(v.normal)) for v in me.vertices]
for v,(p,n) in zip(me.vertices,bend):
 arm,leg,turned,s=measure(p)
 shoulder,elbow,wrist,hip,knee,ankle,*_=limb[s]
 # folds stack up on the inside of a bent joint and stretch over the outside
 if arm:
  inner=max(0,-n.dot((elbow-(shoulder+wrist)/2).normalized()))
  gather=.34+bell(arm,.5,.15)*(.45+1.7*inner)+bell(arm,.95,.1)*.95+bell(arm,.1,.1)*.7
  along,freq=arm*.53,19
 elif leg:
  inner=max(0,-n.dot((knee-(hip+ankle)/2).normalized()))
  gather=.3+bell(leg,.5,.13)*(.35+1.7*inner)+bell(leg,.95,.12)*1.1+bell(leg,.05,.12)*1.1
  along,freq=leg*.82,17
 else:
  gather=.26+bell(p.y,.32,.085)*1.35+bell(abs(p.x),.155,.03)*bell(p.y,.56,.07)*1.0
  along,freq=p.y,18
 around=Vector((p.x*5.2,p.z*5.2,0))
 wave=noise.noise(Vector((around.x,around.y,along*freq+s*3)))*.68+noise.noise(Vector((around.x*2.1+5,around.y*2.1,along*freq*1.9)))*.32
 ridge=(1-abs(wave)*3.1)
 if ridge<0:ridge*=.55
 move=ridge*.0084*min(1.8,gather)+noise.noise(p*8)*.0022
 if p.y>.665 and not arm:move=0
 v.co=xyz(p+n*move)
# standing collar, zip flap and shoulder tabs
def ring(y,z,rx,rz,h,t,tilt):
 n=36
 rows=[]
 for i in range(n):
  a=tau*i/n
  o=Vector((sin(a)*rx,0,cos(a)*rz))
  u=o.normalized()
  gap=.004 if abs(math.remainder(a-pi,tau))<.12 else 0
  base=Vector((0,y,z))+o+Vector((0,-o.z*tilt,0))
  rows.append([base,base+u*(t*.6-gap)+Vector((0,h*.3,0)),base+u*(t*.45-gap)+Vector((0,h*.86,0)),base+Vector((0,h,0)),base-u*t*.55+Vector((0,h*.9,0)),base-u*t*.6])
 v=sum(rows,[])
 m=len(rows[0])
 return raw(v,[(j*m+k,j*m+(k+1)%m,((j+1)%n)*m+(k+1)%m,((j+1)%n)*m+k) for j in range(n) for k in range(m)],'Mono1')
suit=reduce(suit,14500)
ring(.683,.364,.08,.081,.05,.011,.10)
collar=join(parts(),'collar')
hands,boots=[],[]
for s in (-1,1):
 shoulder,elbow,wrist,hip,knee,ankle,N,T,G=limb[s]
 fore=(wrist-elbow).normalized()
 def ringed(phi,r,t):return G+N*cos(phi)*r+A3*sin(phi)*r+T*t
 # four fingers round the rim, thumb across the front of it
 for k,t in enumerate((.031,.0105,-.0100,-.0290)):
  size=(.0098,.0102,.0099,.0088)[k]
  path=[ringed(math.radians(d),r,t*(1+.10*(d<0))) for d,r in ((52,.050),(18,.0375),(-22,.0315),(-68,.0275),(-118,.0255),(-165,.0245),(-200,.0245))]
  chain(path,[size*1.12,size*1.14,size*1.04,size,size*.98,size*.93,size*.86],5)
  capsule(path[0],wrist+T*t*.62+N*.004,size*1.35,.0185,5)
 chain([wrist+T*.012-N*.006,ringed(math.radians(92),.046,.036),ringed(math.radians(110),.030,.054),ringed(math.radians(140),.0262,.064)],[.0195,.0150,.0118,.0102],5)
 capsule(wrist-fore*.014,wrist+fore*.012,.0325,.0305,4)
 g=reduce(melt('glove',.0033,5,0),4200)
 hands.append((g,s))
 # boot on the pedal: ankle, heel, ball and toe
 heel=Vector((s*.156,.100,-.486))
 toe=Vector((s*.158,.198,-.592))
 ball_=heel.lerp(toe,.66)+Vector((0,-.006,-.012))
 capsule(ankle+(knee-ankle).normalized()*.035,ankle,.046,.044,4)
 capsule(ankle,heel+Vector((0,.012,.004)),.043,.037,4)
 capsule(heel+Vector((0,.004,-.004)),ball_,.036,.041,6)
 capsule(ball_,toe,.041,.031,5)
 o=melt('boot',.0052,5,0)
 boots.append((reduce(o,2600),s,heel,toe))
def tag(o,fn):
 """uv.x picks cloth, glove or boot. Colour carries where on the part a point is."""
 me=o.data
 while me.uv_layers:me.uv_layers.remove(me.uv_layers[0])
 for a in list(me.color_attributes):me.color_attributes.remove(a)
 uv=me.uv_layers.new(name='UVMap')
 col=me.color_attributes.new('Color','FLOAT_COLOR','POINT')
 pts=[]
 for v in me.vertices:
  kind,free,rgb=fn(three(v.co))
  pts.append((kind,free))
  col.data[v.index].color=(*rgb,1)
 for f in me.polygons:
  for j,v in zip(f.loop_indices,f.vertices):uv.data[j].uv=(pts[v][0],1-pts[v][1])
 me.materials.clear()
 me.materials.append(b.data.materials['Mono1'])
 for f in me.polygons:f.material_index=0
def cloth(p):
 arm,leg,turned,s=measure(p)
 # red steers the sleeve: it has to run on smoothly past the seams
 shoulder,elbow,wrist,hip,knee,ankle,*_=limb[s]
 t1,d1=near(p,shoulder,elbow)
 t2,d2=near(p,elbow,wrist)
 d3=min(near(p,hip,knee)[1],near(p,knee,ankle)[1])
 pull=t1*.5 if d1<d2 else .5+t2*.5
 if min(d1,d2)>.09 or d3<min(d1,d2) or (p.z>.2 and abs(p.x)<.2):pull=0
 return 0,0,(pull,leg,turned)
tag(suit,cloth)
tag(collar,lambda p:(0,1,(0,0,.5)))
for o,s in hands:
 shoulder,elbow,wrist,hip,knee,ankle,N,T,G=limb[s]
 fore=(wrist-elbow).normalized()
 def glove(p):
  d=p-G
  phi=math.atan2(d.dot(A3),d.dot(N))
  return .5,max(0,min(1,.5+d.dot(T)/.1)),(1,max(0,min(1,(phi+pi)/tau)),max(0,min(1,.5+(p-wrist).dot(fore)/.12)))
 tag(o,glove)
for o,s,heel,toe in boots:
 way=(toe-heel).normalized()
 up=Vector((0,-way.z,way.y))
 def boot(p):return 1,max(0,min(1,.5+(p.x-heel.x)/.12)),(max(0,min(1,(p-heel).dot(way)/.18+.2)),max(0,min(1,.5+(p-heel).dot(up)/.16)),.5)
 tag(o,boot)
body=[suit,collar]+[o for o,_ in hands]+[t[0] for t in boots]
b.ops.object.select_all(action='DESELECT')
for o in body:o.select_set(True)
b.context.view_layer.objects.active=suit
b.ops.object.join()
suit=b.context.object
suit.name=suit.data.name='Suit'
for f in suit.data.polygons:f.use_smooth=True
pivot=xyz((0,.37315,.15))
suit.data.transform(Matrix.Translation(-pivot)@suit.matrix_world)
suit.matrix_world=Matrix.Translation(pivot)
for s in (-1,1):print('LIMB',s,[[round(x,3) for x in p] for p in limb[s][:6]])
print('SUIT',len(suit.data.polygons))
b.ops.export_scene.gltf(filepath=str(root/'public/career/class0.glb'),export_format='GLB',export_yup=True,export_vertex_color='ACTIVE',export_apply=True)
