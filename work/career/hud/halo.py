import json,struct,numpy as np
from collections import defaultdict
def load(n):
    b=open(f'public/career/class{n}.glb','rb').read(); L=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+L]); o=20+L+8
    def acc(i):
        a=j['accessors'][i]; v=j['bufferViews'][a['bufferView']]; t={5126:'<f4',5123:'<u2',5125:'<u4',5121:'u1'}[a['componentType']]; c={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
        s=o+v.get('byteOffset',0)+a.get('byteOffset',0); st=v.get('byteStride',0)
        d=np.dtype(t)
        if st and st!=d.itemsize*c: return np.array([np.frombuffer(b,d,c,s+k*st) for k in range(a['count'])])
        return np.frombuffer(b,d,a['count']*c,s).reshape(-1,c)
    return j,acc
for n in range(1,5):
    j,acc=load(n); print('=== class',n)
    for p in j['meshes'][j['nodes'][0]['mesh']]['primitives']:
        P=acc(p['attributes']['POSITION']); I=acc(p['indices']).reshape(-1,3)
        key=np.round(P,4); u,inv=np.unique(key,axis=0,return_inverse=True); inv=inv.ravel(); par=list(range(len(u)))
        def f(x):
            while par[x]!=x: par[x]=par[par[x]]; x=par[x]
            return x
        for t in I:
            a,b,c=(f(inv[k]) for k in t); par[b]=a; par[f(c)]=f(a)
        comp=defaultdict(list)
        for k in range(len(u)): comp[f(k)].append(k)
        for q in comp.values():
            v=u[q]; lo,hi=v.min(0),v.max(0)
            if hi[1]>.68 and hi[2]<.6 and lo[2]>-1.2: print(j['materials'][p['material']]['name'],len(q),lo.round(3),hi.round(3))
            if lo[0]<-.2 and hi[0]>.2 and hi[2]-lo[2]>.4 and hi[1]>.78 and hi[2]<.45:
                r=v[v[:,0]>=-.001]
                # walk by angle around the cockpit centre
                a=np.arctan2(r[:,0],-(r[:,2]-.05)*.6); ed=np.linspace(0,a.max()+1e-6,15)
                for k in range(14):
                    m=(a>=ed[k])&(a<ed[k+1])
                    if m.any(): print('   ',m.sum(),r[m].min(0).round(3),r[m].max(0).round(3))
