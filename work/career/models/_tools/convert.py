"""blender -b --disable-autoexec -P convert.py -- <class 1..4> <repo root>
4 and 3 take the game's current GLB, 2 and 1 rebuild from the Tatuus T-318. Writes work/career/models/<name>/."""
import bpy as b,bmesh,sys,math,json
from pathlib import Path
from mathutils import Vector,Matrix
T318='t318' in sys.argv
k=int(sys.argv[-2]);root=Path(sys.argv[-1]).resolve()
NAME={1:'f4-t318' if T318 else 'f4',2:'f3',3:'f2',4:'f1'}[k]
out=root/'work/career/models'/NAME;out.mkdir(parents=True,exist_ok=True)
b.ops.wm.read_factory_settings(use_empty=True)
S=2048
def meshes():return [o for o in b.context.scene.objects if o.type=='MESH']
def mat(name,rough,metal):
    m=b.data.materials.new(name);m.use_nodes=True
    bs=m.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Roughness'].default_value=rough;bs.inputs['Metallic'].default_value=metal
    if name!='Team':
        a=m.node_tree.nodes.new('ShaderNodeVertexColor');a.layer_name='Color'
        m.node_tree.links.new(a.outputs['Color'],bs.inputs['Base Color'])
    return m
CARBON=(31,33,39);RUBBER=(40,40,44);RIM=(64,67,75)
def paint(me,rgb):
    """rgb: list per polygon"""
    for a in list(me.color_attributes):me.color_attributes.remove(a)
    col=me.color_attributes.new('Color','BYTE_COLOR','CORNER')
    for p,c in zip(me.polygons,rgb):
        for i in p.loop_indices:col.data[i].color_srgb=(*[x/255 for x in c],1)
    me.color_attributes.active_color_index=0
def components(me):
    """faces grouped by shared positions"""
    key={};par=[]
    def find(i):
        while par[i]!=i:par[i]=par[par[i]];i=par[i]
        return i
    ids=[]
    for v in me.vertices:
        h=tuple(round(c,4) for c in v.co)
        if h not in key:key[h]=len(par);par.append(len(par))
        ids.append(key[h])
    for p in me.polygons:
        a=find(ids[p.vertices[0]])
        for v in p.vertices[1:]:par[find(ids[v])]=a
    g={}
    for p in me.polygons:g.setdefault(find(ids[p.vertices[0]]),[]).append(p.index)
    return list(g.values())
def box(me,faces):
    pts=[me.vertices[v].co for f in faces for v in me.polygons[f].vertices]
    return Vector([min(p[i] for p in pts) for i in range(3)]),Vector([max(p[i] for p in pts) for i in range(3)])

def lathe(name,sn,y,r,w,width,k_):
    """A wheel like the F1 ones; k_ scales the rim."""
    alloy=(165,172,177);face=(37,40,46);line=(238,177,39)
    prof=[(-1,.012,RIM),(-1,.165*k_,RIM),(-1,.19*k_,RUBBER),(-.97,r-.04,RUBBER),(-.9,r-.012,RUBBER),(-.78,r,RUBBER),(.78,r,RUBBER),(.9,r-.012,RUBBER),(.97,r-.04,RUBBER),(1,r-.055,RUBBER),(1,r-.062,line),(1,r-.069,line),(1,r-.07,RUBBER),(1,.188*k_,RUBBER),(.97,.175*k_,alloy),(.93,.162*k_,RIM),(.80,.148*k_,face),(.84,.07,face),(.90,.058,RIM),(.94,.048,alloy),(.96,.03,RIM),(.96,.012,RIM)]
    n=36;v=[];f=[];cols=[]
    for j,(a_,rad,rgb) in enumerate(prof):
        for i in range(n):
            t=math.tau*i/n
            v.append(Vector((sn*w*a_,rad*math.cos(t),rad*math.sin(t))))
            if j:
                z=(j-1)*n+i;nx=(j-1)*n+(i+1)%n
                q=[z,nx,nx+n,z+n]
                f.append(q if sn>0 else q[::-1]);cols.append(rgb)
    me=b.data.meshes.new(name);me.from_pydata(v,[],f);paint(me,cols)
    for p in me.polygons:p.use_smooth=True
    me.set_sharp_from_angle(angle=math.radians(40))
    o=b.data.objects.new(name,me);b.context.collection.objects.link(o);o.location=(sn*(width/2-w),y,r);me.materials.append(slick)

