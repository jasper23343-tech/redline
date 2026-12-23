import json,struct,sys,numpy as np
b=open(sys.argv[1],'rb').read();n=struct.unpack('<I',b[12:16])[0];g=json.loads(b[20:20+n]);B=b[28+n:]
def acc(i):
  a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];o=v.get('byteOffset',0)+a.get('byteOffset',0);T={5126:'f4',5123:'u2',5125:'u4'}[a['componentType']];k={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']]
  return np.frombuffer(B,T,a['count']*k,o).reshape(-1,k)
off=np.array([0,.37315,.15])
for p in g['meshes'][1]['primitives']:
  nm=g['materials'][p['material']]['name'];P=acc(p['attributes']['POSITION'])+off;I=acc(p['indices']).reshape(-1,3)
  _,inv=np.unique(P.round(4),axis=0,return_inverse=True);inv=inv.ravel();par=list(range(inv.max()+1))
  def f(x):
    while par[x]!=x:par[x]=par[par[x]];x=par[x]
    return x
  for t in inv[I]:
    a,c,d=map(f,t);par[c]=a;par[f(d)]=a
  r=np.array([f(x) for x in inv[I[:,0]]])
  for k in np.unique(r):
    q=P[I[r==k]].reshape(-1,3);print(nm,(r==k).sum(),q.min(0).round(3),q.max(0).round(3))
