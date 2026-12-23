"""blender -b --disable-autoexec -P owner.py -- <2|3> <repo root>   The owner's Formula-White at Dallara F3 size (2) and F2-Blue at Dallara F2 size (3), clean for liveries. Writes work/career/models/<f3|f2>/source.glb"""
import bpy as b,bmesh,sys,math
from pathlib import Path
from mathutils import Vector
root=Path(sys.argv[-1]).resolve();sys.dont_write_bytecode=True;k2=sys.argv[-2]=='2'
sys.path[:0]=[str(root/'tools'),str(root/'work/career/junior')]
import career_cars as g,common
b.ops.wm.read_factory_settings(use_empty=True)
b.ops.import_scene.gltf(filepath=str(root/'work/career/downloads/models'/('formula-white-user/Formula-White.glb' if k2 else 'f2-blue-user/F2-Blue.glb')))
P=g.material('Team');slick=g.material('Slick');C=g.material('Composite');W=g.material('Ivory');G=g.material('Gold');red=g.material('RearLamp');V=g.material('Glass');metal=g.material('Titanium');fixed=g.material('Fixed');dark=g.material('Hole');suit=g.material('Suit');belt=g.material('Belt')
colours={C:(28,31,37),W:(246,239,211),G:(255,182,27),V:(17,51,74),red:(255,18,4),P:(255,255,255),metal:(132,139,147),dark:(11,12,15),suit:(26,28,34),belt:(150,24,30)}
F,R=(-1.44,1.44) if k2 else (-1.45,1.685)
def lerp(v,k):
    for (a,c),(d,e) in zip(k,k[1:]):
        if v<=d or (d,e)==k[-1]:return c+(v-a)*(e-c)/(d-a)
Z=[(-2.592,-2.585),(-1.553,F),(-.85,-.68),(-.53,-.385),(-.036,.085),(.28,.375),(1.553,R),(2.452,2.36)] if k2 else [(-2.718,-2.76),(-1.553,F),(-.85,-.60),(-.53,-.395),(-.036,.085),(.28,.36),(1.553,R),(2.284,2.45)]
Y=[(0,0),(.114,.098),(.79,.727),(1.02,1.035),(1.14,1.125)] if k2 else [(0,.01),(.089,.085),(.79,.735),(1.02,1.02),(1.14,1.13)]
YH=[(0,0),(.726,.668),(.918,.952),(1.14,1.17)]
YW=[(0,0),(.44,.42),(1.05,1.02)] if k2 else [(0,0),(1.04,1.03)]
def move(p,how):
    x,y,z=p.x*.985,p.z,-p.y
    z=lerp(z,Z);y=lerp(y,{'halo':YH,'wing':YW}.get(how,Y))
    return Vector((x,-z,y))
def split(o):
    bm=bmesh.new();bm.from_mesh(o.data);bm.transform(o.matrix_world);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=2e-5);bm.verts.index_update();seen=set()
    for v in bm.verts:
        if v in seen:continue
        st=[v];seen.add(v);c=[]
        while st:
            x=st.pop();c.append(x)
            for e in x.link_edges:
                y=e.other_vert(x)
                if y not in seen:seen.add(y);st.append(y)
        fs=list({f for x in c for f in x.link_faces});at={x:i for i,x in enumerate(c)}
        yield [x.co.copy() for x in c],[[at[x] for x in f.verts] for f in fs]
    bm.free()
src=[o for o in b.context.scene.objects if o.type=='MESH' and o.name.startswith('Body')];todo=[]
for o in src:
    for pts,fs in split(o):todo.append((o.name[5:],pts,fs))
for o in list(b.context.scene.objects):b.data.objects.remove(o,do_unlink=True)
flap=[];kept=0
for mat,pts,fs in todo:
    t=sum(len(f)-2 for f in fs);lo=[min(q) for q in zip(*[(abs(p.x),p.z,-p.y) for p in pts])];hi=[max(q) for q in zip(*[(abs(p.x),p.z,-p.y) for p in pts])]
    how='body';m=None
    axle=(-2.0<lo[2] and hi[2]<-1.05) or (1.12<lo[2] and hi[2]<1.8)
    if mat=='Azure lacquer' or (k2 and mat=='Ceramic white'):
        if t in (4992,196):continue
        m=P
    elif mat=='Carbon composite':
        if t in (1372,2400,196):continue                       # visor seals, gloves, mirror stalks
        if axle and hi[0]>.55 and lo[1]>.18 and t<120:continue # suspension, rebuilt below
        m=C
    elif mat=='Intake shadow':
        if t<=36 or (t==44 and hi[0]<.01) or (t==40 and False):continue
        m=dark
        if hi[1]<.37 and lo[2]>2:how='body'
    elif mat=='Gunmetal':
        if t<90:continue
        m=metal if t==92 or hi[0]<.07 else C
    elif mat=='Machined aluminium':
        if t==137 or axle or t==36:continue
        m=metal
    elif mat.startswith('Visor'):
        if t>500:continue
        m=dark
    else:continue                                             # skid plank, lamps and hairline gaps
    if lo[2]>1.55 and hi[1]>.4 and mat!='Intake shadow' and not(mat=='Carbon composite' and hi[1]<.4):how='wing'
    if t==8704 or t==2592 or (lo[2]>-.9 and hi[2]<-.7 and lo[1]>.71 and t==188):how='halo'
    q=[move(p,how) for p in pts]
    if t==188 and lo[0]>.3 and lo[1]>.7:  # mirrors stand where the cockpit view puts them
        sg=1 if pts[0].x>0 else -1;c=sum(q,Vector())/len(q);glass=mat=='Gunmetal';m=V if glass else P
        q=[p-c+(Vector((sg*.43,.3-(.0 if glass else -.028),.705)) if k2 else Vector((sg*.476,.207-(.0 if glass else -.028),.753))) for p in q]
    me=b.data.meshes.new('surface');me.from_pydata(q,[],fs);bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(me);bm.free()
    o=b.data.objects.new('part',me);b.context.collection.objects.link(o);me.materials.append(m)
    for p in me.polygons:p.use_smooth=True
    k=.16 if t>8000 else .19 if t>4500 else .22 if t>2000 else .30 if t>900 else .48 if t>500 else .6 if t>300 else .55 if t in (188,252) else 1
    if mat=='Azure lacquer' and t in (2432,1276):k=.34
    if k<1:common.thin(o,k*(.95 if k2 else .87))
    if k2 and lo[2]>-.40 and hi[2]<-.30 and hi[0]<.2 and .5<lo[1]<.7:o.name='wheelpart'
    if (t==748 and lo[1]>.85) or (t==1276 and lo[1]>.8):o.name='flap';flap.append(o)
