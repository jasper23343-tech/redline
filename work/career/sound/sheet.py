"""sheet.py out.png title=wav ...  spectrograms with the revs from the log drawn over the firing frequency"""
import sys,json,numpy as np
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
from scipy.signal import spectrogram
from spec import load
from bank import ROOT
D=ROOT/'work/career/out/sound'; RED=[15000,7000,8000,8750,13000]; FIRE=[1,2,3,3,3]
jobs=[a.split('=') for a in sys.argv[2:]]; fig,ax=plt.subplots(len(jobs),1,figsize=(17,3.1*len(jobs)),squeeze=False)
for a,(title,n) in zip(ax[:,0],jobs):
    x=load(str(D/(n+'.wav'))); F,T,P=spectrogram(x,48000,nperseg=4096,noverlap=3072); s=F<6000
    a.pcolormesh(T,F[s],10*np.log10(P[s]+1e-12),vmin=-95,vmax=-38,cmap='magma',shading='auto',rasterized=True); a.set_title(title,fontsize=10,loc='left'); a.set_ylabel('Hz')
    k=int(n[-1]); L=json.load(open(D/(n+'.json'))); a.plot([l[0] for l in L],[l[1]*RED[k]/60*FIRE[k] for l in L],color='cyan',lw=.7,ls=':')
ax[-1,0].set_xlabel('seconds'); plt.tight_layout(); plt.savefig(sys.argv[1],dpi=75)
