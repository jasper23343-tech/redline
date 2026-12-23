import sys; sys.path.insert(0,'tools'); import career_tracks as C,json,math,io,contextlib,numpy as np
R=json.load(open('public/career/routes.json'))
for id in C.LENGTH:
    f=C.osm/((C.FILES.get(id,id))+'.json')
    try: d=json.load(open(f,encoding='utf8'))
    except Exception as e: print(id,'no file');continue
    with contextlib.redirect_stdout(io.StringIO()): b=C.build(id)
    q=b[3]; res=[]
    o=b[1]
    for w in d['elements']:
        t=w.get('tags',{}); g=w.get('geometry')
        if not g or not('pit' in (t.get('name','')+t.get('service','')+t.get('raceway','')+t.get('description','')).lower()): continue
        try: p=np.array(C.project([(a['lon'],a['lat']) for a in g],o))
        except Exception as e: res.append(repr(e)[:60]);break
        # nearest part to the start
        k=np.linalg.norm(p-q[0],axis=1); i=k.argmin()
        if k[i]>250: continue
        u=q[8]-q[0];u/=np.linalg.norm(u); 
        s=(p-q[0])@u; t2=(p-q[0])@np.array([-u[1],u[0]]); m=np.abs(s)<250
        if m.any(): res.append(round(float(np.median(t2[m]))))
    print(id,'side (+ right of travel)',res)
