import numpy as np,time
try:
    import openvdb as v; print('vdb', v.__version__ if hasattr(v,'__version__') else 1)
except Exception as e: print('no', e)
g=v.FloatGrid(1.0); a=np.fromfunction(lambda x,y,z:np.sqrt((x-50)**2+(y-50)**2+(z-50)**2)-40,(100,100,100)).astype('f4')
g.copyFromArray(a); p,q=g.convertToQuads(isovalue=0.0); print(p.shape,q.shape,p[:2])
