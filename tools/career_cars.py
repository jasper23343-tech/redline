"""Blender 5.2. Formula assets. Run from redline root."""
import bpy as b, math
from pathlib import Path
from mathutils import Vector
root = Path.cwd()

def material(name, rough=.38, metal=.28):
    m=b.data.materials.new(name)
    m.roughness=rough
    m.metallic=metal
    m.diffuse_color=(1,1,1,1)
    return m

def mesh(name,v,f,m,colors=None,smooth=True):
    data=b.data.meshes.new(name)
    data.from_pydata(v,[],f)
    data.update()
    ob=b.data.objects.new(name,data)
    b.context.collection.objects.link(ob)
    data.materials.append(m)
    if smooth:
        for p in data.polygons: p.use_smooth=True
    if colors:
        col=data.color_attributes.new('Color','BYTE_COLOR','POINT')
        for c,rgb in zip(col.data,colors): c.color_srgb=(*[x/255 for x in rgb],1)
    return ob

def wheel(side,front,y,x,r,width):
    n=28
    v=[];f=[];colors=[]
    rubber=(40,40,44); rim=(64,67,75); hub=(172,172,175); stripe=(251,191,54)
    # Lathed tyre shoulders, compound stripe, stepped rim and centre lock.
    for j,(a,q,c) in enumerate([(-1,.01,rim),(-1,.86,rubber),(-.96,.964,rubber),(-.79,1,rubber),(.79,1,rubber),(.96,.964,rubber),(1,.895,rubber),(1,.867,stripe),(1,.842,stripe),(1,.812,rubber),(1,.65,rubber),(1,.629,hub),(.95,.594,rim),(.87,.54,rim),(.86,.19,rim),(.98,.14,hub),(1,.1,stripe),(1,.01,rim)]):
        for i in range(n):
            t=math.tau*i/n
            v.append((side*width*.5*a,r*q*math.cos(t),r*q*math.sin(t)))
            colors.append(c)
            if j:
                z=j*n+i
                nxt=j*n+(i+1)%n
                f.append((z-n,nxt-n,nxt,z)[::side])
    o=mesh('wheel_'+('F' if front else 'R')+('L' if side<0 else 'R'),v,f,slick,colors)
    o.location=(side*x,y,r)
def body(rows,m,x=0,power=.61,n=12):
    v=[];f=[]
    def shape(t): return math.copysign(abs(t)**power,t)
    for j,(y,w,z,h) in enumerate(rows):
        for i in range(n):
            t=i*math.tau/n
            v.append((x+w*shape(math.cos(t)),y,z+h*shape(math.sin(t))))
            if j:
                a=j*n+i
                c=j*n+(i+1)%n
                f.append((a-n,a,c,c-n))
    f.extend([tuple(range(n)),tuple(reversed(range(len(v)-n,len(v))))])
    mesh('part',v,f,m)

def legacy_rod(a,c,r,m):
    a=Vector(a);c=Vector(c);d=c-a
    b.ops.mesh.primitive_cylinder_add(vertices=8,radius=r,depth=d.length,location=(a+c)/2)
    ob=b.context.object;ob.rotation_euler=d.to_track_quat('Z','Y').to_euler();ob.data.materials.append(m)

def driver():
    for z,dy,w,h,m in [( .85,0,.17,.174,white),(.864,.04,.178,.066,visor),(.956,0,.145,.082,gold)]:
        b.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=8,location=(0,-.09+dy+(.33 if k==4 else 0),z+(.07 if k==4 else 0)))
        ob=b.context.object;ob.scale=(w,w+.012,h);ob.data.materials.append(m)
        for p in ob.data.polygons:p.use_smooth=True