def tatuus():
    wb,width={1:(2.80,1.75),2:(2.88,1.885)}[k]
    length={1:4.70,2:4.965}[k]
    src=next((root/'work/career/downloads/models/f3-tatuus-t318').glob('*.glb'))
    b.ops.import_scene.gltf(filepath=str(src),import_shading='NORMALS')
    objs={}
    for o in meshes():
        n=o.data.materials[0].name
        o.data.transform(o.matrix_world);o.parent=None;o.matrix_world=Matrix.Identity(4)
        objs[n]=o
    objs.pop('Material')
    keep={o.name for o in objs.values()}
    for o in list(b.context.scene.objects):
        if o.name not in keep:b.data.objects.remove(o,do_unlink=True)
    tyres=[]
    w=objs['wheel_mat'].data
    for c in components(w):
        lo,hi=box(w,c)
        if hi.z-lo.z>.6:tyres.append(((lo+hi)/2,c))
    assert len(tyres)==4
    # front wing sits lower than the rear one
    wing=objs['wing_mat'].data
    ends=sorted((box(wing,c) for c in components(wing)),key=lambda q:q[1].z)
    nose=(ends[0][0]+ends[0][1])/2-(ends[-1][0]+ends[-1][1])/2
    turn=Matrix.Rotation(math.pi/2-math.atan2(nose.y,nose.x),4,'Z')
    for o in objs.values():o.data.transform(turn)
    centres=[]
    for c,f in tyres:
        lo,hi=box(w,f);centres.append((lo+hi)/2)
    centres_y=sorted(c.y for c in centres)
    ry,fy=sum(centres_y[:2])/2,sum(centres_y[2:])/2
    cx=sum(c.x for c in centres)/4
    ground=min(box(w,f)[0].z for _,f in tyres)
    s=wb/(fy-ry)
    move=Matrix.Scale(s,4)@Matrix.Translation((-cx,-(fy+ry)/2,-ground))
    for o in objs.values():o.data.transform(move)
    info=[]
    for _,f in tyres:
        lo,hi=box(w,f);info.append(((lo+hi)/2,hi-lo,f))
    # widest point is the outside of the tyres
    half=max(abs(c.x)+d.x/2 for c,d,_ in info);sx=width/2/half
    F=wb/2;R=-wb/2
    used={'wheel_mat':set(),'rim_mat':set()}
    for c,d,f in info:
        for part in used:
            me=objs[part].data
            for comp in components(me):
                lo,hi=box(me,comp);m=(lo+hi)/2
                if (Vector((m.y,m.z))-Vector((c.y,c.z))).length<.12 and abs(m.x-c.x)<d.x/2 and hi.z-lo.z>.2 and hi.x-lo.x<d.x*1.15:used[part].update(comp)
        front=c.y>0
        r,w={1:((.272,.115),(.29,.14)),2:((.31,.13),(.33,.165))}[k][0 if front else 1]
        lathe('wheel_'+('F' if front else 'R')+('L' if c.x<0 else 'R'),math.copysign(1,c.x),c.y,r,w,width,1 if k==1 else 1.12)
    # everything else is the chassis; the overhang ahead of the axle is stretched to the target length
    lo_y=min(v.co.y for o in objs.values() for v in o.data.vertices)
    hi_y=max(v.co.y for o in objs.values() for v in o.data.vertices)
    start=F+.25;stretch=(lo_y+length-start)/(hi_y-start)
    team=[];fixed=[]
    v=[];faces=[];mats=[];cols=[];steer=[]
    for part,o in objs.items():
        me=o.data
        skip=used.get(part,set())
        st=set()
        if part=='wheel_mat':
            for comp in components(me):
                lo,hi=box(me,comp);m=(lo+hi)/2
                if abs(m.x)<.12 and m.z>.4 and 0<m.y<F and hi.x-lo.x>.15:st.update(comp)
        for p in me.polygons:
            if p.index in skip:continue
            pts=[me.vertices[j].co.copy() for j in p.vertices]
            for q in pts:
                q.x*=sx
                if q.y>start:q.y=start+(q.y-start)*stretch
            if p.index in st:steer.append(pts);continue
            base=len(v);v.extend(pts);faces.append(list(range(base,len(v))))
            floor=p.center.z<.13 and abs(p.normal.z)>.7 and R-.2<p.center.y<F-.5
            is_team=part in ('chassis_mat','wing_mat') and not floor
            mats.append(1 if is_team else 0);cols.append((255,255,255) if is_team else CARBON)
    wheel_c=Vector()
    if steer:
        wheel_c=sum((q for f in steer for q in f),Vector())/sum(len(f) for f in steer)
    # helmet, as on the current cars
    for dz,dy,sxx,sz,rgb in [(0,0,.17,.174,(246,239,211)),(.014,.04,.178,.066,(17,51,74)),(.106,0,.145,.082,(255,182,27))]:
        bm=bmesh.new();bmesh.ops.create_uvsphere(bm,u_segments=16,v_segments=8,radius=1)
        bm.verts.ensure_lookup_table()
        for f in bm.faces:
            base=len(v)
            for q in f.verts:v.append(Vector((q.co.x*sxx*.9,q.co.y*(sxx+.012)*.9+wheel_c.y-.42+dy,q.co.z*sz*.9+wheel_c.z+.10+dz)))
            faces.append(list(range(base,len(v))));mats.append(0);cols.append(rgb)
        bm.free()
    def build(name,v,faces,mats,cols,origin=Vector()):
        me=b.data.meshes.new(name);me.from_pydata([q-origin for q in v],[],faces)
        me.materials.append(fixed_m);me.materials.append(team_m)
        for p,i in zip(me.polygons,mats):p.material_index=i;p.use_smooth=True
        paint(me,cols)
        bm=bmesh.new();bm.from_mesh(me);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-4);bm.to_mesh(me);bm.free()
        me.set_sharp_from_angle(angle=math.radians(38))
        o=b.data.objects.new(name,me);b.context.collection.objects.link(o);o.location=origin
        return o
    for o in list(objs.values()):b.data.objects.remove(o,do_unlink=True)
    build('Chassis',v,faces,mats,cols)
    if steer:
        sv=[];sf=[]
        for f in steer:
            base=len(sv);sv.extend(f);sf.append(list(range(base,len(sv))))
        build('Steering',sv,sf,[0]*len(sf),[CARBON]*len(sf),wheel_c)

