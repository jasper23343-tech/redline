"""Follow each f1-circuits outline along the OpenStreetMap raceways, compare lengths, draw a sheet. python -I match.py [ids]"""
import sys; sys.stdout.reconfigure(encoding='utf8')
import json,math,heapq
from pathlib import Path
import numpy as np
root=Path(__file__).resolve().parents[3]
osm=root/'work/career/downloads/layouts/osm'
raw={f['properties']['id']:f for f in json.loads((root/'work/career/raw.json').read_text(encoding='utf8'))['features']}
SKIP={'us-2022':{1485453201}}
def dense(p,step,closed=True):
    p=np.asarray(p,float); q=np.vstack([p,p[:1]]) if closed else p
    d=np.r_[0,np.cumsum(np.hypot(*np.diff(q,axis=0).T))]; n=max(4,round(d[-1]/step)); s=np.linspace(0,d[-1],n,endpoint=not closed)
    return np.c_[np.interp(s,d,q[:,0]),np.interp(s,d,q[:,1])],d[-1]
def outline(id):
    f=raw[id]; c=f['geometry']['coordinates'][:-1]; o=c[0]; return o,project(c,o),f['properties']['length']
def project(c,o):
    k=111320*math.cos(math.radians(o[1])); return np.array([[(p[0]-o[0])*k,(o[1]-p[1])*111195] for p in c])
def network(id,o,skip=()):
    ways=[]
    for w in json.loads((osm/(id+'.json')).read_text(encoding='utf8'))['elements']:
        if w['type']=='way' and w['id'] not in skip: ways.append((w['id'],w['tags'],w['nodes'],project([(g['lon'],g['lat']) for g in w['geometry']],o)))
        if w['type']=='relation':
            for m in w['members']:
                if m['type']=='way' and 'geometry' in m and m['ref'] not in skip and m.get('role','') not in('pit_lane','pit'): ways.append((m['ref'],{'rel':w['tags'].get('name')},None,project([(g['lon'],g['lat']) for g in m['geometry']],o)))
    seen={}
    for w in ways:
        if w[0] not in seen or w[2]: seen[w[0]]=w
    return list(seen.values())
