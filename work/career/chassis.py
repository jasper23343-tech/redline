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
        b.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=8,location=(0,-.09+dy,z))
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