def tatuus014():
    """RoyalBlond's T014 body, taken to T-421 size, with new wings, halo, driver and wheels."""
    src=root/'work/career/downloads/models/f4-tatuus-t014-user/scene.gltf'
    b.ops.import_scene.gltf(filepath=str(src))
    b.context.view_layer.update()
    got={}
    for o in meshes():
        M=o.matrix_world.copy()
        o.data=o.data.copy();o.data.transform(M)
        if M.determinant()<0:o.data.flip_normals()
        o.parent=None;o.matrix_world=Matrix.Identity(4)
        got[o.name]=o
    for o in list(b.context.scene.objects):
        if o.type!='MESH':b.data.objects.remove(o,do_unlink=True)
    wb,width,length,height=2.80,1.75,4.70,.95
    mid=(1.12-.74)/2;s0=wb/1.86;ground=-.688
    # tyres, discs and hubs go (our wheels replace them), and so do the flat wings
    gone=['C__rculo_001','C__rculo_002','C__rculo_003','C__rculo_007','Cilindro_004','Cilindro_001','Plano','Plano_001','Plano_002','Plano_003','Plano_004']
    for n in gone:
        if n in got:b.data.objects.remove(got.pop(n),do_unlink=True)
    for o in got.values():
        for v in o.data.vertices:v.co=Vector((v.co.x*s0*width/(1.184*s0),(v.co.y-mid)*s0,(v.co.z-ground)*s0))
    top=max(v.co.z for o in got.values() for v in o.data.vertices)
    zs=height/top
    F=wb/2;R=-wb/2;start=F+.2
    nose=max(v.co.y for o in got.values() for v in o.data.vertices)
    TAIL=-2.05;FRONT=TAIL+length
    for o in got.values():
        for v in o.data.vertices:
            v.co.z*=zs
            if v.co.y>start:v.co.y=start+(v.co.y-start)*(FRONT-.14-start)/(nose-start)
    # weld the split glTF vertices first, or decimating tears the skin
    for o in got.values():
        bm=bmesh.new();bm.from_mesh(o.data)
        bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=2e-4)
        bmesh.ops.dissolve_degenerate(bm,edges=bm.edges,dist=1e-5)
        bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
        bm.to_mesh(o.data);bm.free()
        if o.data.has_custom_normals:
            b.context.view_layer.objects.active=o
            b.ops.mesh.customdata_custom_splitnormals_clear()
    # decimate to the budget
    total=sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in got.values())
    for o in got.values():
        t=sum(len(p.vertices)-2 for p in o.data.polygons)
        ratio=.3 if o.name.startswith('Cubo.00') else .06 if o.name in ('Plano_020','Plano_005') else .1 if t>2500 else .5 if t>1000 else 1
        if ratio<1:
            m=o.modifiers.new('d','DECIMATE');m.ratio=ratio
            dg=b.context.evaluated_depsgraph_get()
            me=b.data.meshes.new_from_object(o.evaluated_get(dg));o.modifiers.clear();o.data=me
    print('SOURCE tris kept',total,'after',sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in got.values()))
    V=[];Fc=[];M=[];C=[];G=[];smooth=[]
    GROUPS=['body','frontwing','rearwing','halo']
    def add(verts,faces,team,rgb,g,sm=True):
        base=len(V);V.extend(Vector(v) for v in verts)
        for f in faces:
            Fc.append([base+i for i in f]);M.append(int(team));C.append((255,255,255) if team else rgb);G.append(GROUPS.index(g));smooth.append(sm)
    for n,o in got.items():
        team=n.startswith('Cubo.00') or n in ('Cubo_022','Cubo_015')
        me=o.data
        add([v.co for v in me.vertices],[list(p.vertices) for p in me.polygons],team,CARBON,'body')
    def take(bm,team,rgb,g,sm=True):
        bm.normal_update();bm.verts.index_update()
        add([v.co.copy() for v in bm.verts],[[v.index for v in f.verts] for f in bm.faces],team,rgb,g,sm);bm.free()
    def loft(rings,team,rgb,g,sm=True,caps=True):
        bm=bmesh.new()
        rows=[[bm.verts.new(q) for q in r] for r in rings]
        n=len(rows[0])
        for a,c in zip(rows,rows[1:]):
            for i in range(n):bm.faces.new((a[i],a[(i+1)%n],c[(i+1)%n],c[i]))
        if caps:bm.faces.new(rows[0][::-1]);bm.faces.new(rows[-1])
        bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
        take(bm,team,rgb,g,sm)
    # aerofoil: leading edge at (y,z), chord runs back and climbs
    def foil(x0,x1,y,z,chord,rise,thick,team,g):
        prof=[(0,0),(.04,.6),(.2,1),(.5,.85),(.82,.45),(1,.08),(1,-.08),(.8,-.3),(.45,-.6),(.15,-.7),(.03,-.45)]
        loft([[Vector((x,y-chord*u,z+rise*(.6*u+.4*u*u)+v*thick)) for u,v in prof] for x in (x0,x0+.008,(x0+x1)/2,x1-.008,x1)],team,CARBON,g)
    def plate(x,outline,thick,team,g):
        loft([[Vector((x+d,y,z)) for y,z in outline] for d in (-thick/2,thick/2)],team,CARBON,g,False)
    def tube(path,r,team,g,n=10):
        pts=[Vector(p) for p in path];rings=[];u=None
        for i,p in enumerate(pts):
            t=(pts[min(i+1,len(pts)-1)]-pts[max(0,i-1)]).normalized()
            if u is None:u=t.orthogonal()
            v=t.cross(u).normalized();u=v.cross(t)
            rings.append([p+r*(math.cos(math.tau*i2/n)*u+math.sin(math.tau*i2/n)*v) for i2 in range(n)])
        loft(rings,team,CARBON,g)
    # front wing: main plane under the nose, a flap on each side, curled endplates
    fy=FRONT-.06
    foil(-.71,.71,fy-.03,.085,.30,.03,.022,True,'frontwing')
    for sn in (-1,1):
        a,c=sorted((sn*.13,sn*.71))
        foil(a,c,fy-.24,.138,.17,.085,.016,True,'frontwing')
        plate(sn*.722,[(fy,.05),(fy+.02,.09),(fy-.10,.17),(fy-.24,.27),(fy-.40,.29),(fy-.44,.25),(fy-.44,.06),(fy-.40,.045)],.014,True,'frontwing')
        plate(sn*.10,[(fy-.04,.09),(fy-.10,.20),(fy-.20,.19),(fy-.20,.09)],.018,False,'frontwing')
    # rear wing: two elements, a beam element low down, rounded endplates and two swan necks
    ry=TAIL+.36
    foil(-.45,.45,ry,.80,.25,.055,.026,True,'rearwing')
    foil(-.45,.45,ry-.19,.875,.15,.085,.015,True,'rearwing')
    foil(-.40,.40,ry-.04,.45,.17,.035,.018,False,'rearwing')
    for sn in (-1,1):
        plate(sn*.462,[(ry+.05,.74),(ry+.02,.90),(ry-.05,.955),(ry-.30,.99),(ry-.36,.955),(ry-.36,.52),(ry-.29,.40),(ry-.05,.38),(ry-.03,.50),(ry-.10,.70)],.016,True,'rearwing')
        tube([(sn*.09,ry+.14,.52),(sn*.09,ry+.02,.70),(sn*.09,ry-.08,.815)],.016,False,'rearwing',8)
    # cockpit: shoulders, helmet and halo
    hy=.02
    def ball(c,r,rgb,sm=True):
        bm=bmesh.new();bmesh.ops.create_uvsphere(bm,u_segments=16,v_segments=10,radius=1)
        for v in bm.verts:v.co=Vector(c)+Vector((v.co.x*r[0],v.co.y*r[1],v.co.z*r[2]))
        take(bm,False,rgb,'body',sm)
    ball((0,hy-.03,.60),(.21,.13,.09),(26,28,34))
    ball((0,hy,.735),(.135,.150,.140),(246,239,211))
    ball((0,hy+.052,.745),(.134,.106,.052),(17,51,74))
    ball((0,hy-.006,.812),(.112,.122,.072),(255,182,27))
    halo=[(-.285,hy-.50,.66),(-.285,hy-.30,.80),(-.262,hy+.02,.875),(-.20,hy+.24,.895),(-.10,hy+.35,.90),(0,hy+.385,.90),(.10,hy+.35,.90),(.20,hy+.24,.895),(.262,hy+.02,.875),(.285,hy-.30,.80),(.285,hy-.50,.66)]
    tube(halo,.029,False,'halo',12)
    tube([(0,hy+.385,.90),(0,hy+.46,.80),(0,hy+.52,.66),(0,hy+.55,.56)],.027,False,'halo',10)
    def build(name,v,faces,mats,cols,sm,origin=Vector()):
        me=b.data.meshes.new(name);me.from_pydata([q-origin for q in v],[],faces)
        me.materials.append(fixed_m);me.materials.append(team_m)
        for p,i,q in zip(me.polygons,mats,sm):p.material_index=i;p.use_smooth=q
        paint(me,cols)
        me.set_sharp_from_angle(angle=math.radians(38))
        o=b.data.objects.new(name,me);b.context.collection.objects.link(o);o.location=origin
        return o
    for o in list(got.values()):b.data.objects.remove(o,do_unlink=True)
    ch=build('Chassis',V,Fc,M,C,smooth)
    a=ch.data.attributes.new('grp','INT','FACE')
    a.data.foreach_set('value',G)
    # steering wheel: a flat rim on a tilted column, just inside the cockpit
    hub=Vector((0,hy+.34,.64))
    ring=[hub+Vector((.14*math.cos(t),.018*math.sin(t),max(-.07,min(.075,.105*math.sin(t))))) for t in [math.tau*i/24 for i in range(25)]]
    V,Fc,M,C,G,smooth=[],[],[],[],[],[]
    tube(ring,.017,False,'body',8)
    for sn in (-1,1):tube([hub,hub+Vector((sn*.12,0,0))],.022,False,'body',6)
    build('Steering',V,Fc,M,C,smooth,hub)
    for name,sn,y,r,w in [('wheel_FL',-1,F,.272,.115),('wheel_FR',1,F,.272,.115),('wheel_RL',-1,R,.29,.14),('wheel_RR',1,R,.29,.14)]:
        lathe(name,sn,y,r,w,width,1)

