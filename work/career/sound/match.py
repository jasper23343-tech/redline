"""Band shapes of real engines (measured, never copied) and a gentle correction of the rendered engines towards them."""
import numpy as np
from scipy.signal import welch
from bank import *
BANDS=np.array([63*2**(i/3) for i in range(22)])   # to 8 kHz
REF={'v10':[('ref-rb1/src.ogg',17.8,3.2),('ref-fw18/src.ogg',4.6,2.4)],'six':[('r34/src.opus',17.6,1.6)],'two':[('twostroke/src.flac',20,3.6)]}
WHO=['two','six','v10','v10','v10']
def bands(x):
    F,P=welch(x,SR,nperseg=8192); return np.array([10*np.log10(P[(F>=b/2**(1/6))&(F<b*2**(1/6))].sum()+1e-14) for b in BANDS])
def norm(b): return b-10*np.log10(np.sum(10**(b/10)))
_c={}
def ref(k):
    w=WHO[k]
    if w not in _c: _c[w]=norm(np.mean([norm(bands(load(SRC/p,s,d))) for p,s,d in REF[w]],0))
    return _c[w]
def tone(x,lo=150,hi=3000):
    """strongest comb spacing, and how far the peaks stand above the floor"""
    n=len(x); X=np.abs(np.fft.rfft(x*np.hanning(n)))**2; F=np.fft.rfftfreq(n,1/SR); s=(F>lo)&(F<hi); p=10*np.log10(X[s]+1e-12)
    return float(np.percentile(p,98)-np.percentile(p,30))
def eqs(k):
    from engines import render,REV
    key=('eq',k)
    if key in _c: return _c[key]
    x=np.concatenate([render(k,u,1)[0] for u in (.7,.85,1.0)]); d=ref(k)-norm(bands(x))
    # the turbo cars are duller than a V10, old recordings lose the bottom and the very top
    tilt=np.array([0]*22,float)
    if k in (3,4): tilt=-2.6*np.maximum(0,np.log2(BANDS/2200))
    if k<2: tilt=2.4*np.maximum(0,np.log2(BANDS/700))
    d=d+tilt; d=np.convolve(np.pad(d,3,mode='edge'),np.array([1,2,3,4,3,2,1])/16,'valid'); d=np.clip(d,-9,7)*.6
    d[BANDS<110]=0
    f=lambda F,u,load:10**(np.interp(np.log2(np.maximum(F,20)),np.log2(BANDS),d)/20)
    _c[key]=f; return f
if __name__=='__main__':
    from engines import render
    np.set_printoptions(precision=0,suppress=True,linewidth=220); print('     ',BANDS.astype(int))
    for w,l in REF.items():
        for p,s,d in l: x=load(SRC/p,s,d); print(w,norm(bands(x)),'peak over floor',round(tone(x[SR:SR+24000]),1))
    from scipy.signal import find_peaks
    for k in range(5):
        print(k,'ref',ref(k))
        for u,l in ((.85,1),(.55,1),(.55,0)):
            x=render(k,u,l,eq=eqs(k))[0]; n=len(x); X=np.abs(np.fft.rfft(x)); X=20*np.log10(X/X.max()+1e-9); F=np.fft.rfftfreq(n,1/SR)
            pk,_=find_peaks(X[F<2600],height=-24,distance=int(20/F[1])); print(k,u,l,norm(bands(x)),'crest',round(np.abs(x).max()/rms(x),1),'floor',round(tone(x[:24000]),1)); print('    ',' '.join('%d:%d'%(F[i],X[i]) for i in pk))
