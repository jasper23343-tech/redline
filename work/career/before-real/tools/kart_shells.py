"""Kart bodywork, one file per team: front bumper, front panel, number plates and side pods.
blender -b -P tools/kart_shells.py from the game root.
UVs lay each surface out flat at 1000 px a metre on a 2048 x 1024 sheet (see livery in kartKit.ts)."""
import bpy, bmesh
from pathlib import Path
from math import sin, cos, pi, hypot
from mathutils import Vector
root=Path.cwd()/'public/career'
bpy.ops.wm.read_factory_settings(use_empty=True)
mat=bpy.data.materials.new('Body')
W,H=2048,1024
INK=(1960,985)
PAINT=(1960,900)
def smooth(a,b,x):
    t=max(0,min(1,(x-a)/(b-a)))
    return t*t*(3-2*t)
points=[];faces=[];uvs=[]
def grid(rows,uv,ring=False,caps=None):
    """rows of points in game axes (x right, y up, z back); uv(j,i) gives sheet pixels"""
    base=len(points);n=len(rows[0])
    for r in rows:points.extend(r)
    for j in range(len(rows)-1):
        for i in range(n if ring else n-1):
            k=(i+1)%n
            faces.append((base+j*n+i,base+j*n+k,base+(j+1)*n+k,base+(j+1)*n+i))
            uvs.append(uv(j,i,k))
    if caps:
        for j,flip in ((0,0),(len(rows)-1,1)):
            ids=[base+j*n+i for i in range(n)]
            faces.append(tuple(ids[::-1] if flip else ids))
            uvs.append([caps]*n)
def dist(a,b):return (Vector(a)-Vector(b)).length

def bumper(sweep):
    def lip(a):return .913-.088*(a/.54)**2-.066*smooth(.40,.545,a)+sweep*smooth(.118,.285,a)
    def station(x):
        a=abs(x)
        shoulder=smooth(.125,.275,a);tip=smooth(.40,.525,a)
        # the ends turn round toward the tyre
        edge=1-max(0,1-(max(0,a-.488)/.0525)**2)**.5
        return lip(a)-.052*edge,.056+.02*(a/.54)**3+.022*edge,.205-.05*(a/.54)-.078*edge,.176-.086*shoulder+.072*tip-.056*edge
    # depth in metres from the lip, height as a share
    prof=[(.045,0),(.010,.0),(.0015,.035),(0,.075),(.0025,.115),(.010,.145),(.0145,.17),(.0205,.5),(.029,.83),(.0325,.93),(.036,.975),(.0425,1.0)]
    top=[(.10,1.03),(.40,1.05),(.72,1.03),(.92,.96),(1,.86),(1,.40)]
    xs=[-.54+1.08*j/64 for j in range(65)]
    xs=[x for x in xs if abs(x)<.485]+[s*v for s in (-1,1) for v in (.488,.500,.511,.520,.528,.534,.538,.5402)]
    xs.sort()
    rows=[];arc=[0]
    for x in xs:
        f,y,d,h=station(x)
        rows.append([(x,y+h*q,-(f-p)) for p,q in prof]+[(x,y+h*q,-(f-.0425-(d-.0425)*p)) for p,q in top])
    for a,c in zip(rows,rows[1:]):arc.append(arc[-1]+dist(a[3],c[3]))
    half=arc[-1]/2
    n=len(prof)
    def across(j):return 625-(arc[j]-half)*1000
    climb=[]
    for r in rows:
        up=[0]
        for a,c in zip(r[1:],r[2:]):up.append(up[-1]+dist(a,c))
        climb.append([0]+up)
    def uv(j,i,k):
        if i==0 or k==0 or i>=n+3:return [INK]*4
        if i<n-1:return [(across(q),195-1000*climb[q][m]) for q,m in ((j,i),(j,k),(j+1,k),(j+1,i))]
        return [(across(q),398-1000*(climb[q][m]-climb[q][n-1])) for q,m in ((j,i),(j,k),(j+1,k),(j+1,i))]
    grid(rows,uv,True,INK)
    # floating shoulder blades: a second tier with daylight under it
    blade=[(.30,0),(.045,.10),(0,.30),(.004,.52),(.045,.78),(.12,.95),(.24,1.03),(.5,1.10),(.78,1.06),(.96,.92),(1,.72),(.93,.42),(.65,.12)]
    for side in (-1,1):
        rows=[]
        T=[j/26 for j in range(27)]
        for t in T:
            a=.140+t*.386
            foot=smooth(0,.2,t);tip=smooth(.74,1,t)
            f=lip(a)-.046-.022*foot-.02*tip+.02*tip*tip
            y=.170+.040*sin(t*pi)+.026*tip
            h=.026+.012*foot+.006*tip-.018*smooth(.95,1,t)
            d=.115+.048*foot-.03*tip-.012*smooth(.95,1,t)
            rows.append([(side*a,y+h*q,-(f-d*p)) for p,q in blade])
        arc=[0]
        for a,c in zip(rows,rows[1:]):arc.append(arc[-1]+dist(a[3],c[3]))
        climb=[]
        for r in rows:
            up=[0,0]
            for a,c in zip(r[1:],r[2:]):up.append(up[-1]+dist(a,c))
            climb.append(up)
        total=arc[-1]
        def uv(j,i,k):
            if i==0 or k==0 or i>=9:return [INK]*4
            return [((5+(total-arc[q])*1000 if side>0 else 435+arc[q]*1000),1020-1000*climb[q][m]) for q,m in ((j,i),(j,k),(j+1,k),(j+1,i))]
        grid(rows,uv,True,INK)

