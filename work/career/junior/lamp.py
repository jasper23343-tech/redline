import json,struct,sys
import numpy as np
for k in (1,2,3):
    d=open(f'public/career/class{k}.glb','rb').read();n=struct.unpack('<I',d[12:16])[0];g=json.loads(d[20:20+n]);bin=d[28+n:]
    def acc(i):
        a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];c={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']];t={5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]
        o=v.get('byteOffset',0)+a.get('byteOffset',0);s=v.get('byteStride') or c*np.dtype(t).itemsize
        return np.stack([np.frombuffer(bin,t,c,o+j*s) for j in range(a['count'])])
    T={}
    for nd in g['nodes']:
        if 'mesh' not in nd: continue
        tot=0
        for p in g['meshes'][nd['mesh']]['primitives']:
            tot+=g['accessors'][p['indices']]['count']//3
            if nd['name']=='Chassis' and 'COLOR_0' in p['attributes']:
                P=acc(p['attributes']['POSITION']).astype(float);C=acc(p['attributes']['COLOR_0']).astype(float);C=C[:,:3]/(1 if C.max()<=1 else 255 if C.max()<256 else 65535)
                m=(C[:,0]>.3)&(C[:,1]<.1)&(P[:,2]>1.5)&(abs(P[:,0])<.12)
                if m.any(): print(k,'red',P[m].min(0).round(3),P[m].max(0).round(3))
        T[nd['name']]=tot
    print(k,T,sum(T.values()),len(d))
