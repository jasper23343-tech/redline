import numpy as np, cv2
def _U(r2):
    return np.where(r2==0,0,r2*np.log(r2+1e-12))
def tps_fit(src,dst,lam=0.0):
    # maps dst -> src coordinates (for remap): fit f(dst)=src
    n=len(dst); d2=((dst[:,None,:]-dst[None,:,:])**2).sum(-1)
    K=_U(d2)+lam*np.eye(n); P=np.hstack([np.ones((n,1)),dst])
    A=np.zeros((n+3,n+3)); A[:n,:n]=K; A[:n,n:]=P; A[n:,:n]=P.T
    b=np.zeros((n+3,2)); b[:n]=src
    w=np.linalg.solve(A,b); return w,dst
def tps_eval(w,ctrl,pts):
    d2=((pts[:,None,:]-ctrl[None,:,:])**2).sum(-1)
    U=_U(d2); n=len(ctrl)
    return U@w[:n]+np.hstack([np.ones((len(pts),1)),pts])@w[n:]
def warp(img,pairs,out_w,out_h,lam=1.0,border=cv2.BORDER_REPLICATE):
    """pairs: list of ((sx,sy),(dx,dy)). img->out of size out_w,out_h"""
    s=np.array([p[0] for p in pairs],float); d=np.array([p[1] for p in pairs],float)
    w,c=tps_fit(s,d,lam)
    # evaluate on coarse grid then upsample
    gx=np.linspace(0,out_w-1,out_w//16+1); gy=np.linspace(0,out_h-1,out_h//16+1)
    X,Y=np.meshgrid(gx,gy); pts=np.stack([X.ravel(),Y.ravel()],1)
    m=tps_eval(w,c,pts).reshape(len(gy),len(gx),2)
    mx=cv2.resize(m[:,:,0].astype(np.float32),(out_w,out_h),interpolation=cv2.INTER_CUBIC)
    my=cv2.resize(m[:,:,1].astype(np.float32),(out_w,out_h),interpolation=cv2.INTER_CUBIC)
    return cv2.remap(img,mx,my,cv2.INTER_CUBIC,borderMode=border)
