"""spec.py out.png file[:start:dur] ...   spectrogram sheet"""
import sys,subprocess,numpy as np
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
from scipy.signal import spectrogram
def load(p,s=0,d=None,sr=48000):
    c=['ffmpeg','-v','error','-ss',str(s)]+(['-t',str(d)] if d else [])+['-i',p,'-ac','1','-ar',str(sr),'-f','f32le','-']
    return np.frombuffer(subprocess.run(c,capture_output=True).stdout,'<f4').copy()
if __name__=='__main__':
    out,top,*fs=sys.argv[1:]; top=float(top)
    fig,ax=plt.subplots(len(fs),1,figsize=(18,3.2*len(fs)),squeeze=False)
    for a,f in zip(ax[:,0],fs):
        q=f.split('@'); s,d=(list(map(float,q[1].split(',')))+[None])[:2] if len(q)>1 else (0,None)
        x=load(q[0],s,d); F,T,P=spectrogram(x,48000,nperseg=4096,noverlap=3072)
        n=F<top; a.pcolormesh(T+s,F[n],10*np.log10(P[n]+1e-12),vmin=-95,vmax=-35,cmap='magma',shading='auto',rasterized=True); a.set_title(f[-90:],fontsize=8)
    plt.tight_layout(); plt.savefig(out,dpi=60)