def chassis(k):
    F=1.24+.104*k;R=-1.22-.092*k;w=.72+.063*k
    body([(R-.31,.61,.16,.03),(R+.3,w*.9,.096,.026),(.74,w*.93,.096,.026),(F-.4,.42,.096,.023)],carbon)
    body([(R-.24,.15,.36,.145),(R+.25,.25,.38,.2),(-.58,.409,.425,.289),(.26,.375,.416,.265),(.68,.319,.434,.247),(F,.165,.373,.112),(F+.49,.117,.224,.089),(F+.667,.069,.173,.04)],paint)
    body([(R+.02,.042,.538,.064),(-.84,.123,.644,.208),(-.58,.202,.773,.262),(-.36,.159,.834,.211)],paint)
    body([(-.37,.142,.939,.092),(-.334,.128,.941,.079)],carbon)
    body([(-.37,.18,.69,.058),(-.18,.307,.701,.09),(.18,.295,.703,.069),(.39,.155,.677,.036)],carbon)
    body([(R-.42,.061,.479,.055),(R+.12,.078,.479,.067)],carbon)
    body([(R-.43,.067,.303,.072),(R-.35,.069,.303,.071)],red)
    for s in (-1,1):
        for front,y in [(True,F),(False,R)]:
            wheel(s,front,y,.661+.035*k,.29+k*.017,(.22 if front else .26)+.023*k)
            for a in [-.32,.32]:
                for z in [.19,.45]:
                    legacy_rod((s*.15,y+a,z),(s*.72,y,.31),.019,carbon)
            legacy_rod((s*.21,y,.47),(.689*s,y,.232),.02,carbon)
        x=s*(.48+.026*k)
        body([(R+.26,.079,.192,.057),(-.86,.184,.266,.111),(-.45,.249,.339,.142),(.16,.267,.438,.166),(.49,.24,.465,.158),(.621,.17,.471,.103)],paint,x)
        body([(.605,.157,.469,.084),(.636,.138,.471,.074)],carbon,x)
        body([(-.62,.02,.471,.01),(-.26,.045,.534,.014),(.21,.055,.604,.012),(.51,.047,.618,.01)],white,x)
        for i in range(k+1):
            y=-.13-i*.087
            body([(y,.099,.565-.031*i,.011),(y+.034,.105,.578-.031*i,.012)],carbon,x)
        body([(F+.22,.009,.18,.06),(F+.34,.02,.21,.134),(F+.67,.024,.17,.1),(F+.74,.016,.15,.065)],paint,s*w)
        body([(R-.525,.012,.77,.193),(R-.417,.02,.76,.231),(R-.1,.018,.734,.183),(R-.04,.012,.701,.098)],paint,s*w*.73)
        legacy_rod((.18*s,R+.16,.371),(.104*s,R-.31,.788),.027,carbon)
        legacy_rod((s*.29,.31,.629),(s*.476,.26,.752),.015,carbon)
        body([(.209,.078,.756,.042),(.279,.096,.754,.045),(.338,.051,.749,.031)],paint,s*.476)
        halo=[(s*.31,-.36,.731),(s*.288,.081,.923),(s*.218,.266,.957),(s*.125,.345,.96),(0,.373,.96)]
        for a,c in zip(halo,halo[1:]):legacy_rod(a,c,.026,carbon)
    legacy_rod((0,.373,.959),(0,.47,.652),.024,carbon)
    for i in range(k+1):
        y=F+.61-i*.085;z=.119+i*.044
        body([(y-.1,w*.99,z+.03,.009),(y,w,z,.024),(y+.123,w*.984,z-.013,.009)],paint if i==k else carbon)
    for i in range(2+(k>=3)):
        y=R-.213-i*.104;z=.756+.081*i
        body([(y-.111,w*.73,z+.065,.012),(y,w*.73,z,.037),(y+.101,w*.73,z-.022,.012)],paint if i else carbon)
    for j in range(-3,4):
        body([(R-.369,.009,.138,.099),(R+.26,.009,.106,.059)],carbon,j*.166)
    driver()