def panel(waist,crown):
    """Front panel: a flat number field between two creases, the sides folded back, open below."""
    A,B=Vector((0,.252,-.706)),Vector((0,.541,-.402))
    along=(B-A).normalized();out=Vector((0,along.z,-along.y))
    if out.z>0:out=-out
    L=(B-A).length
    stations=[0,.006,.018,.06,.12,.2,.28,.36,.44,.52,.60,.68,.76,.84,.90,.94,.965,.983,.995,1]
    rows=[]
    for t in stations:
        flat=.056+.050*smooth(.22,.62,t)-.006*smooth(.93,1,t)
        wide=.121-waist*sin(min(1,t/.55)*pi)+.034*smooth(.32,.78,t)-.028*smooth(.90,1,t)-.012*(1-smooth(0,.05,t))
        bow=.018*smooth(0,.46,t)-.030*smooth(.91,1,t)**1.4-.010*(1-smooth(0,.06,t))
        ridge=.012*(1-smooth(.30,.56,t))+.001
        fall=.030+.020*smooth(.2,.7,t)
        c=A+along*(L*t)+out*bow
        half=[(0,ridge),(flat*.5,ridge*.45),(flat-.004,.0005),(flat+.004,-.0025),(flat+(wide-flat)*.45,-fall*.36),(wide-.012,-fall*.80),(wide-.003,-fall*.95),(wide,-fall-.006),(wide-.001,-fall-.030)]
        rows.append([tuple(c+Vector((-s*x,0,0))+out*o) for s,x,o in [(-1,x,o) for x,o in half[:0:-1]]+[(1,x,o) for x,o in half]])
    n=len(rows[0]);mid=n//2
    down=[0]
    for a,c in zip(rows[::-1],rows[::-1][1:]):down.append(down[-1]+dist(a[mid],c[mid]))
    down=down[::-1]
    def px(q,m):
        s=sum(dist(rows[q][z],rows[q][z+1]) for z in range(min(m,mid),max(m,mid)))
        return (1660+(1 if m>mid else -1)*s*1000,425+down[q]*1000)
    grid(rows,lambda j,i,k:[px(j,i),px(j,k),px(j+1,k),px(j+1,i)])
    # the back skin sits 4 mm behind and closes the rim
    back=[[tuple(Vector(p)-out*.004) for p in r] for r in rows]
    grid([r[::-1] for r in back],lambda j,i,k:[INK]*4)
    grid([rows[0],back[0]],lambda j,i,k:[PAINT]*4)
    grid([rows[-1],back[-1]],lambda j,i,k:[PAINT]*4)
    for i in (0,n-1):grid([[r[i] for r in rows],[r[i] for r in back]],lambda j,i,k:[PAINT]*4)
    # raised number plate and four screws
    c=A+along*(L*.665)+out*.0187
    w,h=.103,.089
    def block(c,w,h,d,uvbox):
        ring=[]
        for o,k in ((0,1),(d*.7,1),(d,1-.0022/w)):
            ring.append([tuple(c+Vector((-x*w*k,0,0))+along*(y*h*k)+out*o) for x,y in ((-1,-1),(1,-1),(1,1),(-1,1))])
        grid(ring,lambda j,i,k:[INK]*4,True)
        base=len(points);points.extend(ring[-1]);faces.append((base,base+1,base+2,base+3))
        a,b,e,f=uvbox;uvs.append([(a,f),(e,f),(e,b),(a,b)])
    block(c,w,h,.005,(1272,2,1708,388))
    for x in (-1,1):
        for y in (-1,1):
            q=c+Vector((x*.094,0,0))+along*(y*.081)+out*.005
            block(q,.0034,.0034,.002,(1958,980,1966,990))

