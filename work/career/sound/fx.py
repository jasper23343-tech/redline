"""Builds public/career/audio/track.ogg (weather, tyres, crowd, impacts, pit) from the CC0 recordings."""
import json, numpy as np
from scipy.signal import butter, sosfiltfilt, resample
from bank import *
def f(x,kind,hz,order=3): return sosfiltfilt(butter(order,hz,kind,fs=SR,output='sos'),x)
def src(n,s,d): return load(SRC/n/'src.flac',s,d)
def norm(x,r): return x*r/rms(x)
def soft(x,p=0.8): return np.tanh(x/p)*p
def shot(x,a=0.002,b=0.08,peak=0.7):
    x=x-x.mean(); n,m=int(a*SR),int(b*SR); x=x.copy(); x[:n]*=np.linspace(0,1,n); x[-m:]*=np.linspace(1,0,m)**2; return x*peak/np.abs(x).max()
def onset(x,k=0.12): return max(0,int(np.argmax(np.abs(x)>k*np.abs(x).max()))-int(0.003*SR))
L={}
L['rain']=(norm(loop(level(f(src('rainheavy',60,9),'highpass',260)),6),.12),1)
L['roof']=(soft(norm(loop(f(src('rainroof',9,8),'highpass',180),6),.09)),1)
L['wind']=(norm(loop(level(f(src('windrumble',10,10),'highpass',45)),6,1),.16),1)
L['spray']=(norm(loop(level(src('hose',4,8)),5),.14),1)
L['squeal']=(norm(loop(level(f(src('skiddull',3.42,2.7),'highpass',420),.25),2,.4),.16),1)
L['scrub']=(norm(loop(level(f(src('skidchoice',24.2,3.6),'highpass',300),.3),2.6,.5),.16),1)
L['gravel']=(None,1)
base=level(f(src('skiddirt',2.6,2.9),'highpass',90),.3)
stones=src('stones',0,8.1); rng=np.random.default_rng(5)
hits=[stones[int(t*SR):int((t+.35)*SR)] for t in (2.72,5.0,7.2)]
g=norm(np.concatenate([base,base[::-1]])[:int(3.4*SR)],.12)
for _ in range(70):
    h=hits[rng.integers(3)]; i=rng.integers(0,len(h)-3000); h=h[i:i+2800]*np.hanning(2800)*rng.uniform(.1,.6)/np.abs(h).max(); p=rng.integers(0,len(g)-2800); g[p:p+2800]+=h
L['gravel']=(soft(norm(loop(g,2.8,.5),.15)),1)
L['crowd']=(norm(loop(level(src('crowdhuge',8,9),.8),7,1.2),.13),1)
L['cheer']=(norm(loop(level(src('crowdclap',44,10),.8),7,1.2),.13),1)
L['heli']=(norm(loop(level(f(src('helihover',44,8),'lowpass',5200),1),6,1),.14),1)
wr=src('wrench',23.0,7.4); a=onset(wr); run=wr[a:a+int(.62*SR)]; end=wr[int(6.55*SR):int(7.15*SR)]
j=int(.03*SR); w=np.linspace(0,1,j); gun=np.concatenate([run[:-j],run[-j:]*(1-w)+end[:j]*w,end[j:]]); L['gun']=(shot(f(gun,'highpass',250),b=.2,peak=.6),0)
air=src('airburst',12.6,1.0); L['jack']=(shot(air[onset(air):][:int(.55*SR)],b=.3,peak=.5),0)
bang=src('backfire',1.7,.6); o=onset(bang); L['bang']=(shot(f(bang[o:o+int(.16*SR)],'highpass',70),a=.0006,b=.13,peak=.8),0)
b2=src('backfire',5.7,.6); o=onset(b2); L['pop']=(shot(f(b2[o:o+int(.09*SR)],'highpass',180),a=.0005,b=.075,peak=.8),0)
c=src('crashheavy',0,2.4); o=onset(c); L['crash']=(shot(soft(c[o:o+int(1.5*SR)]*2),b=.6,peak=.85),0)
c=src('crashtires',6.95,1.9); L['tyres']=(shot(c[onset(c):][:int(1.4*SR)],b=.6,peak=.8),0)
for i,t in enumerate((37.95,40.1,42.8)):
    c=src('swipes',t,.8); L['hit%d'%i]=(shot(c[onset(c,.2):][:int(.5*SR)],b=.3,peak=.8),0)
c=src('swipes',18,2.4); L['scrape']=(norm(loop(level(f(c,'highpass',350),.2),1.6,.5),.14),1)
s=f(f(rng.normal(size=int(1.6*SR)),'highpass',600,2),'lowpass',2800,2); s*=1+.35*np.interp(np.arange(len(s)),np.arange(0,len(s),900),rng.uniform(-1,1,len(range(0,len(s),900)))); L['hiss']=(norm(loop(s,1.0,.3),.1),1)
c=src('slide',1.6,.5); o=onset(c); click=shot(f(c[o:o+int(.05*SR)],'highpass',300),a=.0003,b=.035,peak=.6); L['click']=(click,0)
c=src('button',6.35,.4); o=onset(c); L['key']=(shot(f(c[o:o+int(.06*SR)],'highpass',500),a=.0003,b=.045,peak=.6),0)
idx=write('track',{k:v for k,v in L.items() if k not in('hiss','click','key')},56)
json.dump(idx,open(ROOT/'work/career/sound/track.json','w'))