def licensed(k):
    from mathutils import Matrix
    import urllib.request
    source='088/a11b00033ce344aba75918fea71b1863'
    file=root/'work/career/f10.glb'
    file.parent.mkdir(parents=True,exist_ok=True)
    if not file.exists():
        urllib.request.urlretrieve('https://huggingface.co/datasets/allenai/objaverse/resolve/main/glbs/000-'+source+'.glb',file)
    b.ops.import_scene.gltf(filepath=str(file),import_shading='NORMALS')
    keep=[]
    for o in list(b.context.scene.objects):
        if o.type!='MESH':continue
        name=o.data.materials[0].name
        if name not in ['chassis_mat','wing_mat']:continue
        mat=Matrix.Diagonal((-.306,-.306,.306,1.0))
        mat.translation=(0,0,.519)
        finish=paint if name=='chassis_mat' else carbon
        keep.append((o,mat,finish))
    assert len(keep)==2
    for o,mat,finish in keep:
        o.parent=None
        o.matrix_world=Matrix.Identity(4)
        o.data.transform(mat)
        o.data.materials.clear()
        o.data.materials.append(finish)
    for o in list(b.context.scene.objects):
        if o not in [x[0] for x in keep]:b.data.objects.remove(o,do_unlink=True)
    b.context.view_layer.update()
    for o,_,_ in keep:
        print('BOUNDS',o.name,[round(x,3) for x in o.dimensions])
    for s in [-1,1]:
        wheel(s,True,1.34,.827,.322,.269)
        wheel(s,False,-1.347,.812,.332,.318)
    driver()
"""Modelling helpers. Input points in game coordinates, lengths in metres."""
import bpy as b, bmesh, math
from mathutils import Vector,Matrix
from math import cos,sin,tau
def xyz(p):return Vector((p[0],-p[2],p[1]))
def raw(v,f,m,sub=0,edge=0):
    me=b.data.meshes.new('surface')
    me.from_pydata([xyz(p) for p in v],[],f)
    bm=bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bm.to_mesh(me)
    bm.free()
    me.update()
    ob=b.data.objects.new('part',me)
    b.context.collection.objects.link(ob)
    me.materials.append(b.data.materials[m] if isinstance(m,str) else m)
    for p in me.polygons:p.use_smooth=len(p.vertices)<=4
    if sub:
        mod=ob.modifiers.new('surface','SUBSURF')
        mod.levels=sub
    if edge:
        mod=ob.modifiers.new('fillet','BEVEL')
        mod.width=edge
        mod.segments=3
        ob.modifiers.new('normals','WEIGHTED_NORMAL')
    return ob

def skin(rows,m,sub=0,edge=0):
    n=len(rows[0])
    v=sum(rows,[])
    f=[tuple(range(n)),tuple(range(len(v)-n,len(v)))]
    for j in range(0,len(v)-n,n):
        for i in range(n):
            a=j+i
            d=j+(i+1)%n
            f.append((a,d,d+n,a+n))
    return raw(v,f,m,sub,edge)

def box(c,d,m,e=.006,tilt=0):
    rot=Matrix.Rotation(tilt,3,'X')
    return skin([[Vector(c)+rot@Vector((i*d[0]/2,j*d[1]/2,k*d[2]/2)) for i,j in ((1,1),(-1,1),(-1,-1),(1,-1))] for k in (-1,1)],m,edge=e)

def tube(path,r,m,n=10,sub=0):
    pts=list(map(Vector,path))
    rows=[]
    u=None
    for i,p in enumerate(pts):
        t=(pts[min(i+1,len(pts)-1)]-pts[max(0,i-1)]).normalized()
        if u is None:u=t.orthogonal()
        v=t.cross(u).normalized()
        u=v.cross(t)
        radius=r[i] if isinstance(r,(list,tuple)) else r
        rows.append([p+radius*(cos(tau*k/n)*u+sin(tau*k/n)*v) for k in range(n)])
    return skin(rows,m,sub)
