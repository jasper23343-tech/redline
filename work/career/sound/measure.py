"""measure.py name ...  loudness, true peak, clicks, pitch against revs for renders in work/career/out/sound"""
import sys,json,re,subprocess,numpy as np
from bank import ROOT,SR
D=ROOT/'work/career/out/sound'; RED=[15000,7000,8000,8750,13000]; FIRE=[1,2,3,3,3]
for name in sys.argv[1:]:
    f=D/(name+'.wav'); e=subprocess.run(['ffmpeg','-hide_banner','-i',str(f),'-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr
    s=e[e.rindex('Summary:'):]; I,LRA,PK=[re.search(p,s).group(1) for p in (r'I:\s+(-?[\d.]+)',r'LRA:\s+(-?[\d.]+)',r'Peak:\s+(-?[\d.]+)')]
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',str(f),'-f','f32le','-ac','2','-ar','48000','-'],capture_output=True).stdout,'<f4').reshape(-1,2); m=x.mean(1)
    # a click is a jump in the second difference far above its surroundings
    d=np.abs(np.diff(m,2)); w=960; n=len(d)//w; b=d[:n*w].reshape(n,w); r=b.max(1)/(np.median(b,1)+1e-5); clicks=np.where((r>28)&(b.max(1)>.06))[0]*w/SR
    F=np.fft.rfftfreq(48000,1/SR); X=np.mean([np.abs(np.fft.rfft(m[i:i+48000]*np.hanning(48000)))**2 for i in range(0,len(m)-48000,24000)],0); tot=X.sum(); band=lambda a,c:10*np.log10(X[(F>=a)&(F<c)].sum()/tot+1e-12)
    print(f'{name}: {I} LUFS, range {LRA}, true peak {PK} dB, nan {np.isnan(x).any()}, bands <200 {band(0,200):.1f} 200-1k {band(200,1000):.1f} 1-3k {band(1000,3000):.1f} 3-6k {band(3000,6000):.1f} >6k {band(6000,24000):.1f}, clicks {len(clicks)} {np.round(clicks[:8],2)}')
    if name.startswith('solo'):
        k=int(name[4]); log=json.load(open(D/(name+'.json'))); err=[]
        for i in range(8,len(log)-8,6):
            t=log[i][0]; seg=[l[1] for l in log[i-5:i+6]]
            if max(seg)-min(seg)>.02 or log[i][2]<.4: continue
            y=m[int((t-.06)*SR):int((t+.06)*SR)]; Y=np.abs(np.fft.rfft(y*np.hanning(len(y)),1<<17)); fr=np.fft.rfftfreq(1<<17,1/SR); want=np.mean(seg)*RED[k]/60*FIRE[k]
            s_=(fr>want*.9)&(fr<want*1.1); err.append(1200*np.log2(fr[s_][np.argmax(Y[s_])]/want))
        if err: print('   pitch against revs: median %.0f cents, 90%% within %.0f cents, %d points'%(np.median(err),np.percentile(np.abs(err),90),len(err)))
