import numpy as np, cv2
def tps_fit(src,dst,lam=1e-3):
    # maps dst->src : returns function f(xy)->xy using thin plate spline
    P=np.asarray(dst,float);Q=np.asarray(src,float);n=len(P)
    def U(r2):
        r2=np.maximum(r2,1e-12);return 0.5*r2*np.log(r2)
    D=((P[:,None,:]-P[None,:,:])**2).sum(-1)
    K=U(D)+lam*np.eye(n)
    A=np.hstack([np.ones((n,1)),P])
    M=np.zeros((n+3,n+3));M[:n,:n]=K;M[:n,n:]=A;M[n:,:n]=A.T
    rhs=np.zeros((n+3,2));rhs[:n]=Q
    W=np.linalg.solve(M,rhs)
    def f(xy):
        xy=np.asarray(xy,float);d=((xy[:,None,:]-P[None,:,:])**2).sum(-1)
        return U(d)@W[:n]+np.hstack([np.ones((len(xy),1)),xy])@W[n:]
    return f
def warp(img,src,dst,outsize,step=16):
    # outsize (w,h); returns img warped so src points land on dst
    f=tps_fit(src,dst)
    w,h=outsize
    gx=np.arange(0,w+step,step);gy=np.arange(0,h+step,step)
    G=np.stack(np.meshgrid(gx,gy),-1).reshape(-1,2).astype(float)
    S=f(G).reshape(len(gy),len(gx),2).astype(np.float32)
    mx=cv2.resize(S[...,0],(len(gx)*step,len(gy)*step),interpolation=cv2.INTER_LINEAR)[:h,:w]
    my=cv2.resize(S[...,1],(len(gx)*step,len(gy)*step),interpolation=cv2.INTER_LINEAR)[:h,:w]
    return cv2.remap(img,mx,my,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