if k<3:
    fixed_m=mat('Fixed',.38,.28);team_m=mat('Team',.38,.28);slick=mat('Slick',.8,0)
    tatuus014() if k==1 and not T318 else tatuus()
else:
    b.ops.import_scene.gltf(filepath=str(root/f'public/career/class{k}.glb'))
    if k==3:
        # nose only, so the rear lamp and wing numbers the game places stay where they are
        o=b.data.objects['Chassis'];F=1.552
        hi=max(v.co.y for v in o.data.vertices);start=F+.2
        for v in o.data.vertices:
            if v.co.y>start:v.co.y=start+(v.co.y-start)*(hi+.35-start)/(hi-start)
b.context.view_layer.update()
wheels=[o for o in meshes() if o.name.startswith('wheel_')]
F=max(o.matrix_world.translation.y for o in wheels);R=min(o.matrix_world.translation.y for o in wheels)

# ---------------------------------------------------------------- which panel is which
def group(o,lo,hi):
    c=(lo+hi)/2;d=hi-lo
    if o.name=='flap_front':return 'frontwing'
    if o.name=='flap_rear':return 'rearwing'
    if lo.y>F+.2 and hi.z<.55:return 'frontwing'
    if hi.y<R-.12 and hi.z>.6:return 'rearwing'
    xm=max(abs(lo.x),abs(hi.x))
    if k>2 and lo.z>.5 and hi.z>(.85 if k==4 else .75) and xm<.36 and (d.x<.2 or d.y>.6) and -.5<c.y<(.75 if k==4 else .6):return 'halo'
    return 'body'
