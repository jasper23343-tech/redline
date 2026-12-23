"""python see.py <id> x z : lap shares where a spot (metres from the centre) is ahead of the car"""
import json,sys,math,numpy as np
id=sys.argv[1]; X,Z=map(float,sys.argv[2:4]); r=json.load(open('public/career/routes.json'))[id]; p=r['points']; p=p if isinstance(p[0],list) else list(zip(p[::2],p[1::2]))
p=np.array([q[:2] for q in p],float); n=len(p); d=np.hypot(*(np.roll(p,-1,0)-p).T); L=d.sum(); c=(p*((d+np.roll(d,1))/2)[:,None]).sum(0)/L; s=np.r_[0,np.cumsum(d)][:-1]/L; q=p-c; out=[]
for i in range(n):
    a=q[(i+3)%n]-q[i]; b=np.array([X,Z])-q[i]; ang=math.degrees(math.atan2(a[0]*b[1]-a[1]*b[0],a@b))
    if abs(ang)<24: out.append('%.2f(%d,%dm)'%(s[i],ang,np.hypot(*b)))
print(id,X,Z,*dict.fromkeys(out[::4]))
