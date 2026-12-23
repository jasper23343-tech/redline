"""f1: culled.blend -> class4.glb, class4-lod.glb, groups.glb, uv.json in work/career/models/f1/"""
import bpy as b,bmesh,sys,math,json
from pathlib import Path
from mathutils import Vector,Matrix
root=Path.cwd();out=root/'work/career/models/f1'
b.ops.wm.open_mainfile(filepath=str(out/'work/culled.blend'))
S=2048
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


for m in list(b.data.materials):m.name='src_'+m.name
fixed_m=mat('Fixed',.38,.28);team_m=mat('Team',.38,.28);slick=mat('Slick',.8,0)
ms=[o for o in b.context.scene.objects if o.type=='MESH']
base=lambda o:o.name.split('_')[0]
def tris(me):return sum(len(p.vertices)-2 for p in me.polygons)
DROP=('Body433','Body391','Body579','Body580','Body537','Body538','Body548','Body549','Body550','Body551','Body559','Body560','Body561','Body563','Body565','Body566','Body570','Body571','Body81','Body19','Body517')
for o in list(ms):
    if base(o) in DROP:ms.remove(o);b.data.objects.remove(o)
# to game space: wheelbase 3.40, width 1.90, ground at 0
def place(p):
    y=(p.y+2.972)*1.126
    if y>2.05:y=2.05+(y-2.05)*.83
    return Vector((p.x*1.128,y,(p.z+.381)*1.126))
for o in ms:
    for v in o.data.vertices:v.co=place(v.co)
# pinholes left by culling
for o in ms:
    if base(o) in ('FRONT NOSE','Body572','Body466','Body467'):
        bm=bmesh.new();bm.from_mesh(o.data)
        r=bmesh.ops.holes_fill(bm,edges=[e for e in bm.edges if e.is_boundary],sides=10)
        for f in r['faces']:f.smooth=True
        bmesh.ops.triangulate(bm,faces=r['faces'])
        bm.to_mesh(o.data);bm.free()
def decimate(o,ratio):
    if ratio>=1:return
    m=o.modifiers.new('d','DECIMATE');m.ratio=ratio
    dg=b.context.evaluated_depsgraph_get()
    old=o.data;o.data=b.data.meshes.new_from_object(o.evaluated_get(dg));o.modifiers.clear();b.data.meshes.remove(old)
fam=lambda o:'body' if base(o)=='FRONT NOSE' else 'floor' if base(o)=='Body572' else 'rest'
BUDGET={'body':19000,'floor':8000,'rest':17000}
have={k:sum(tris(o.data) for o in ms if fam(o)==k) for k in BUDGET}
print('HAVE',have)
for o in ms:
    if tris(o.data)>60:decimate(o,max(60/tris(o.data),BUDGET[fam(o)]/have[fam(o)]))
for o in ms:
    if o.data.has_custom_normals:
        b.context.view_layer.objects.active=o;b.ops.mesh.customdata_custom_splitnormals_clear()
FLAPR=('Body477','Body478','Body522');FLAPF=('Body464','Body465')
TEAM=('FRONT NOSE','Body186','Body529','Body377','Body464','Body465','Body466','Body467','Body476','Body477','Body478','Body524','Body594')
FRONTW=('Body377','Body464','Body465','Body466');REARW=('Body467','Body476','Body477','Body478','Body522')
RED=('Body17','Body260','Body585')
GROUPS=['body','frontwing','rearwing','halo']
parts={n:dict(v=[],f=[],m=[],c=[],g=[],s=[]) for n in ('Chassis','flap_front','flap_rear','Steering')}
def add(node,verts,faces,team,rgb,g='body',sm=True):
    q=parts[node];n=len(q['v']);q['v']+=[Vector(v) for v in verts]
    for i,f in enumerate(faces):
        q['f'].append([n+j for j in f]);q['m'].append(int(team));q['c'].append((255,255,255) if team else rgb);q['g'].append(GROUPS.index(g));q['s'].append(sm)
for o in ms:
    me=o.data;n=base(o)
    node='flap_rear' if n in FLAPR else 'flap_front' if n in FLAPF else 'Chassis'
    used={}
    for p in me.polygons:
        c=p.center;nr=p.normal
        team=n in TEAM;rgb=(206,28,30) if (n in RED and ('Acrylic' in o.name or 'LED' in o.name)) else CARBON
        g='frontwing' if n in FRONTW else 'rearwing' if n in REARW else 'body'
        if n=='FRONT NOSE':
            if (c.z<.2 and abs(nr.z)>.7) or c.z<.12:team=False
            # cockpit lining
            if abs(c.x)<.24 and -.05<c.y<.5 and .3<c.z<.66 and abs(nr.z)<.75:team=False
            if abs(c.x)<.43 and c.z>.70 and -.1<c.y<1.15 and (abs(c.x)>.12 or c.y>.05):g='halo'
        key=(team,rgb,g)
        used.setdefault(key,[]).append(list(p.vertices))
    for (team,rgb,g),faces in used.items():
        ids=sorted({i for f in faces for i in f});at={i:k for k,i in enumerate(ids)}
        add(node,[me.vertices[i].co for i in ids],[[at[i] for i in f] for f in faces],team,rgb,g)
