"""Build three original club GT shapes with separate glass, lamps, and rotating hubs."""
from pathlib import Path
source=Path(__file__).with_name('salon.py').read_text(encoding='utf-8-sig')
exec(source.split('# Backlit coffee')[0])
parts.clear()

def write_mesh(name, bm, mat, parent=None):
    bm.normal_update()
    data=bpy.data.meshes.new(name)
    bm.to_mesh(data)
    bm.free()
    data.materials.append(mat)
    obj=bpy.data.objects.new(name,data)
    bpy.context.collection.objects.link(obj)
    obj.parent=parent

def band(m,a,b):
    bm=parts[m]
    for i in range(1,len(a)):
        face=bm.faces.new([a[i-1],a[i],b[i],b[i-1]])
        face.smooth=True

def row(m,coords):
    return [parts[m].verts.new((x,-z,y)) for x,y,z in coords]

def rod(m,a,b,r,n=12):
    a,b=[Vector((x,-z,y)) for x,y,z in (a,b)]
    transform=Matrix.Translation((a+b)/2)@(b-a).to_track_quat('Z','Y').to_matrix().to_4x4()
    bmesh.ops.create_cone(parts[m],cap_ends=True,cap_tris=False,segments=n,radius1=r,radius2=r,depth=(a-b).length,matrix=transform)

for index,(name,axle,nose,tail,roof,centre,front,rear) in enumerate([
    ('solis',1.32,-2.29,2.25,1.15,-.29,.44,.71),
    ('valen',1.41,-2.41,2.30,1.29,.32,.63,.77),
    ('arden',1.27,-2.23,2.19,1.32,.05,.55,.84)
]):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    parts.clear()
    paint=finish('paint','E3ECF4')
    glass=finish('glass','192432',.32,.17)
    trim=finish('Carbon','12151A',.16,.39)
    rim=finish('Forged','626470',.84,.29)
    red=finish('taillight','F91B09')
    head=finish('headlight','FAFFED')
    rubber=finish('Rubber','141416')
    gold=finish('Centrelock','F6B334',.72)
    def base(z):
        return front+(.735-front)*min(1,(z-nose)/1.36)+(rear-.735)*max(0,(z-.72)/(tail-.72))
    def width(z):
        return .924+.101*math.exp(-((abs(z)-axle)/.61)**2)-.048*(abs(z)/2.4)**8
    prev=None
    for i in range(151):
        z=nose+(tail-nose)*i/150
        w=width(z)
        y=base(z)
        arch=.344+math.sqrt(max(0,.382**2-(abs(z)-axle)**2)) if abs(abs(z)-axle)<.382 else .124
        shoulder=max(y,.817-.44*(abs(z)-axle)**2)
        line=[(w*.97,arch),(w,shoulder*.76+arch*.24),(w*.985,shoulder-.018),(w*.92,shoulder+.022),(w*.82,shoulder+.025),(w*.71,y+.012),(0,y+.031)]
        section=row(paint,[(x,h,z) for x,h in line]+[(-x,h,z) for x,h in line[-2::-1]])
        if prev:band(paint,prev,section)
        prev=section
        if i in (0,150):
            parts[paint].faces.new(section if i==0 else section[::-1])
    # Raked glasshouse with roof rails and two painted pillars.
    last={}
    for i in range(41):
        t=i/40
        z=centre-1.04+2.24*t
        slope=min(t/.335,1,(1-t)/(.35 if index!=2 else .23))
        y=base(z)
        h=y+.02+(roof-y)*slope+.045*math.sin(math.pi*t)
        w=.84-.185*slope
        for side in [-1,1]:
            for k,(m,points) in enumerate([
                (glass,[(.875,y-.03),(w,h-.026)]),
                (paint,[(w,h-.026),(w-.051,h)]),
                (paint if .325<=t<(.67 if index!=2 else .78) else glass,[(w-.051,h),(0,h+.023)])
            ]):
                line=row(m,[(x*side,v,z) for x,v in points])
                if (side,k) in last:
                    old=last[side,k]
                    if old[0]==m:band(m,old[1],line)
                    else:band(m,row(m,old[2]),line)
                last[side,k]=(m,line,[(x*side,v,z) for x,v in points])
            if i in (13,24,27):
                rod(trim,(.87*side,y,z),(w*side,h,z),.036)
    box(trim,0,.092,0,1.79,.083,tail-nose-.1,.025)
    box(trim,0,.101,nose+.27,1.99,.051,.72,.023)
    box(trim,0,.258,nose-.012,1.02 if index==1 else 1.29,.239,.082,.04)
    box(trim,0,.32,tail,1.83,.34,.07,.024)
    for j in range(-6,7):
        box(trim,j*.132,.135,tail-.04,.019,.172,.32)
    for side in [-1,1]:
        for i in range(2 if index!=1 else 3):
            box(head,side*.715,front-.065-i*.042,nose-.034,.36,.026,.057,.011)
        box(trim,side*.791,.237,nose-.024,.245,.168,.072,.024)
        box(red,side*.66,rear-.076,tail+.014,.52,.06,.045,.019)
        if index==2:box(red,side*.27,rear-.053,tail+.014,.55,.02,.04)
        for j in range(5):
            box(trim,side*.53,base(nose+.48+j*.068)+.027,nose+.48+j*.068,.224,.023,.043)
        box(trim,side*.91,.125,0,.183,.084,1.85,.029)
        box(trim,side*.945,.376,.69,.08,.362,.255,.037)
        rod(trim,(side*.81,.85,centre-.49),(side*1.01,.977,centre-.42),.023)
        box(paint,side*1.025,.989,centre-.4,.195,.09,.16,.04)
        rod(trim,(side*.49,rear,tail-.46),(side*.49,roof-.03,tail-.21),.043)
        box(trim,side*.968,roof+.016,tail-.17,.024,.222,.46,.01)
        rod(rim,(side*.534,.236,tail),(side*.534,.236,tail+.119),.075)
        rod(trim,(side*.534,.236,tail+.11),(side*.534,.236,tail+.123),.063)
    box(trim,0,roof,tail-.17,1.93,.063,.355,.023)
    for m,bm in parts.items():
        if bm.faces:
            bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
            m.use_backface_culling=False
            write_mesh(m.name,bm,m)
    for side in [-1,1]:
        for end in [-1,1]:
            tag='wheel_'+('f' if end<0 else 'r')+('l' if side<0 else 'r')
            hub=bpy.data.objects.new(tag,None)
            bpy.context.collection.objects.link(hub)
            hub.location=(side*.839,-end*axle,.341)
            for m in [rubber,rim,gold]:parts[m]=bmesh.new()
            rod(rubber,(-.143,0,0),(.143,0,0),.341,48)
            rod(rim,(-.146,0,0),(.146,0,0),.246,48)
            rod(rubber,(-.148,0,0),(.148,0,0),.223,48)
            for i in range(12):
                a=i*math.tau/12
                rod(rim,(side*.15,0,0),(side*.153,.225*math.sin(a),.225*math.cos(a)),.014,7)
            rod(gold,(side*.14,0,0),(side*.182,0,0),.046,8)
            for m,suffix in [(rubber,'tyre'),(rim,'rim'),(gold,'hub')]:
                write_mesh(tag+'_'+suffix,parts[m],m,hub)
    bpy.ops.export_scene.gltf(filepath=str(root/('public/models/'+name+'.glb')),export_format='GLB',export_yup=True)

