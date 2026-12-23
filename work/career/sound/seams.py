"""Loop joins after encoding: the step across each join against the usual step inside the loop, at 48 and 44.1 kHz."""
I=lambda q:int(round(q))
import json,subprocess,numpy as np
from bank import OUT,ROOT
D=ROOT/'work/career/sound'; t=json.load(open(D/'track.json')); e=json.load(open(D/'engines.json')); worst={}
for sr in (48000,44100,32000):
    u=sr/300; w=[]
    def dec(n): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',str(OUT/n),'-ac','1','-ar',str(sr),'-f','f32le','-'],capture_output=True).stdout,'<f4')
    def chk(tag,x,a,n):
        s=x[I(a*u):I((a+n)*u)].copy(); f=I(3*u); s[:f]+=(x[I((a+n)*u):I((a+n)*u)+f]-s[:f])*(1-np.arange(f)/f); y=np.concatenate([s[-400:],s[:400]]); d2=np.abs(np.diff(y,2)); inner=np.abs(np.diff(s,2)); w.append((round(float(d2[396:402].max()/np.percentile(inner,99.9)),2),tag,round(float(np.abs(s).max()),2)))
    x=dec('track.ogg'); [chk(k,x,v[0],v[1]) for k,v in t.items() if v[2]]
    for k in range(5):
        x=dec(f'engine{k}.ogg'); [chk(f'{k}{s}{i}',x,*v) for s in 'ab' for i,v in enumerate(e[str(k)][s])]
    w.sort(reverse=True); print(sr,'step at the join / 99.9th percentile step inside, worst:',w[:5],'loudest peak',max(q[2] for q in w))