INNER=(30,32,38)
# an inner floor just under the real one closes the slivers the doubled source skins leave
pts=[v.co.copy() for o in ms if base(o)=='Body572' for v in o.data.vertices]
rows=[]
for i in range(13):
    y=-1.25+i*(2.5/12)
    band=[p for p in pts if abs(p.y-y)<.11 and p.z<.22]
    if band:
        xs=sorted(abs(p.x) for p in band);zs=sorted(p.z for p in band)
        rows.append((y,xs[int(len(xs)*.96)]-.035,zs[len(zs)//20]+.004))
for (y0,w0,z0),(y1,w1,z1) in zip(rows,rows[1:]):
    add('Chassis',[(-w0,y0,z0),(w0,y0,z0),(w1,y1,z1),(-w1,y1,z1)],[[0,1,2,3]],False,INNER,'body',False)
print('FLOOR',[tuple(round(c,3) for c in r) for r in rows])
for o in list(ms):b.data.objects.remove(o)
def take(bm,node,team,rgb,sm=True):
    bm.normal_update();bm.verts.index_update()
    add(node,[v.co.copy() for v in bm.verts],[[v.index for v in f.verts] for f in bm.faces],team,rgb,'body',sm);bm.free()
def ball(node,c,r,rgb):
    bm=bmesh.new();bmesh.ops.create_uvsphere(bm,u_segments=16,v_segments=10,radius=1)
    for v in bm.verts:v.co=Vector(c)+Vector((v.co.x*r[0],v.co.y*r[1],v.co.z*r[2]))
    take(bm,node,False,rgb)
def loft(node,rings,rgb,sm=True,caps=True):
    bm=bmesh.new();rows=[[bm.verts.new(q) for q in r] for r in rings];n=len(rows[0])
    for a,c in zip(rows,rows[1:]):
        for i in range(n):bm.faces.new((a[i],a[(i+1)%n],c[(i+1)%n],c[i]))
    if caps:bm.faces.new(rows[0][::-1]);bm.faces.new(rows[-1])
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    take(bm,node,False,rgb,sm)
def tube(node,path,r,rgb,n=8):
    pts=[Vector(p) for p in path];rings=[];u=None
    for i,p in enumerate(pts):
        t=(pts[min(i+1,len(pts)-1)]-pts[max(0,i-1)]).normalized()
        if u is None:u=t.orthogonal()
        v=t.cross(u).normalized();u=v.cross(t)
        rr=r[i] if isinstance(r,(list,tuple)) else r
        rings.append([p+rr*(math.cos(math.tau*k/n)*u+math.sin(math.tau*k/n)*v) for k in range(n)])
    loft(node,rings,rgb)
# cockpit tub, so nothing shows through from above
def ring(y,w,z):return Vector((w,y,z))
loft('Chassis',[[Vector((x,y,z)) for x,z in ((-w,.62),(-w*.8,.30),(w*.8,.30),(w,.62))] for y,w in ((-.12,.23),(.30,.24),(.78,.17))],(14,15,18),False,False)
for y,w,d in ((-.12,.23,-1),(.78,.17,1)):
    add('Chassis',[(-w,y,.62),(-w*.8,y,.30),(w*.8,y,.30),(w,y,.62)],[[0,1,2,3][::-d]],False,(14,15,18),'body',False)
SUIT=(26,28,34)
hy=.13
ball('Chassis',(0,hy-.04,.615),(.215,.14,.085),SUIT)
ball('Chassis',(0,hy,.735),(.130,.145,.135),(246,239,211))
ball('Chassis',(0,hy+.052,.745),(.129,.101,.050),(17,51,74))
ball('Chassis',(0,hy-.006,.808),(.108,.118,.068),(255,182,27))
hub=Vector((0,hy+.34,.62))
for sn in (-1,1):
    tube('Chassis',[(sn*.17,hy-.02,.61),(sn*.19,hy+.13,.565),(sn*.14,hy+.29,.60)],[.052,.043,.034],SUIT)
    g=hub+Vector((sn*.135,-.012,.008))
    ball('Steering',g,(.033,.040,.048),(206,28,30))
    ball('Steering',g+Vector((-sn*.022,.012,.030)),(.028,.024,.018),(206,28,30))
    ball('Steering',g+Vector((0,-.038,-.012)),(.028,.030,.030),(246,239,211))
# wheel: open flat rim, centre box with a screen
rim=[hub+Vector((.135*math.cos(t),.012*math.sin(t),max(-.062,min(.066,.095*math.sin(t))))) for t in [math.tau*i/24 for i in range(25)]]
tube('Steering',rim,.015,CARBON)
loft('Steering',[[hub+Vector((x,d,z)) for x,z in ((-.085,-.04),(.085,-.04),(.095,.045),(-.095,.045))] for d in (-.016,.016)],CARBON,False)
add('Steering',[hub+Vector((x,-.0175,z)) for x,z in ((-.045,-.006),(.045,-.006),(.045,.032),(-.045,.032))],[[0,1,2,3]],False,(17,51,74),'body',False)
def build(name,q,origin=Vector(),angle=40):
    me=b.data.meshes.new(name);me.from_pydata([p-origin for p in q['v']],[],q['f'])
    me.materials.append(fixed_m);me.materials.append(team_m)
    for p,i,s in zip(me.polygons,q['m'],q['s']):p.material_index=i;p.use_smooth=s
    paint(me,q['c'])
    a=me.attributes.new('grp','INT','FACE');a.data.foreach_set('value',q['g'])
    bm=bmesh.new();bm.from_mesh(me);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=3e-4);bmesh.ops.dissolve_degenerate(bm,edges=bm.edges,dist=1e-5);bm.to_mesh(me);bm.free()
    me.set_sharp_from_angle(angle=math.radians(angle))
    o=b.data.objects.new(name,me);b.context.collection.objects.link(o);o.location=origin
    return o
build('Chassis',parts['Chassis'])
build('flap_front',parts['flap_front'],Vector((0,2.52,.18)))
build('flap_rear',parts['flap_rear'],Vector((0,-2.21,.875)))
build('Steering',parts['Steering'],hub)
WHEELS=[('wheel_FL',-1,1.7,.356,.14,-.81),('wheel_FR',1,1.7,.356,.14,.81),('wheel_RL',-1,-1.7,.359,.1875,-.762),('wheel_RR',1,-1.7,.359,.1875,.762)]
for name,sn,y,r,w,x in WHEELS:lathe(name,sn,y,r,w,1.9,1.12)
b.context.view_layer.update()
def meshes():return [o for o in b.context.scene.objects if o.type=='MESH']
F,R=1.7,-1.7
bodyo=[b.data.objects[n] for n in ('Chassis','flap_front','flap_rear')]
def collect():
    faces=[]
    for o in bodyo:
        me=o.data;M=Matrix.Translation(o.location);pts=[M@v.co for v in me.vertices];tag=me.attributes['grp']
        for p in me.polygons:
            n=p.normal;q=[pts[j] for j in p.vertices];a=[abs(n.x),abs(n.y),abs(n.z)]
            if a[2]>=max(a[0],a[1]):view='top' if n.z>0 else 'under'
            elif a[0]>=a[1]:view='left' if n.x<0 else 'right'
            else:view='front' if n.y>0 else 'rear'
            faces.append((o,p,GROUPS[tag.data[p.index].value],view,q))
    # template painter's order: carbon first, then paint, each from far to near
    def depth(f):
        c=sum(f[4],Vector())/len(f[4])
        return (f[1].material_index,{'top':c.z,'under':-c.z,'left':-c.x,'right':c.x,'front':c.y,'rear':-c.y}[f[3]])
    faces.sort(key=depth)
    return faces
faces=collect()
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

def unwrap(faces,record):
    for o in bodyo:
        for l in list(o.data.uv_layers):o.data.uv_layers.remove(l)
        o.data.uv_layers.new(name='UVMap')
    for o,p,g,view,q in faces:
        key='underside' if view=='under' else g+' '+view
        if key not in charts:key=next(k for k in ('body '+view,g+' top','body top') if k in charts);view=charts[key]['view']
        uv=o.data.uv_layers['UVMap'].data
        px=[pixel(key,view,x) for x in q]
        c=charts[key];px=[[min(max(a,c['at'][i]),c['at'][i]+c['wh'][i]) for i,a in enumerate(x)] for x in px]
        att=o.data.color_attributes.active_color
        rgb=tuple(round(v*255) for v in att.data[p.loop_start].color_srgb[:3])
        mid=sum(q,Vector())/len(q)
        if abs(mid.x)<.25 and -.2<mid.y<.62 and mid.z>.5 and any(max(abs(a-h) for a,h in zip(rgb,H))<8 for H in HELMET):px=[[S-3,S-3]]*len(q)
        for li,(u,v) in zip(p.loop_indices,px):uv[li].uv=(u/S,1-v/S)
        if any(max(abs(a-h) for a,h in zip(rgb,H))<3 for H in (INNER,(14,15,18))):
            for li in p.loop_indices:uv[li].uv=((S-3)/S,3/S)
            continue
        if record is not None:record.append([key,[[round(a,1) for a in x] for x in px]])
HELMET=[(17,51,74),(22,52,74),(255,182,27),(255,179,22),(246,239,211),(242,241,226),(26,28,34)]
draw=[];unwrap(faces,draw)
labels=[]
def label(key,text,x,y,z):
    if key in charts:labels.append([text,pixel(key,charts[key]['view'],Vector((x,y,z)))])
for side,sn in (('left',-1),('right',1)):
    label('body '+side,'NOSE',0,1.75,.47)
    label('body '+side,'SIDEPOD '+side.upper(),sn*.6,-.2,.45)
    label('body '+side,'ENGINE COVER '+side.upper(),0,-1.1,.74)
    label('frontwing '+side,'ENDPLATE',0,2.4,.25)
    label('rearwing '+side,'ENDPLATE',0,-2.2,.75)
    label('halo '+side,'HALO '+side.upper(),0,.4,.87)
label('body top','NOSE',0,1.8,0);label('body top','SIDEPOD LEFT',-.5,-.1,0);label('body top','SIDEPOD RIGHT',.5,-.1,0);label('body top','ENGINE COVER',0,-1.0,0)
for key in charts:
    c=charts[key];labels.append([key+' (chart)',[c['at'][0]+c['wh'][0]/2,c['at'][1]+9]])
json.dump(dict(size=S,faces=draw,labels=labels,charts={n:dict(rect=[round(c['at'][0]),round(c['at'][1]),round(c['wh'][0]),round(c['wh'][1])],pixelsPerMetre=round(c['ppm'],2),
    across=AXES[c['view']][0],down=AXES[c['view']][1],acrossMin=round(c['min'][0],4),downMin=round(c['min'][1],4)) for n,c in charts.items()}),open(out/'uv.json','w'))
def report(tag):
    total=0
    for o in meshes():
        total+=tris(o.data)
        print('NODE',tag,o.name,tris(o.data),[m.name for m in o.data.materials],[round(x,3) for x in o.location])
    pts=[o.matrix_world@v.co for o in meshes() for v in o.data.vertices]
    print('DIMS',tag,'tris',total,'length %.3f width %.3f height %.3f front %.3f rear %.3f'%(max(p.y for p in pts)-min(p.y for p in pts),max(p.x for p in pts)-min(p.x for p in pts),max(p.z for p in pts),max(p.y for p in pts),min(p.y for p in pts)))
def export(name):
    b.ops.export_scene.gltf(filepath=str(out/name),export_format='GLB',export_yup=True,export_vertex_color='ACTIVE')
report('full');export('class4.glb')
b.ops.wm.save_as_mainfile(filepath=str(out/'work/built.blend'),compress=False)
# the far-away car: same nodes, same charts
for o in bodyo:
    decimate(o,.3 if o.name=='Chassis' else .5)
    o.data.set_sharp_from_angle(angle=math.radians(50))
decimate(b.data.objects['Steering'],.25)
for name,*_ in WHEELS:decimate(b.data.objects[name],.3)
unwrap(collect(),None)
report('lod');export('class4-lod.glb')
b.ops.wm.open_mainfile(filepath=str(out/'work/built.blend'))
bodyo=[b.data.objects[n] for n in ('Chassis','flap_front','flap_rear')]
tint={'body':(.5,.5,.5,1),'frontwing':(.8,.05,.05,1),'rearwing':(.05,.2,.8,1),'halo':(.05,.7,.1,1)}
mats=[]
for g,c in tint.items():
    m=b.data.materials.new('chk_'+g);m.use_nodes=True;m.node_tree.nodes.get('Principled BSDF').inputs[0].default_value=c;mats.append(m)
for o in bodyo:
    me=o.data;n=len(me.materials)
    for m in mats:me.materials.append(m)
    for p in me.polygons:p.material_index=n+me.attributes['grp'].data[p.index].value
b.ops.export_scene.gltf(filepath=str(out/'groups.glb'),export_format='GLB',export_yup=True)
