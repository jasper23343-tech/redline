import time;t=time.time()
from head import *
p,n,ao,tr=build_head();print(p.shape,tr.shape,ao.min(),ao.mean(),time.time()-t)
np.savez('../out/people/head.npz',p=p,n=n,ao=ao,t=tr)
