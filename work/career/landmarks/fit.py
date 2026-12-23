"""How well do the current outlines still lie on the map? Best shift and turn of the present outline onto the one the map was cut from."""
import json,math,sys
import numpy as np
raw={f['properties']['id']:f['geometry']['coordinates'] for f in json.load(open('work/career/landmarks/raw.json',encoding='utf8'))['features']}
now=json.load(open('public/career/routes.json'))
def even(p,n=400):
    p=np.array(p,float); p=np.vstack([p,p[:1]]) if np.hypot(*(p[0]-p[-1]))>1 else p
    d=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))]; t=np.linspace(0,d[-1],n,endpoint=False)
    q=np.c_[np.interp(t,d,p[:,0]),np.interp(t,d,p[:,1])]; return q-q.mean(0),d[-1]
for id,r in now.items():
    pts=r['p'] if isinstance(r,dict) and 'p' in r else r.get('points') if isinstance(r,dict) else r
    if pts and not isinstance(pts[0],(list,tuple)): pts=list(zip(pts[::2],pts[1::2]))
    pts=[q[:2] for q in pts]
    if id not in raw: print(id,'no map',len(pts)); continue
    c=raw[id]; k=math.cos(math.radians(c[0][1])); a,la=even([[(q[0]-c[0][0])*111320*k,-(q[1]-c[0][1])*111320] for q in c]); b,lb=even(pts)
    b=b*la/lb; best=(9e9,)
    for rev in (0,1):
        q=b[::-1] if rev else b
        for s in range(0,400,2):
            e=np.sqrt(((np.roll(q,s,0)-a)**2).sum(1).mean())
            if e<best[0]: best=(e,rev,s)
    print(id,'rms %.0f m rev %d shift %.3f scale %.3f'%(best[0],best[1],best[2]/400,lb/la))