def rod(a,d,r,m,n=10):return tube([a,d],r,m,n)
def loft(rows,m,axis=2,power=.55,n=12,sub=1):
    # station, centre across, centre high, half width, half depth
    def q(x):return math.copysign(abs(x)**power,x)
    rings=[]
    for z,x,y,w,h in rows:
        ring=[]
        for i in range(n):
            a=x+w*q(cos(tau*i/n))
            d=y+h*q(sin(tau*i/n))
            ring.append([(z,d,a),(a,z,d),(a,d,z)][axis])
        rings.append(ring)
    return skin(rings,m,sub)
def turn(profile,s,m,n=36):
    rows=[[(x*s,r*cos(tau*i/n),r*sin(tau*i/n)) for i in range(n)] for x,r in profile]
    count=len(rows)*n
    return raw(sum(rows,[]),[(a,j+(i+1)%n,(j+(i+1)%n+n)%count,(a+n)%count) for j in range(0,count,n) for i in range(n) for a in [j+i]],m)
def join(group,name,pivot=(0,0,0),local=False):
    b.ops.object.select_all(action='DESELECT')
    for o in group:o.select_set(True)
    b.context.view_layer.objects.active=group[0]
    b.ops.object.convert(target='MESH')
    b.ops.object.join()
    o=b.context.object
    o.name=name
    o.data.name='hub' if name.startswith('wheel_') else name
    p=xyz(pivot)
    o.data.transform((Matrix.Identity(4) if local else Matrix.Translation(-p))@o.matrix_world)
    o.matrix_world=Matrix.Translation(p)
    print('BUILT',name,sum(len(f.vertices)-2 for f in o.data.polygons))
    return o
def parts():return [o for o in b.context.scene.objects if o.name.startswith('part')]