faces=[]  # object, polygon, group, view, corner positions
st=b.data.objects.get('Steering')
hy=st.matrix_world.translation.y-.12 if st else 0
for o in meshes():
    if o.name.startswith('wheel_') or o.name=='Steering':continue
    me=o.data;M=o.matrix_world
    pts=[M@v.co for v in me.vertices]
    for comp in components(me):
        lo,hi=box(me,comp);lo=M@lo;hi=M@hi
        g=group(o,lo,hi)
        for i in comp:
            p=me.polygons[i];n=(M.to_3x3()@p.normal).normalized();q=[pts[j] for j in p.vertices];c=sum(q,Vector())/len(q)
            gg=g
            tag=me.attributes.get('grp')
            if tag:gg=('body','frontwing','rearwing','halo')[tag.data[i].value]
            elif k<3 and g=='body' and p.material_index==1:
                # the T-318 shell is one piece, so the halo is picked out by where it is
                if c.z>.70*(1 if k==1 else 1.04) and abs(c.x)<.4 and hy-.55<c.y<hy+.55 and not (c.y<hy-.28 and abs(c.x)<.2):gg='halo'
            a=[abs(n.x),abs(n.y),abs(n.z)]
            if a[2]>=max(a[0],a[1]):view='top' if n.z>0 else 'under'
            elif a[0]>=a[1]:view='left' if n.x<0 else 'right'
            else:view='front' if n.y>0 else 'rear'
            faces.append((o,p,gg,view,q))