def follow(id,line,ways,scale=7.0,anchors=9):
    """cheapest closed path along the network that stays close to the outline"""
    ref,L=dense(line,4)
    near=lambda p:np.sqrt(((ref-p)**2).sum(1).min())
    P={};E={};pits=set()
    def key(q): return (round(q[0],1),round(q[1],1))
    for wid,t,nodes,g in ways:
        pit='pit' in (t.get('name','')+t.get('service','')+t.get('raceway','')+t.get('name:en','')).lower()
        one=t.get('oneway')=='yes'
        d,_=dense(g,6,False) if len(g)>1 else (g,0)
        # keep the original vertices
        pts=[g[0]]
        for a,b in zip(g[:-1],g[1:]):
            m=max(1,int(np.hypot(*(b-a))//12)); pts+=[a+(b-a)*(k+1)/m for k in range(m)]
        for a,b in zip(pts[:-1],pts[1:]):
            ka,kb=key(a),key(b); P[ka]=a;P[kb]=b
            l=float(np.hypot(*(b-a)))
            if pit: pits|={ka,kb}
            if l<.01: continue
            e=near((a+b)/2); c=l*(1+(e/scale)**2)*(3 if pit else 1)
            E.setdefault(ka,[]).append((kb,c)); E.setdefault(kb,[]).append((ka,c*(1.3 if one else 1)))
    ends=[key(g[0]) for *_,g in ways]+[key(g[-1]) for *_,g in ways]
    for i,a in enumerate(ends):
        for b in ends[i+1:]:
            l=float(np.hypot(*(P[a]-P[b])))
            if a!=b and l<6: E[a].append((b,l*2)); E[b].append((a,l*2))
    # the outline itself bridges pieces of road that are not mapped as raceway
    far,_=dense(line,12); fk=[('f',i) for i in range(len(far))]
    for i,q in enumerate(far): P[fk[i]]=q
    for i in range(len(far)):
        a,b=fk[i],fk[(i+1)%len(far)]; l=float(np.hypot(*(P[a]-P[b]))); E.setdefault(a,[]).append((b,l*5)); E.setdefault(b,[]).append((a,l*5))
    for a in set(ends)-pits:
        d=np.hypot(*(far-P[a]).T)
        for i in np.argsort(d)[:4]:
            if d[i]<25: E[a].append((fk[i],d[i]*5+20)); E[fk[i]].append((a,d[i]*5+20))
    ks=list(P); A=np.array([P[k] for k in ks]); pits|=set(fk)
    H=[[(P[v]-P[k])/(np.hypot(*(P[v]-P[k]))+1e-9) for v,_ in E.get(k,[])] for k in ks]
    good=[]
    for i in range(anchors):
        lo=int(len(ref)*i/anchors); best=None
        for j in range(lo,lo+len(ref)//anchors//2,3):
            r=j%len(ref); d=np.hypot(*(A-ref[r]).T); t=ref[(r+2)%len(ref)]-ref[r-2]; t/=np.hypot(*t)
            near5=[i for i in np.argsort(d)[:20] if ks[i] not in pits and any(abs(h@t)>.95 for h in H[i])]
            if not near5: continue
            m=int(near5[0])
            if best is None or d[m]<best[0]: best=(d[m],m)
        if best: good.append(ks[best[1]])
    out=[]
    for a,b in zip(good,good[1:]+good[:1]):
        dist={a:0};prev={};h=[(0,a)]
        while h:
            d,u=heapq.heappop(h)
            if u==b: break
            if d>dist[u]: continue
            for v,c in E[u]:
                if d+c<dist.get(v,1e18): dist[v]=d+c;prev[v]=u;heapq.heappush(h,(d+c,v))
        if b not in dist: return None
        s=[b]
        while s[-1]!=a: s.append(prev[s[-1]])
        out+=s[::-1][:-1]
    # drop excursions: when a node comes back, cut the shorter part between the two visits
    k=0
    while k<len(out):
        j=max(i for i,v in enumerate(out) if v==out[k])
        if j>k: out=out[:k]+out[j:] if j-k<60 else out[k:j] if j-k>len(out)-60 else out; k+=1; continue
        k+=1
    return np.array([P[k] for k in out])
def signed(p): x,y=np.asarray(p).T; return float((x*np.roll(y,-1)-np.roll(x,-1)*y).sum()/2)
class Sheet:
    def __init__(self,pts,size=1300,pad=30):
        from PIL import Image,ImageDraw
        pts=np.asarray(pts); self.lo=pts.min(0); self.k=(size-2*pad)/max(pts.max(0)-self.lo); self.pad=pad
        w,h=((pts.max(0)-self.lo)*self.k+2*pad).astype(int); self.im=Image.new('RGB',(int(w),int(h)),'white'); self.d=ImageDraw.Draw(self.im)
    def at(self,p): return [tuple(q) for q in (np.asarray(p).reshape(-1,2)-self.lo)*self.k+self.pad]
    def line(self,p,color,w=1,closed=False): q=self.at(p); self.d.line(q+q[:1] if closed else q,fill=color,width=int(w),joint='curve')
    def dot(self,p,color,r=4): x,y=self.at(p)[0]; self.d.ellipse([x-r,y-r,x+r,y+r],fill=color)
    def text(self,p,t,color='black'): self.d.text(self.at(p)[0],t,fill=color)
    def arrow(self,a,b,color):
        (x,y),(u,v)=self.at([a,b]); n=math.hypot(u-x,v-y) or 1; dx,dy=(u-x)/n,(v-y)/n
        self.d.polygon([(u,v),(u-9*dx+4*dy,v-9*dy-4*dx),(u-9*dx-4*dy,v-9*dy+4*dx)],fill=color)
def draw(name,ways,line=None,m=None,labels=True):
    s=Sheet(np.vstack([g for *_,g in ways]+([line] if line is not None else [])))
    for wid,t,n,g in ways:
        s.line(g,'#bbbbbb',3)
        if t.get('oneway')=='yes' and len(g)>1: s.arrow(g[len(g)//2-1],g[len(g)//2],'green')
        if labels and (len(g)>3 or m is None): s.text(g[len(g)//2],str(wid)+' '+t.get('name','')[:14].encode('ascii','ignore').decode())
    if line is not None: s.line(line,'red',1,True); s.dot(line[0],'red'); s.arrow(line[0],line[2],'red')
    if m is not None: s.line(m,'blue',1,True)
    s.im.save(root/f'work/career/out/layouts/{name}.png')
if __name__=='__main__':
    ids=sys.argv[1:] or sorted(p.stem for p in osm.glob('*-*.json'))
    for id in ids:
        if id not in raw: continue
        o,line,L=outline(id); ways=network(id,o,SKIP.get(id,()))
        if not ways: print(id,'no ways'); continue
        m=follow(id,line,ways); draw('match-'+id,ways,line,m)
        if m is None: print(id,'NO LOOP',len(ways)); continue
        ref,rl=dense(line,3); md,ml=dense(m,3)
        e=np.array([np.sqrt(((ref-p)**2).sum(1).min()) for p in md]); f=np.array([np.sqrt(((md-p)**2).sum(1).min()) for p in ref])
        print(id,'official',L,'outline',round(rl),'osm',round(ml),f'{ml/L-1:+.2%}','off mean',e.mean().round(1),'max',e.max().round(1),f.max().round(1),'vertices',len(m),'start gap',np.hypot(*m.T).min().round(1),flush=True)
