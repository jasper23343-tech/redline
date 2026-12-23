# python -I parts.py class4.glb : connected parts near the cockpit, in game axes (nose -z)
import sys,json,struct
import numpy as np
def comps(N,e):
    up=np.arange(N)
    while True:
        a=up[e[:,0]]; b=up[e[:,1]]; m=np.minimum(a,b); n=up.copy()
        np.minimum.at(n,a,m); np.minimum.at(n,b,m)
        while True:
            k=n[n]
            if (k==n).all(): break
            n=k
        if (n==up).all(): return np.unique(up,return_inverse=True)[1]
        up=n
def load(f):
    d=open(f,'rb').read(); n=struct.unpack('<I',d[12:16])[0]; j=json.loads(d[20:20+n]); b=d[28+n:]
    def acc(i):
        a=j['accessors'][i]; v=j['bufferViews'][a['bufferView']]; t={5126:'f4',5125:'u4',5123:'u2',5121:'u1'}[a['componentType']]; k={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
        o=v.get('byteOffset',0)+a.get('byteOffset',0); s=v.get('byteStride') or np.dtype(t).itemsize*k
        return np.ndarray((a['count'],k),t,b,o,(s,np.dtype(t).itemsize)).copy()
    for nd in j['nodes']:
        if 'mesh' not in nd: continue
        for p in j['meshes'][nd['mesh']]['primitives']: yield nd['name'],nd.get('translation'),j['materials'][p['material']]['name'],acc(p['attributes']['POSITION']),acc(p['indices'])[:,0].reshape(-1,3).astype(int)
if __name__=='__main__':
    for name,tr,mat,P,I in load(sys.argv[1]):
        if 'wheel' in name or 'flap' in name: print(name,tr); continue
        _,ids=np.unique(np.round(P*5000).astype(int),axis=0,return_inverse=True); ids=ids.ravel(); N=ids.max()+1; e=np.vstack([ids[I[:,:2]],ids[I[:,1:]]])
        c=comps(N,e)[ids]
        for q in range(c.max()+1):
            v=P[c==q]; lo,hi=v.min(0),v.max(0)
            if hi[1]>.6 and hi[2]>-1.1 and lo[2]<.9 and (hi-lo).max()>.06: print(name,mat,q,len(v),'x',lo[0].round(3),hi[0].round(3),'y',lo[1].round(3),hi[1].round(3),'z',lo[2].round(3),hi[2].round(3))