# ---------------------------------------------------------------- one flat chart per group and side
def flat(view,p):
    # three coordinates (x right, y up, z back) as (across, down) on the sheet, read from that side
    x,y,z=p.x,p.z,-p.y
    return {'left':(z,-y),'right':(-z,-y),'top':(-z,x),'under':(-z,-x),'front':(-x,-y),'rear':(x,-y)}[view]
AXES={'left':('+z','-y'),'right':('-z','-y'),'top':('-z','+x'),'under':('-z','-x'),'front':('-x','-y'),'rear':('+x','-y')}
charts={}
for o,p,g,view,q in faces:
    key='underside' if view=='under' else g+' '+view
    c=charts.setdefault(key,dict(view=view,pts=[]))
    c['pts'].extend(flat(view,x) for x in q)
for c in charts.values():
    c['min']=[min(p[i] for p in c['pts']) for i in (0,1)];c['max']=[max(p[i] for p in c['pts']) for i in (0,1)]
    del c['pts']
PAD=8
def pack(ppm):
    x=y=PAD;row=0
    for key in sorted(charts,key=lambda n:-(charts[n]['max'][1]-charts[n]['min'][1])*(.25 if n=='underside' else 1)):
        c=charts[key];f=ppm*(.25 if key=='underside' else 1)
        w,h=[(c['max'][i]-c['min'][i])*f+2 for i in (0,1)]
        if x+w+PAD>S:x=PAD;y+=row+PAD;row=0
        if x+w+PAD>S or y+h+PAD>S:return False
        c['at']=(x,y);c['ppm']=f;c['wh']=(w,h);x+=w+PAD;row=max(row,h)
    return True
