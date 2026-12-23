"""Builds public/career/audio/engine<k>.ogg: on and off throttle loops at six rev points for each class.
Firing pulses go through exhaust and body resonances. Every filter is circular, so a loop joins itself exactly."""
import json, sys, numpy as np
from bank import *
REV=[.24,.4,.55,.7,.85,1.0]
RED=[15000,7000,8000,8750,13000]
# firing angles as a part of the working cycle, cylinder strength, exhaust group
V6=[(i/6,g,i) for i,g in enumerate((1,.84,1.1,.9,1.13,.8))]
CLASS=[
 dict(two=True, fire=[(0,1,0)],                                      wide=.17, runner=.62, tail=.24, ring=.5, body=[(330,.6,5),(1150,.45,8),(2500,.4,6)], cut=5200, rasp=.16, mech=.025, half=0),
 dict(two=False,fire=[(0,1,0),(.25,.84,1),(.5,1.1,2),(.75,.9,3)],   wide=.30, runner=.75, tail=1.5, ring=.42,body=[(170,.5,5),(520,.45,5),(1500,.5,4)],  cut=3600, rasp=.13, mech=.025, half=.05),
 dict(two=False,fire=V6,                                             wide=.30, runner=.55, tail=1.1, ring=.45,body=[(260,.5,4),(820,.45,6),(2100,.45,6)], cut=5200, rasp=.16, mech=.025, half=.07),
 dict(two=False,fire=V6,                                             wide=.34, runner=.5,  tail=.95, ring=.4, body=[(210,.5,5),(700,.45,5),(1700,.5,4)],  cut=4000, rasp=.13, mech=.025, half=.08),
 dict(two=False,fire=V6,                                             wide=.36, runner=.42, tail=.8,  ring=.38,body=[(280,.5,4),(620,.4,5),(1900,.5,4)],  cut=4200, rasp=.13, mech=.03, half=.08),
]
C=560. # speed of sound in hot exhaust gas
def res(F,parts):
    g=np.zeros_like(F); lf=np.log2(np.maximum(F,20))
    for f,w,db in parts: g+=db*np.exp(-((lf-np.log2(f))/w)**2/2)
    return 10**(g/20)
def comb(F,length,r,damp=2500.):
    k=r/np.sqrt(1+(F/damp)**2); return 1/(1+k*np.exp(-2j*np.pi*F*2*length/C))
def render(k,u,load,sec=1.8,seed=0,eq=None):
    c=CLASS[k]; rng=np.random.default_rng(1000*k+int(u*100)+(0 if load>.5 else 7)+seed)
    n=grid(sec*SR); per=1 if c['two'] else 2; cyc=max(4,round(n/SR*RED[k]*u/60/per))
    # two-strokes fire on every other turn with the throttle shut
    rpm=cyc*per*60*SR/n; T=n/SR/cyc; F=np.fft.rfftfreq(n,1/SR); w=2j*np.pi*F
    on=load>.5; onpipe=1/(1+np.exp(-(u-.62)*14)) if c['two'] else 0
    ev=[]
    for i in range(cyc):
        whole=1+rng.normal()*(.03 if on else .13)
        for ph,g,b in c['fire']:
            a=g*whole*(1+rng.normal()*(.03 if on else .14))
            if c['two'] and not on: a*=1.25 if i%2 else .35
            ev.append(((i+ph+rng.normal()*(.0007 if on else .002))*T,max(.05,a),b))
    fire=len(c['fire'])/T
    tau=c['wide']*T/len(c['fire'])*(.4 if c['two'] and on and onpipe>.5 else .42)*(1 if on else 1.7)
    pulse=1/(1+w*tau)**2*(1-np.exp(-w*tau*3.2)*.72)
    X=0; low=F<14000; G=F[low]; gw=w[low]
    # unequal headers: each cylinder has its own pipe, which is what fills in the half orders
    spread=(0,.19,-.13,.26,-.21,.08)
    for b in range(6):
        e=[(t,a) for t,a,g in ev if g==b]
        if not e: continue
        t=np.array([q[0] for q in e]); a=np.array([q[1] for q in e]); S=np.zeros(len(G),complex)
        # exact fractional spike train
        for i in range(0,len(G),4096): S[i:i+4096]=np.exp(-gw[i:i+4096,None]*(t+.0011*spread[b])[None])@a
        X=X+S*comb(G,c['runner']*(1+spread[b]),c['ring'])*(1+.5*np.exp(-(np.log2(np.maximum(G,20)/(620*(1+2*spread[b])))/.35)**2))
    X=np.concatenate([X,np.zeros(len(F)-len(G))])
    dry=np.fft.irfft(X*pulse,n); env=np.maximum(np.fft.irfft(X/(1+w*tau*1.3)**2,n),0); env/=env.mean()+1e-9
    hiss=rng.normal(size=n); N=np.fft.rfft(hiss*env**1.2)*res(F,[(1900,.9,10)])/(1+(F/(3200+2600*load))**4)**.5
    Y=np.fft.rfft(dry/rms(dry))*comb(F,c['tail'],c['ring']*.8,1800)*(w/(w+2*np.pi*260))
    y=np.fft.irfft(Y,n); y/=rms(y); nz=np.fft.irfft(N,n); nz/=rms(nz)
    y=y+nz*c['rasp']*(1 if on else .9)
    drive=(1.0+.9*load); y=np.tanh(y*drive*.55)/.55/drive
    Z=np.fft.rfft(y)*res(F,c['body'])
    cut=c['cut']*(.62+.38*u)*(1 if on else .55)*(1+.25*onpipe); Z/=(1+(F/cut)**4)**.5*(1+(F/9000)**8)**.5
    Z*=(F/np.sqrt(F*F+75**2))**2
    if eq is not None: Z*=eq(F,u,load)
    y=np.fft.irfft(Z,n)
    # valve gear and gears: quiet, tied to the crank
    m=np.zeros(n); t=np.arange(n)/SR
    for order,a in ((14.5,.5),(23,1),(37,.6)):
        h=round(order*per*cyc)/(n/SR)
        if h<8500: m+=a*np.sin(2*np.pi*h*t+rng.uniform(0,6))*(1+.4*env/env.max())
    y=y/rms(y)+m*c['mech']*(1 if on else 1.4)
    # every loop starts with its firing harmonic at the same phase, so neighbours add up when they are mixed
    h=cyc*len(c['fire']); ph=np.angle(np.fft.rfft(y)[h]); y=np.roll(y,int(round(ph/(2*np.pi)*n/h)))
    return y/rms(y)*(.17 if on else .13),rpm
if __name__=='__main__':
    from match import eqs
    idx={}
    for k in range(5):
        clips={}; rpms=[]
        for i,u in enumerate(REV):
            for s,load in (('a',1),('b',0)):
                y,rpm=render(k,u,load,eq=eqs(k)); p=np.abs(y).max()
                if p>.9: y=np.tanh(y/.8)*.8
                clips[s+str(i)]=(y,1)
            rpms.append(round(rpm/RED[k],5))
        ix=write(f'engine{k}',clips,72); idx[k]=dict(rev=rpms,**{s:[ix[s+str(i)][:2] for i in range(6)] for s in 'ab'})
    json.dump(idx,open(ROOT/'work/career/sound/engines.json','w')); import ts
