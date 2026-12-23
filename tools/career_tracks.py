"""Real circuit centrelines for the career: public/career/routes.json. Run: python -I tools/career_tracks.py [ids] [--dry]

Roads: OpenStreetMap raceways (ODbL 1.0, (c) OpenStreetMap contributors), read through the Overpass API
(work/career/layouts/fetch.py saves them).
Guide lines, start lines and gaps in the map: Tomislav Bacinger's f1-circuits (MIT).
Every outline is rounded to a drivable corner radius and fitted to the official lap length.
"""
import sys; sys.stdout.reconfigure(encoding='utf8')
import heapq,json,math
from pathlib import Path
import numpy as np
root=Path(__file__).resolve().parents[1]
osm=root/'work/career/downloads/layouts/osm'
raw={f['properties']['id']:f for f in json.loads((root/'work/career/raw.json').read_text(encoding='utf8'))['features']}

# official lap length in metres, 2026
LENGTH={'au-1953':5278,'cn-2004':5451,'jp-1962':5807,'bh-2002':5412,'sa-2021':6174,'us-2022':5412,'ca-1978':4361,'mc-1929':3337,'es-1991':4657,
 'at-1969':4326,'gb-1948':5891,'be-1925':7004,'hu-1986':4381,'nl-1948':4259,'it-1922':5793,'es-2026':5414,'az-2016':6003,'sg-2008':4927,
 'us-2012':5513,'mx-1962':4304,'br-1940':4309,'us-2023':6201,'qa-2004':5419,'ae-2009':5281,'it-1914':5245,'de-1932':4574,'it-1953':4909,
 'it-1972':4226,'it-1951':4085,'k1':1200,'k2':1360,'k3':1234,'k4':1300}
FILES={'k1':'lonato','k2':'genk','k3':'kristianstad','k4':'franciacorta'}
# roads that would be a wrong short cut
SKIP={'us-2022':{1485453201}}
# outlines that run against the racing direction
REVERSE={'sg-2008','k4'}
# circuits without an f1-circuits outline: raceways in lap order
ORDER={
 'it-1972':[624263851,624263855,230354596,624263850,624263854,624263849,624263853,624263848,1784572,624263852,624263860,624263859,624263858,624263845,624263847,624263844,624263857,624263846,624263856],
 'it-1951':[1499656409,1499656395,1499656396,1499656397,1499656398,1499656399,624366422,1499656401,1499656400,1499656402,1499656403,1499937318,1499937317,1499656404,1499656405,1499656406,1499656408,1499656407,1499656410,1499656394],
 'k1':[75490872],'k2':[67660672],'k3':[87888593],'k4':[1474753154]}
# tightest corner on the centreline, where it is under 12 m
TIGHT={'mc-1929':9}
# start line where the outline has none or an old one: (lon, lat, metres further along the lap)
START={'k1': (10.505329, 45.42459, 0), 'k2': (5.564198, 50.9885, 0), 'k3': (14.12345, 55.985935, 0), 'k4': (10.003743, 45.516181, 0), 'it-1972': (12.68412, 43.96212, 0), 'it-1951': (12.36891, 42.15768, 0), 'gb-1948': (-1.02211, 52.06942, 0), 'mc-1929': (7.42123, 43.73522, 0)}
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
        if j>k:
            part=np.array([P[v] for v in out[k:j+1]]); l=np.hypot(*np.diff(part,axis=0).T).sum()
            if l<350: out=out[:k]+out[j:]
            elif l>L-350: out=out[k:j]
        k+=1
    return np.array([P[k] for k in out])
def signed(p): x,y=np.asarray(p).T; return float((x*np.roll(y,-1)-np.roll(x,-1)*y).sum()/2)

def smooth(p,step,sigma,radius,passes=4000):
    """round the drawn polygon: a Gaussian, then more wherever a corner is tighter than `radius`"""
    n=len(p); k=np.fft.fftfreq(n,step)*2*math.pi; g=np.exp(-(k*sigma)**2/2)
    f=np.fft.fft(p[:,0]+1j*p[:,1]); z=np.fft.ifft(f*g); r=max(2,round(6/step))
    # straights and fast bends lose the wobble of hand-placed map points, tight corners keep their shape
    soft=np.fft.ifft(f*np.exp(-(k*sigma*3.5)**2/2)); t=np.angle(np.roll(soft,-r)-soft)-np.angle(soft-np.roll(soft,r))
    kap=np.abs(np.angle(np.exp(1j*t)))/(r*step); near=kap*radius*14
    for _ in range(int(4*sigma/step)): near=np.maximum(near,np.maximum(np.roll(near,1),np.roll(near,-1))*.96)
    w=np.clip(near-.6,0,1); w=w*w*(3-2*w); w=np.fft.ifft(np.fft.fft(w)*np.exp(-(k*sigma*1.5)**2/2)).real
    z=z*w+soft*(1-w)
    for _ in range(passes):
        a=np.roll(z,r)-z; b=np.roll(z,-r)-z; c=np.roll(z,-r)-np.roll(z,r)
        kap=2*np.abs(a.real*b.imag-a.imag*b.real)/(np.abs(a)*np.abs(b)*np.abs(c)+1e-9)
        bad=kap>1/radius
        if not bad.any(): break
        for j in range(1,r+2): bad|=np.roll(bad,1)|np.roll(bad,-1)
        z=np.where(bad,z*.5+(np.roll(z,1)+np.roll(z,-1))*.25,z)
    return np.c_[z.real,z.imag]