def premier():
    import sys
    g=sys.modules[__name__]
    from math import tau,cos,sin
    P,C,W,G,V=paint,carbon,white,gold,visor
    fixed=material('Fixed')
    metal=material('Titanium')
    colours={C:(28,31,37),W:(242,241,226),G:(255,179,22),V:(22,52,74),red:(255,18,4),P:(255,255,255),metal:(132,139,147)}
    def bake(name,pivot=(0,0,0)):
        ob=g.join(g.parts(),name,pivot)
        data=ob.data
        col=data.color_attributes.new('Color','BYTE_COLOR','CORNER')
        ids=[]
        for face in data.polygons:
            m=data.materials[face.material_index]
            ids.append(int(m==P))
            rgba=tuple(x/255 for x in colours[m])+(1,)
            for i in face.loop_indices:col.data[i].color_srgb=rgba
        data.materials.clear()
        data.materials.append(fixed)
        data.materials.append(P)
        for face,idx in zip(data.polygons,ids):face.material_index=idx
    def hull(rows,m=P,p=.55,sub=1,n=12):
        g.loft([(z,0,y,w,h) for z,w,y,h in rows],m,2,p,n,sub)
    def tyre(s,front):
        w=.14 if front else .1875
        r=.356 if front else .359
        rubber=(35,35,39)
        rim=(57,60,67)
        face=(37,40,46)
        line=(238,177,39)
        alloy=(165,172,177)
        profile=[(-1,.012,rim),(-1,.23,rim),(-1,.286,rubber),(-.975,.33,rubber),(-.91,r-.007,rubber),(-.80,r,rubber),(.80,r,rubber),(.91,r-.007,rubber),(.975,.33,rubber),(1,.31,rubber),(1,.298,rubber),(1,.297,line),(1,.29,line),(1,.289,rubber),(1,.244,rubber),(.99,.231,alloy),(.978,.222,rim),(.944,.212,face),(.951,.086,face),(.966,.071,rim),(.99,.061,alloy),(1,.042,rim),(1,.032,line),(.94,.024,rim),(.94,.012,rim)]
        n=36
        ob=g.turn([(w*a,d) for a,d,_ in profile],s,slick,n)
        ob.name='wheel_'+('F' if front else 'R')+('L' if s<0 else 'R')
        ob.data.name=ob.name
        ob.location=g.xyz((s*(.95-w),r,-1.7 if front else 1.7))
        col=ob.data.color_attributes.new('Color','BYTE_COLOR','POINT')
        for j,c in enumerate(col.data):c.color_srgb=tuple(x/255 for x in profile[j//n][2])+(1,)
    for s in (-1,1):
        tyre(s,True)
        tyre(s,False)
    # Keel, monocoque, roll hoop intake, tapering engine cowling and fin.
    hull([(-2.45,.066,.151,.049),(-2.427,.099,.167,.078),(-2.29,.108,.206,.096),(-1.87,.139,.339,.111),(-1.47,.184,.399,.153),(-1.14,.248,.412,.214),(-.76,.311,.398,.274),(-.35,.364,.38,.287),(.22,.372,.39,.298),(.58,.333,.404,.275),(1.18,.211,.343,.223),(1.64,.149,.324,.158),(2.07,.095,.333,.093),(2.18,.061,.344,.077)],P,.62,2)
    hull([(.203,.079,.67,.095),(.234,.154,.764,.244),(.317,.193,.775,.284),(.47,.21,.738,.305),(.751,.189,.631,.291),(1.23,.126,.522,.192),(1.65,.088,.482,.103),(1.894,.062,.478,.056)],P,.81,1)
    hull([(.187,.096,.934,.062),(.199,.134,.932,.089),(.273,.146,.938,.102),(.353,.125,.932,.077)],C,.76)
    hull([(.302,.012,.96,.074),(.405,.014,.939,.106),(.88,.012,.786,.171),(1.47,.01,.674,.143),(1.628,.009,.649,.122),(1.653,.007,.633,.115)],P,.32)
    g.box((0,1.078,.336),(.22,.046,.073),G,.018)
    g.rod((0,1,.336),(0,1.07,.336),.027,C)
    hull([(-.658,.114,.632,.027),(-.52,.234,.651,.05),(-.23,.291,.661,.071),(.129,.293,.68,.079),(.318,.22,.695,.055)],C)
    for y,z,w,h,m in [(.795,-.036,.155,.166,W),(.817,-.086,.159,.064,V),(.906,-.035,.129,.072,G)]:
        b.ops.mesh.primitive_uv_sphere_add(segments=20,ring_count=10,location=g.xyz((0,y,z)))
        o=b.context.object
        o.name='part'
        o.scale=(w,w+.018,h)
        o.data.materials.append(m)
        for f in o.data.polygons:f.use_smooth=True
    g.tube([(0,.652,-.691),(0,.745,-.62),(0,.966,-.5)],.024,C,10,1)
    hull([(-1.13,.28,.098,.024),(-1.024,.774,.098,.03),(-.92,.803,.098,.029),(.43,.799,.091,.031),(1.19,.726,.09,.029),(1.326,.532,.089,.027),(1.79,.509,.114,.025),(2.123,.511,.202,.021),(2.163,.506,.218,.017)],C,.24)
    for s in (-1,1):
        g.tube([(s*.274,.672,.252),(s*.298,.789,.149),(s*.283,.912,-.113),(s*.229,.956,-.342),(s*.134,.966,-.472),(0,.966,-.504),(-s*.012,.966,-.504)],.028,C,10,1)
        g.rod((s*.269,.582,-.532),(s*.498,.732,-.481),.014,C)
        g.rod((s*.376,.55,-.462),(s*.484,.704,-.48),.009,C)
        g.loft([(-.554,s*.513,.74,.072,.032),(-.515,s*.513,.74,.107,.046),(-.452,s*.513,.739,.102,.045),(-.443,s*.513,.74,.094,.039)],P)
        g.box((s*.513,.74,-.446),(.167,.056,.012),V,.005)
        # Downwash surface with a high intake shelf and deeply scalloped lower flank.
        def ring(z,inner,outer,bottom,top):
            return [(s*(inner+u*(outer-inner)),bottom+t*(top-bottom),z) for u,t in
                    [(0,0),(.37,0),(.5,.089),(.61,.42),(.9,.57),(1,.69),(1,.93),(.907,1),(.6,.97),(.21,1.09),(0,1),(-.05,.51)]]
        g.skin([ring(*r) for r in [(-.59,.283,.645,.45,.556),(-.574,.266,.709,.412,.586),(-.473,.241,.762,.241,.606),(-.244,.208,.779,.148,.61),(.074,.184,.764,.138,.588),(.441,.155,.704,.128,.494),(.822,.135,.593,.114,.322),(1.093,.118,.431,.109,.22),(1.394,.097,.277,.115,.169),(1.554,.088,.181,.123,.144)]],P,2)
        g.loft([(-.602,s*.498,.509,.144,.036),(-.593,s*.498,.508,.19,.048),(-.545,s*.498,.508,.185,.047),(-.503,s*.498,.51,.144,.035)],C,2,.47)
        g.loft([(-1.047,s*.768,.16,.02,.057),(-1.01,s*.793,.216,.013,.147),(-.94,s*.8,.207,.012,.142),(-.693,s*.8,.151,.011,.074),(-.522,s*.796,.134,.01,.036)],C)
        g.loft([(-.953,s*.78,.119,.024,.02),(-.674,s*.794,.117,.027,.027),(.735,s*.782,.105,.024,.022),(1.205,s*.706,.094,.019,.015)],C)
        for z in (-1.7,1.7):
            front=z<0
            x=.71 if front else .613
            for y in (.228,.461):
                for a in (-.282,.294):
                    g.rod((s*.055,((.279 if y<.3 else .365) if a<0 else y) if front else (.291 if y<.3 else .385),z+a),(s*x,y-.024,z),.017,C)
            g.rod((s*.071,.414,z+.119),(s*x,.214,z),.021,C)
            g.rod((s*.073,.319,z-.103),(s*x,.326,z-.074),.011,C)
            g.rod((s*(x-.083),.355,z),(s*x,.355,z),.135,C,24)
        for j in range(1,5):
            g.loft([(1.57,s*.117*j,.093,.007,.024),(1.849,s*.117*j,.105,.007,.052),(2.144,s*.117*j,.142,.007,.093),(2.162,s*.117*j,.144,.006,.091)],C,n=8)
        for j in range(5):
            z=.005+j*.071
            y=.588-.159*z-.14*z*z
            g.loft([(z,s*.445,y,.104,.006),(z+.015,s*.445,y+.007,.122,.009),(z+.038,s*.445,y,.116,.005)],C,2,.6,8)
    # Central wing support, rain light and tailpipe.
    g.tube([(0,.327,1.81),(0,.593,1.885),(0,.746,1.94),(0,.769,2.127)],.038,C,12,1)
    g.rod((0,.488,1.68),(0,.488,2.141),.068,metal,32)
    g.rod((0,.488,2.14),(0,.488,2.145),.059,C,32)
    g.rod((0,.488,2.145),(0,.488,2.148),.046,V,24)
    g.box((0,.333,2.142),(.152,.166,.128),C,.022)
    g.box((0,.335,2.208),(.097,.124,.012),red,.005)
    for i in range(-2,3):
        g.rod((-.048,.335+i*.021,2.214),(.048,.335+i*.021,2.214),.002,C,6)
    for s in (-1,1):
        g.rod((s*.052,.309,1.7),(s*.63,.357,1.7),.025,metal,12)


    # Wing sections are closed airfoils. Each pair pivots as a rigid assembly.
    def foil(a,d,z,y,chord,rise,t,m):
        profile=[(0,0),(.035,.64),(.19,1),(.49,.82),(.84,.42),(1,.11),(1,-.12),(.8,-.41),(.44,-.86),(.15,-.91),(.026,-.45)]
        g.skin([[(x,y+rise*(.73*u+.27*u*u)+v*t,z+chord*u) for u,v in profile] for x in (a,a+.009,d-.009,d)],m,1)
    foil(-.848,.848,-2.549,.091,.226,.045,.028,C)
    foil(-.56,.56,1.96,.752,.221,.069,.036,C)
    for s in (-1,1):
        g.loft([(-2.55,s*.841,.11,.01,.051),(-2.514,s*.841,.129,.014,.089),(-2.39,s*.841,.152,.013,.116),(-2.142,s*.841,.197,.012,.151),(-2.086,s*.841,.207,.011,.144),(-2.074,s*.841,.224,.008,.109)],P,2,.31)
        g.loft([(1.955,s*.553,.765, .009,.034),(1.992,s*.553,.803,.014,.092),(2.131,s*.553,.86,.014,.149),(2.294,s*.553,.925,.013,.167),(2.45,s*.553,.952,.012,.139),(2.474,s*.553,.98,.009,.1)],P,2,.32)
        for x,y,z in [(.843,.163,-2.346),(.557,.852,2.159)]:
            g.rod((s*(x-.036),y,z),(s*(x+.019),y,z),.017,metal,16)
    bake('Chassis')
    for a,d in [(-.819,-.145),(.145,.819)]:
        foil(a,d,-2.346,.163,.108,.067,.014,C)
        foil(a,d,-2.251,.242,.095,.075,.012,P)
        for x in (a+.042,d-.042):
            g.rod((x,.215,-2.255),(x,.258,-2.231),.006,C,8)
    bake('flap_front',(0,.163,-2.346))
    foil(-.533,.533,2.159,.852,.115,.083,.018,C)
    foil(-.533,.533,2.26,.951,.101,.117,.015,P)
    for x in (-.487,.487):
        g.rod((x,.921,2.251),(x,.974,2.286),.008,C,8)
    bake('flap_rear',(0,.852,2.159))
    b.ops.export_scene.gltf(filepath=str(root/'public/career/class4.glb'),export_format='GLB',export_yup=True,export_vertex_color='ACTIVE')


if __name__=='__main__':
    for k in range(1,5):
        if '--f1-only' in __import__('sys').argv and k!=4: continue
        b.ops.wm.read_factory_settings(use_empty=True)
        paint=material('Team')
        slick=material('Slick')
        carbon=material('Composite')
        carbon.diffuse_color=(.009,.011,.014,1)
        white=material('Ivory')
        gold=material('Gold')
        red=material('RearLamp')
        red.diffuse_color=(1,.01,.001,1)
        visor=material('Glass',.175,.72)
        if k==4:
            premier()
            continue
        licensed(k) if k==2 else chassis(k)
        b.ops.object.select_all(action='DESELECT')
        for o in list(b.context.scene.objects):
            if o.type!='MESH' or 'wheel' in o.name:continue
            b.context.view_layer.objects.active=o
            o.select_set(True)
        b.ops.object.join()
        ob=b.context.object
        ob.name='Chassis'
        b.ops.object.transform_apply(location=True,rotation=True,scale=True)
        # Bake fixed colours per face corner. Only the team panel needs a runtime material swap.
        data=ob.data
        for uv in list(data.uv_layers):data.uv_layers.remove(uv)
        for attr in list(data.color_attributes):data.color_attributes.remove(attr)
        attr=data.color_attributes.new('Color','BYTE_COLOR','CORNER')
        colors={carbon:(31,33,39),gold:(255,182,27),white:(246,239,211),red:(255,21,8),visor:(17,51,74),paint:(255,255,255)}
        ids=[]
        for face in data.polygons:
            m=data.materials[face.material_index]
            ids.append(int(m==paint))
            c=(*[x/255 for x in colors[m]],1)
            for i in face.loop_indices:attr.data[i].color_srgb=c
        data.materials.clear()
        data.materials.append(material('Fixed'))
        data.materials.append(paint)
        for face,idx in zip(data.polygons,ids):face.material_index=idx
        b.ops.export_scene.gltf(filepath=str(root/f'public/career/class{k}.glb'),export_format='GLB',export_yup=True,export_vertex_color='ACTIVE')