def bake(name,pivot=(0,0,0),group=None):
    ob=g.join(group or g.parts(),name,pivot);d=ob.data
    col=d.color_attributes.new('Color','BYTE_COLOR','CORNER');ids=[]
    for f in d.polygons:
        m=d.materials[f.material_index];ids.append(int(m==P));c=tuple(x/255 for x in colours[m])+(1,)
        for i in f.loop_indices:col.data[i].color_srgb=c
    d.materials.clear();d.materials.append(fixed);d.materials.append(P)
    for f,i in zip(d.polygons,ids):f.material_index=i
    d.set_sharp_from_angle(angle=math.radians(36))
for s in (-1,1):
    for front in (True,False):
        if k2:common.tyre(g,slick,s,front,F if front else R,.31 if front else .33,.133 if front else .165,12,(74,78,85),(48,51,57),.62,.7)
        else:common.tyre(g,slick,s,front,F if front else R,.343,.1525 if front else .1825,10,(176,180,185),(120,124,130),.75,.8)
    for front in (True,False):
        z=F if front else R;x=(.735 if front else .665) if k2 else (.71 if front else .64);hub=(.31 if front else .33) if k2 else .343;a=.165 if front else .11
        for dz in (-.27,.24):
            g.rod((s*a,.235 if front else .215,z+dz),(s*x,hub-.135,z),.0125,C,8);g.rod((s*a,.445 if front else .385,z+dz),(s*x,hub+.10,z),.0125,C,8)
        g.rod((s*a,.49 if front else .21,z+.05),(s*x,hub-(.11 if front else -.08),z),.0135,C,8);g.rod((s*a,hub+.01,z-.10),(s*x,hub,z-.09),.009,C,8)
        g.rod((s*(x-.11),hub,z),(s*(x+.03),hub,z),.115,C,18);g.box((s*(x-.09),hub-.01,z+(-.11 if front else -.13)),(.06,.15,.11),C,.02)
    if k2:g.tube([(s*.43,.68,-.325),(s*.40,.635,-.335),(s*.24,.62,-.34)],.009,C,8)
    else:
        g.tube([(s*.476,.728,-.235),(s*.45,.672,-.25),(s*.28,.64,-.27)],.009,C,8)
        for y0,z0 in ((.30,-.50),(.17,-.44)):g.rod((s*.20,y0+.02,z0+.06),(s*.665,y0-.03,z0),.010,C,8)  # the plates ahead of the sidepods hang on these
    g.rod((s*.05,.33,R),(s*.60,.343,R),.02,metal,10)
common.driver(b,g,.80,.085,(W,V,G,suit,belt),(0,.665,-.235))
back=lerp(2.08,Z)+.006;g.box((0,.30 if k2 else .29,back),(.092,.125,.012),red,.004);print('LAMP lens',back+.006)
b.context.view_layer.update()
ends=[max(-(o.matrix_world@v.co).y for v in o.data.vertices) for o in g.parts() if o.data.materials[0]==C]
if k2:
    hubs=[o for o in b.context.scene.objects if o.name.startswith('wheelpart')];bake('Steering',(0,.61,-.30),hubs)
bake('Chassis')
lo=min((-(v.co.y),v.co.z) for o in flap for v in o.data.vertices);print('FLAP edge',lo)
bake('flap_rear',(0,lo[1]+.008,lo[0]+.008),flap)
b.ops.export_scene.gltf(filepath=str(root/'work/career/models'/('f3' if k2 else 'f2')/'source.glb'),export_format='GLB',export_yup=True,export_vertex_color='ACTIVE',export_apply=True)
tot=0
for o in b.context.scene.objects:
    if o.type=='MESH':
        t=sum(len(p.vertices)-2 for p in o.data.polygons);tot+=t;q=[o.matrix_world@v.co for v in o.data.vertices];print('NODE',o.name,t,[(round(min(p[i] for p in q),3),round(max(p[i] for p in q),3)) for i in range(3)])
print('TOTAL',tot)