def pod(side,flare,rise):
    """Flat outer face, crisp upper edge, undercut below, a shallow channel along the top."""
    zs=[-.268,-.264,-.256,-.243,-.222,-.19,-.14,-.08,0,.08,.16,.24,.32,.39,.43,.446,.454,.458]
    rows=[]
    for z in zs:
        t=(z+.268)/.726
        nose=1-smooth(-.268,-.17,z);tail=smooth(.436,.458,z)
        xo=.522+.014*smooth(0,.55,t)+flare*sin(t*pi)-.056*nose**1.7-.010*tail
        xi=.318-.020*sin(t*pi)+.052*nose
        yt=.196+.050*smooth(.05,.75,t)+rise*sin(t*pi*.8)-.050*nose**1.6-.008*tail
        yb=.086-.010*sin(t*pi)+.030*nose**1.5+.004*tail
        w=xo-xi
        dip=.015*smooth(.1,.3,t)*(1-smooth(.82,.99,t))
        r=[(xo-.075,yb-.034),(xo-.034,yb-.030),(xo-.010,yb-.010),(xo-.002,yb+.001),(xo,yb+.008),
           (xo+.0015,yb+(yt-yb)*.5),(xo-.004,yt-.010),(xo-.0065,yt-.0035),(xo-.012,yt+.0005),(xo-.024,yt+.0040),
           (xo-w*.22,yt+.0065),(xo-w*.36,yt+.004-dip*.7),(xo-w*.52,yt+.004-dip),(xo-w*.68,yt+.004-dip*.6),(xo-w*.82,yt+.006),(xi+.010,yt+.002),(xi,yt-.012),
           (xi+.004,yt-.070*(1-.5*nose)),(xi+.03,yt-.074*(1-.5*nose))]
        rows.append([(side*x,y,z) for x,y in r])
    edge=8
    n=len(rows[0])
    off=[]
    for r in rows:
        s=[0]*n
        for i in range(edge+1,n):s[i]=s[i-1]+dist(r[i-1],r[i])
        for i in range(edge-1,-1,-1):s[i]=s[i+1]-dist(r[i+1],r[i])
        off.append(s)
    def px(q,m):
        z=zs[q]
        return ((460-z*1000) if side>0 else 720+(z+.268)*1000+5,615-off[q][m]*1000)
    def uv(j,i,k):
        if i<1 or i>=15:return [INK]*4
        return [px(j,i),px(j,k),px(j+1,k),px(j+1,i)]
    grid(rows,uv)
    # front and rear closing skins, set in the paint colour
    for q in (0,len(rows)-1):
        base=len(points)
        ids=rows[q] if q else rows[q][::-1]
        points.extend(ids);faces.append(tuple(range(base,base+n)));uvs.append([PAINT if q==0 else INK]*n)

def rear():
    """Number board and two printed pads on the rear bumper."""
    def slab(x,y,z,w,h,d,tilt,box):
        def at(a,c,o):return (x+a*w,y+c*h,z+o+a*tilt*w)
        rings=[[at(a,c,0) for a,c in ((-1,-1),(1,-1),(1,1),(-1,1))],[at(a,c,d*.6) for a,c in ((-1,-1),(1,-1),(1,1),(-1,1))],[at(a*.985,c*.97,d) for a,c in ((-1,-1),(1,-1),(1,1),(-1,1))]]
        grid(rings,lambda j,i,k:[INK]*4,True)
        base=len(points);points.extend(rings[-1]);faces.append((base,base+1,base+2,base+3))
        a,b,e,f=box;uvs.append([(a,f),(e,f),(e,b),(a,b)])
    slab(0,.2,.896,.143,.0715,.014,0,(1722,2,2042,162))
    slab(.293,.196,.902,.083,.03,.016,-.14,(1724,170,2040,284))
    slab(-.293,.196,.902,.083,.03,.016,.14,(1724,170,2040,284))

for team,(flare,rise,waist,sweep) in enumerate([(0,.004,.010,0),(.006,-.004,.016,.009),(-.004,.010,.004,-.008),(.004,.002,.013,.006),(-.002,-.006,.008,-.003)]):
    points.clear();faces.clear();uvs.clear()
    bumper(sweep);panel(waist,0);rear()
    for s in (-1,1):pod(s,flare,rise)
    me=bpy.data.meshes.new('AeroShell')
    me.from_pydata([(x,-z,y) for x,y,z in points],[],faces)
    me.materials.append(mat)
    layer=me.uv_layers.new()
    for f,patch in zip(me.polygons,uvs):
        f.use_smooth=len(f.vertices)<=4
        for j,(u,v) in zip(f.loop_indices,patch):layer.data[j].uv=(u/W,1-v/H)
    ob=bpy.data.objects.new('Shell%d'%team,me)
    bpy.context.collection.objects.link(ob)
    # orient every island outward, then let the big faces own the normals so creases stay crisp
    bm=bmesh.new();bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=.00005)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    for e in bm.edges:
        if len(e.link_faces)==2 and e.calc_face_angle()>.9:e.smooth=False
    bm.to_mesh(me);bm.free()
    bpy.ops.object.select_all(action='DESELECT')
    ob.select_set(True);bpy.context.view_layer.objects.active=ob
    m=ob.modifiers.new('n','WEIGHTED_NORMAL');m.keep_sharp=True;m.weight=70
    print('SHELL',team,sum(len(f.vertices)-2 for f in me.polygons))
    bpy.ops.export_scene.gltf(filepath=str(root/f'karts/{team}.glb'),use_selection=True,export_format='GLB',export_yup=True,export_apply=True)