lo,hi=50,1500
for _ in range(30):
    mid=(lo+hi)/2
    if pack(mid):lo=mid
    else:hi=mid
pack(lo)
def pixel(key,view,p):
    c=charts[key];q=flat(view,p)
    return [c['at'][i]+1+(q[i]-c['min'][i])*c['ppm'] for i in (0,1)]
for o in meshes():
    if o.name.startswith('wheel_') or o.name=='Steering':continue
    for l in list(o.data.uv_layers):o.data.uv_layers.remove(l)
    o.data.uv_layers.new(name='UVMap')
HELMET=[(17,51,74),(22,52,74),(255,182,27),(255,179,22),(246,239,211),(242,241,226),(26,28,34)]
draw=[]
for o,p,g,view,q in faces:
    key='underside' if view=='under' else g+' '+view
    uv=o.data.uv_layers['UVMap'].data
    px=[pixel(key,view,x) for x in q]
    # helmet, shoulders and visor keep their own colour: they sample a white swatch in the corner
    att=o.data.color_attributes.active_color
    rgb=tuple(round(c*255) for c in att.data[p.loop_start].color_srgb[:3]) if att and att.domain=='CORNER' else None
    mid=sum(q,Vector())/len(q)
    if rgb and abs(mid.x)<.23 and -.45<mid.y<.45 and mid.z>.5 and any(max(abs(a-c) for a,c in zip(rgb,h))<8 for h in HELMET):px=[[S-3,S-3]]*len(q)
    for li,(u,v) in zip(p.loop_indices,px):uv[li].uv=(u/S,1-v/S)
    draw.append([key,[[round(a,1) for a in x] for x in px]])
