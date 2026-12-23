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

def rod(a,c,r,m):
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
                    rod((s*.15,y+a,z),(s*.72,y,.31),.019,carbon)
            rod((s*.21,y,.47),(.689*s,y,.232),.02,carbon)
        x=s*(.48+.026*k)
        body([(R+.26,.079,.192,.057),(-.86,.184,.266,.111),(-.45,.249,.339,.142),(.16,.267,.438,.166),(.49,.24,.465,.158),(.621,.17,.471,.103)],paint,x)
        body([(.605,.157,.469,.084),(.636,.138,.471,.074)],carbon,x)
        body([(-.62,.02,.471,.01),(-.26,.045,.534,.014),(.21,.055,.604,.012),(.51,.047,.618,.01)],white,x)
        for i in range(k+1):
            y=-.13-i*.087
            body([(y,.099,.565-.031*i,.011),(y+.034,.105,.578-.031*i,.012)],carbon,x)
        body([(F+.22,.009,.18,.06),(F+.34,.02,.21,.134),(F+.67,.024,.17,.1),(F+.74,.016,.15,.065)],paint,s*w)
        body([(R-.525,.012,.77,.193),(R-.417,.02,.76,.231),(R-.1,.018,.734,.183),(R-.04,.012,.701,.098)],paint,s*w*.73)
        rod((.18*s,R+.16,.371),(.104*s,R-.31,.788),.027,carbon)
        rod((s*.29,.31,.629),(s*.476,.26,.752),.015,carbon)
        body([(.209,.078,.756,.042),(.279,.096,.754,.045),(.338,.051,.749,.031)],paint,s*.476)
        halo=[(s*.31,-.36,.731),(s*.288,.081,.923),(s*.218,.266,.957),(s*.125,.345,.96),(0,.373,.96)]
        for a,c in zip(halo,halo[1:]):rod(a,c,.026,carbon)
    rod((0,.373,.959),(0,.47,.652),.024,carbon)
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
    source={2:'088/a11b00033ce344aba75918fea71b1863',4:'018/a95e66e713b74626ac950bff8a08d7d2'}[k]
    file=root/'work/career'/('f10.glb' if k==2 else 'f19.glb')
    file.parent.mkdir(parents=True,exist_ok=True)
    if not file.exists():
        urllib.request.urlretrieve('https://huggingface.co/datasets/allenai/objaverse/resolve/main/glbs/000-'+source+'.glb',file)
    b.ops.import_scene.gltf(filepath=str(file),import_shading='NORMALS')
    keep=[]
    for o in list(b.context.scene.objects):
        if o.type!='MESH':continue
        name=o.data.materials[0].name
        if k==2:
            if name not in ['chassis_mat','wing_mat']:continue
            # Remove the turntable and studio rotation. +Z source nose maps to Blender +Y.
            mat=Matrix.Diagonal((-.306,-.306,.306,1.0))
            mat.translation=(0,0,.519)
            finish=paint if name=='chassis_mat' else carbon
        else:
            if int(o.name.split('_')[1]) not in (4,6,7,8,9,10,11,13,14,26,27,28,29):continue
            mat=Matrix.Rotation(-math.pi/2,4,'Z') @ Matrix.Scale(.4,4)
            mat.translation=(0,.17,-.262)
            mat=mat @ o.matrix_world
            finish={'body':paint,'Livery_Colour_2':white,'backlight':red,'mirror.001':visor,'Grey':gold}.get(name,carbon)
        keep.append((o,mat,finish))
    assert len(keep)==(2 if k==2 else 13)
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
        if k==2:
            wheel(s,True,1.34,.827,.322,.269)
            wheel(s,False,-1.347,.812,.332,.318)
        else:
            wheel(s,True,1.899,.836,.346,.313)
            wheel(s,False,-1.898,.804,.346,.392)
    if k==4:
        # Raised flap and swept endplates, supported by the existing main plane.
        # Join into the two existing materials to keep the grid at six draws per car.
        body([(-2.49,.545,1.047,.012),(-2.46,.553,.994,.032),
              (-2.405,.561,.921,.025),(-2.34,.553,.903,.008)],carbon,power=.23,n=20)
        body([(-2.416,.556,.814,.012),(-2.30,.565,.758,.031),(-2.16,.514,.753,.008)],carbon)
        for side in (-1,1):
            body([(-2.49,.009,1.006,.055),(-2.406,.014,.91,.151),
                  (-2.24,.014,.845,.118),(-2.103,.009,.827,.059)],paint,.55*side,power=.32)
            rod((side*.114,-2.17,.435),(side*.114,-2.34,.889),.022,carbon)
            rod((side*.56,-1.93,.331),(side*.162,-2.184,.429),.016,carbon)
            rod((side*.593,-1.89,.226),(side*.153,-2.074,.159),.019,carbon)
            for n in range(1,5):
                body([(-2.334,.009,.151,.102),(-2.13,.009,.121,.074),
                      (-1.79,.006,.091,.035)],carbon,n*.12*side,power=.3,n=8)
        body([(-2.338,.524,.25,.014),(-2.126,.525,.189,.018),(-1.78,.49,.1,.013)],carbon)
        rod((0,-2.365,.55),(0,-2.226,.55),.061,carbon)
        rod((0,-2.371,.55),(0,-2.359,.55),.048,visor)
    driver()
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
    licensed(k) if k in (2,4) else chassis(k)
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