def measure(p): return float(np.hypot(*(np.roll(p,-1,0)-p).T).sum())
def fit(p,want,most):
    """mapped lines cut corners and rounding cuts them more: move corners outwards until the length is right, scale what is left"""
    t=np.roll(p,-1,0)-np.roll(p,1,0); a=np.unwrap(np.arctan2(t[:,1],t[:,0])); k=np.roll(a,-2)-np.roll(a,2); k=np.arctan2(np.sin(k),np.cos(k))/(4*measure(p)/len(p))
    w=np.tanh(k*30)
    for _ in range(12): w=w*.5+(np.roll(w,1)+np.roll(w,-1))*.25
    nx=np.c_[np.sin(a),-np.cos(a)]*w[:,None]; lo,hi=-most,most
    for _ in range(30):
        m=(lo+hi)/2
        if measure(p+nx*m)<want: lo=m
        else: hi=m
    q=p+nx*lo; return q*want/measure(q),lo,want/measure(q)-1
def thin(p,step):
    """keep more points in corners than on straights"""
    n=len(p); a=np.roll(p,3,0)-p; b=np.roll(p,-3,0)-p; c=np.roll(p,-3,0)-np.roll(p,3,0)
    k=2*np.abs(a[:,0]*b[:,1]-a[:,1]*b[:,0])/(np.hypot(*a.T)*np.hypot(*b.T)*np.hypot(*c.T)+1e-9); out=[0]; at=0.
    for i in range(1,n):
        at+=step
        if at>=min(35,max(4,math.sqrt(.8/max(1e-6,k[max(0,i-3):i+8].max() if i+8<n else k[i-3:].max())))): out.append(i); at=0
    if n-out[-1]<3: out.pop()
    return p[out]
def build(id):
    kart=id[0]=='k'; want=LENGTH[id]; note=''
    if id in ORDER:
        els={w['id']:w for w in json.loads((osm/(FILES.get(id,id)+'.json')).read_text(encoding='utf8'))['elements'] if w['type']=='way'}
        g0=els[ORDER[id][0]]['geometry'][0]; o=(g0['lon'],g0['lat'])
        if kart: line=project([(g['lon'],g['lat']) for g in els[ORDER[id][0]]['geometry']],o)[:-1]
        else:
            ways=[w for w in network(id,o) if w[0] in ORDER[id]]; by={w[0]:w[3] for w in ways}
            line=follow(id,np.vstack([by[i] for i in ORDER[id]]),ways,anchors=12)
        if id=='k3': line=np.delete(line,KINK,0)
        ref=line
    else:
        o,ref,_=outline(id); line=follow(id,ref,network(id,o,SKIP.get(id,())),anchors=20 if id=='sg-2008' else 9)
    if id in REVERSE: line=line[::-1]; ref=ref[::-1]
    osm_length=dense(line,2)[1]; p,_=dense(line,1 if kart else 2); step=1 if kart else 2
    at=np.zeros(2); on=0
    if id in START: lon,lat,on=START[id]; at=project([(lon,lat)],o)[0]
    d=np.hypot(*(p-at).T); p=np.roll(p,-(int(d.argmin())+round(on/step)),0)
    q=smooth(p,step,3 if kart else 6,8 if kart else TIGHT.get(id,12))
    q,out,scale=fit(q,want,3.5 if kart else 3)
    pts=thin(q,step); pts=pts-pts[0]
    print(f'{id:8} official {want} map {osm_length:.0f} ({osm_length/want-1:+.2%}) corners out {out:+.1f} m, scale {scale:+.2%}, start moved {d.min():.0f} m, {"clockwise" if signed(q)>0 else "anticlockwise"}, points {len(pts)}',flush=True)
    return dict(length=want,points=[[round(float(x),2),round(float(z),2)] for x,z in pts]),o,line,q
KINK=list(range(30,38)) # disused chicane, the kerbs now run straight past it
if __name__=='__main__':
    ids=[a for a in sys.argv[1:] if a[0]!='-'] or list(LENGTH)
    to=root/'public/career/routes.json'; data=json.loads(to.read_text()) if len(ids)<len(LENGTH) else {}
    for id in ids: data[id]=build(id)[0]
    if '--dry' not in sys.argv: to.write_text(json.dumps(data,separators=(',',':')))