labels=[]
def label(key,text,x,y,z):
    if key in charts:labels.append([text,pixel(key,charts[key]['view'],Vector((x,-z,y)))])
for side,sn in (('left',-1),('right',1)):
    label('body '+side,'NOSE',0,.34,-(F+.15))
    label('body '+side,'SIDEPOD '+side.upper(),sn*.5,.36,-(F+R)/2+.1)
    label('body '+side,'ENGINE COVER '+side.upper(),0,.68,-R-.75)
    label('frontwing '+side,'ENDPLATE',0,.15,-(F+.55))
    label('rearwing '+side,'ENDPLATE',0,.78,-R+.55)
    label('halo '+side,'HALO '+side.upper(),0,.88 if k>2 else .85,0)
label('body top','NOSE',0,0,-(F+.1));label('body top','SIDEPOD LEFT',-.48,0,.1);label('body top','SIDEPOD RIGHT',.48,0,.1);label('body top','ENGINE COVER',0,0,.95)
for key in charts:
    c=charts[key]
    labels.append([key+' (chart)',[c['at'][0]+c['wh'][0]/2,c['at'][1]+9]])
json.dump(dict(size=S,faces=draw,labels=labels,charts={n:dict(rect=[round(c['at'][0]),round(c['at'][1]),round(c['wh'][0]),round(c['wh'][1])],pixelsPerMetre=round(c['ppm'],2),
    across=AXES[c['view']][0],down=AXES[c['view']][1],acrossMin=round(c['min'][0],4),downMin=round(c['min'][1],4)) for n,c in charts.items()}),open(out/'uv.json','w'))
for o in meshes():
    print('NODE',o.name,sum(len(p.vertices)-2 for p in o.data.polygons),[m.name for m in o.data.materials],[round(x,3) for x in o.matrix_world.translation])
pts=[o.matrix_world@v.co for o in meshes() for v in o.data.vertices]
print('DIMS length %.3f width %.3f height %.3f wheelbase %.3f front %.3f rear %.3f'%(max(p.y for p in pts)-min(p.y for p in pts),max(p.x for p in pts)-min(p.x for p in pts),max(p.z for p in pts),F-R,max(p.y for p in pts),min(p.y for p in pts)))
for o in wheels:print('TYRE',o.name,'dia %.3f width %.3f'%(max(v.co.z for v in o.data.vertices)*2,max(v.co.x for v in o.data.vertices)-min(v.co.x for v in o.data.vertices)))
b.ops.export_scene.gltf(filepath=str(out/f'class{k}.glb'),export_format='GLB',export_yup=True,export_vertex_color='ACTIVE')
# the same file with each panel group in its own colour, to check the split
tint={'body':(.5,.5,.5,1),'frontwing':(.8,.05,.05,1),'rearwing':(.05,.2,.8,1),'halo':(.05,.7,.1,1)}
mats={}
for g,c in tint.items():
    m=b.data.materials.new('chk_'+g);m.use_nodes=True;m.node_tree.nodes.get('Principled BSDF').inputs[0].default_value=c;mats[g]=m
for o in meshes():
    if o.name.startswith('wheel_') or o.name=='Steering':continue
    me=o.data;keep=[m.name for m in me.materials];base=len(me.materials)
    for g in tint:me.materials.append(mats[g])
    for oo,p,g,view,q in faces:
        if oo is o:p.material_index=base+list(tint).index(g)
b.ops.export_scene.gltf(filepath=str(out/'groups.glb'),export_format='GLB',export_yup=True)
