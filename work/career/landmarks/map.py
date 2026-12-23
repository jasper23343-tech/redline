"""Turns the map data into the compact file the game reads. python -I map.py  ->  src/career/places/map.json
Units: metres from the length-weighted centre of the outline, x east, z south."""
import json,math,re,sys
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw
from shapely.geometry import Polygon,LineString,Point,box,MultiPolygon
from shapely.ops import polygonize,unary_union
from shapely.strtree import STRtree
from collections import deque
src=Path('work/career/downloads/landmarks/osm'); dem=json.load(open('work/career/landmarks/dem.json'))
raw={f['properties']['id']:f for f in json.load(open('work/career/landmarks/raw.json',encoding='utf8'))['features']}
# most buildings kept near the course and far away, farthest building of the first kind
caps={'mc-1929':(620,60,330),'sg-2008':(200,110,420),'us-2023':(330,60,420),'az-2016':(520,60,300),'au-1953':(260,110,300),'sa-2021':(170,60,420),'us-2022':(120,60,420),'br-1940':(420,130,420),'mx-1962':(420,60,360),'es-2026':(240,60,420),'ca-1978':(90,110,420)}
hero=json.load(open('work/career/landmarks/hero.json')) if Path('work/career/landmarks/hero.json').exists() else {}
def num(s):
    m=re.match(r'\s*([\d.]+)',str(s)); return float(m[1]) if m else 0
def rle(a):
    a=a.ravel(); out=[]; v=0; n=0
    for q in a:
        if q==v: n+=1
        else: out.append(n); v=q; n=1
    return out+[n]
res={}
for id,D in dem.items():
    f=src/f'{id}.json'
    lon,lat=D['lon'],D['lat']; kx=111320*math.cos(math.radians(lat)); ky=111320; cx,cz=D['cx'],D['cz']
    xy=lambda g:[((p['lon']-lon)*kx-cx,(lat-p['lat'])*ky-cz) for p in g if p]
    P=[((p[0]-lon)*kx-cx,(lat-p[1])*ky-cz) for p in raw[id]['geometry']['coordinates']]
    road=LineString(P)
    X0=D['x0'];Z0=D['z0'];X1=X0+(D['nx']-1)*60;Z1=Z0+(len(D['grid'])//D['nx']-1)*60
    base=min(D['road'])
    out=dict(at=[round(lon+cx/kx,6),round(lat-cz/ky,6)],b=[],named={})
    # hills: offsets to the lowest point of the road
    lo=min(D['road']); out['near']=dict(x=X0,z=Z0,n=D['nx'],s=60,h=[round(h-lo) for h in D['grid']]); out['far']=[[round(h-lo) for h in r] for r in D['far']]
    if f.exists():
        E=json.load(open(f,encoding='utf8'))['elements']; g=src/f'{id}.rel.json'
        if g.exists(): E=[e for e in E if e['type']!='relation']+json.load(open(g,encoding='utf8'))['elements']
        polys=[];coast=[];water=[]
        for e in E:
            t=e.get('tags',{})
            if e['type']=='way':
                g=xy(e.get('geometry',[])); shapes=[g] if len(g)>3 and g[0]==g[-1] else []
                if t.get('natural')=='coastline' and len(g)>1: coast.append(g)
            elif e['type']=='relation':
                ways=[LineString(xy(m['geometry'])) for m in e.get('members',[]) if m.get('role')!='inner' and len(m.get('geometry') or [])>1]
                inner=[LineString(xy(m['geometry'])) for m in e.get('members',[]) if m.get('role')=='inner' and len(m.get('geometry') or [])>1]
                try: shapes=[list(p.exterior.coords) for p in polygonize(unary_union(ways))] if ways else []
                except Exception: shapes=[]
            else: continue
            if t.get('natural')=='water' and t.get('water') not in('pool','fountain'):
                for s in shapes:
                    q=Polygon(s).buffer(0)
                    if e['type']=='relation' and inner:
                        dry=[p for p in polygonize(unary_union(inner)) if p.area>300]
                        if dry: q=q.difference(unary_union(dry).buffer(0))
                    if q.area>500: water.append(q)
            if 'building' in t and t['building'] not in('no','roof','grandstand','construction') or 'building:part' in t and 'height' in t:
                h=num(t.get('height',0)) or num(t.get('building:levels',0))*3.4+(1 if 'building:levels' in t else 0)
                for s in shapes:
                    q=Polygon(s)
                    if not q.is_valid: q=q.buffer(0)
                    if q.is_empty or q.geom_type!='Polygon': continue
                    polys.append([q,h,t,e['id']])
        # hero buildings are modelled by hand
        gone=hero.get(id,[])
        for q,h,t,i in polys:
            n=t.get('name')
            if n and (h>60 or 'attraction' in t or any(w in n for w in('Flyer','Casino','Hotel','Hôtel','Sphere','Tower','Stadium','Wing','Hall','Fair'))):
                c=q.centroid; out['named'][n]=[round(c.x),round(c.y),round(h)]
        near,far,mid=caps.get(id,(130,40,300))
        rows=[]
        tree=STRtree([p[0] for p in polys if 'building' in p[2]])
        for q,h,t,i in polys:
            c=q.centroid; name=t.get('name','')
            if any(math.hypot(c.x-g[0],c.y-g[1])<g[2] for g in gone): continue
            kind=t.get('building','part'); d=road.distance(q); a=q.area
            if a<45 or d<9: continue
            if not h:
                big=a>1200
                h={'house':7,'detached':7,'residential':10,'apartments':17,'garage':3,'garages':3,'shed':3,'hut':3,'industrial':9,'warehouse':9,'retail':7,'hotel':22,'office':20,'church':14}.get(kind,9 if big else 6.5)
                if id in('mc-1929','az-2016') and kind in('yes','apartments','residential') and a>140: h=17+((i*7)%9)
                if id in('br-1940','mx-1962') and a<400: h=6.5+(i%3)
            rows.append((d,h,a,q,t,kind,i))
        N=[r for r in rows if r[0]<mid]; F=[r for r in rows if r[0]>=mid and r[1]>38]
        N.sort(key=lambda r:-(r[1]+4)*math.sqrt(r[2])/(r[0]+25)); F.sort(key=lambda r:-r[1]**1.5*math.sqrt(r[2])/(r[0]+400))
        for d,h,a,q,t,kind,i in N[:near]+F[:far]:
            tol=1.0 if d<120 else 2.2 if d<mid else 5
            s=q.simplify(tol); s=s if s.geom_type=='Polygon' and s.area>30 else q
            c=list(s.exterior.coords)[:-1]
            if not Polygon(c).exterior.is_ccw: c=c[::-1]
            col=t.get('building:colour') or ''; col=int(col[1:],16) if re.fullmatch('#[0-9a-fA-F]{6}',col) else 0
            glass=1 if ('glass' in t.get('building:material','')) or h>75 else 0
            pitched=1 if (kind in('house','detached','residential','yes','church','farm','barn','chalet','hotel') and len(c)==4 and a<420 and h<13) or t.get('roof:shape') in('gabled','hipped') and len(c)==4 else 0
            pts=[]
            for p in c: pts+=[round(p[0]*2),round(p[1]*2)]
            rel=pts[:2]+[pts[k]-pts[k-2] for k in range(2,len(pts))]
            out['b'].append([round(h),glass+2*pitched,col]+rel)
        # water: near mask of 8 m cells and a far one of 80 m
        def mask(x0,z0,x1,z1,s,snap):
            nx=math.ceil((x1-x0)/s);nz=math.ceil((z1-z0)/s); im=Image.new('L',(nx,nz),0); dr=ImageDraw.Draw(im)
            to=lambda g:[((p[0]-x0)/s,(p[1]-z0)/s) for p in g]
            have=[c for c in coast if any(x0-s<p[0]<x1+s and z0-s<p[1]<z1+s for p in c)]
            if have:
                side=np.zeros((nz,nx),np.int8)
                for c in have: dr.line(to(c),fill=9,width=2)
                bar=np.asarray(im)>0
                votes=np.zeros((nz,nx),np.int16)
                for c in have:
                    for a,b in zip(c,c[1:]):
                        L=math.hypot(b[0]-a[0],b[1]-a[1]); 
                        if L<.5: continue
                        ux,uz=(b[0]-a[0])/L,(b[1]-a[1])/L
                        for k in np.arange(0,L,s*.7):
                            for sg in(1,-1):
                                # water lies to the right of a coastline; z points south, so right is (-uz, ux)
                                px=a[0]+ux*k-uz*sg*s*1.9; pz=a[1]+uz*k+ux*sg*s*1.9; i=int((px-x0)/s); j=int((pz-z0)/s)
                                if 0<=i<nx and 0<=j<nz and not bar[j,i]: votes[j,i]+=sg
                state=np.sign(votes).astype(np.int8); dq=deque(zip(*np.nonzero(state)))
                while dq:
                    j,i=dq.popleft()
                    for a,b in((j+1,i),(j-1,i),(j,i+1),(j,i-1)):
                        if 0<=a<nz and 0<=b<nx and not state[a,b] and not bar[a,b]: state[a,b]=state[j,i]; dq.append((a,b))
                for _ in range(2):
                    for j,i in zip(*np.nonzero(state==0)):
                        w=state[max(0,j-1):j+2,max(0,i-1):i+2].sum()
                        if w: state[j,i]=1 if w>0 else -1
                im=Image.fromarray(((state>0)*255).astype(np.uint8)); dr=ImageDraw.Draw(im)
            for w in water:
                if w.area<s*s*4: continue
                for g in ([w] if w.geom_type=='Polygon' else w.geoms):
                    dr.polygon(to(g.exterior.coords),fill=255)
                    for h in g.interiors: dr.polygon(to(h.coords),fill=0)
            m=(np.asarray(im)>127).astype(np.uint8)
            # the road and its surroundings stay dry
            for j,i in zip(*np.nonzero(m)):
                if s<20 and road.distance(Point(x0+(i+.5)*s,z0+(j+.5)*s))<16: m[j,i]=0
            return dict(x=round(x0),z=round(z0),n=nx,s=s,r=rle(m)),m.mean()
        m,share=mask(X0,Z0,X1,Z1,10,0); M,far_share=mask(-7000,-7000,7000,7000,100,0)
        if share>.002: out['water']=m
        if far_share>.004: out['sea']=M
        # shore walls near the course
        frame=box(*road.buffer(500).bounds); shore=[]
        for g in [LineString(c) for c in coast]+[LineString(w.exterior.coords) for w in water if w.geom_type=='Polygon' and w.area>8000]:
            for part in getattr(g.intersection(frame),'geoms',[g.intersection(frame)]):
                if part.geom_type!='LineString' or part.length<30: continue
                c=list(part.simplify(2.5).coords); pts=[]
                for p in c: pts+=[round(p[0]),round(p[1])]
                shore.append(pts[:2]+[pts[k]-pts[k-2] for k in range(2,len(pts))])
        if shore: out['shore']=shore
        if id=='it-1922':
            out['lines']=[]
            for e in E:
                t=e.get('tags',{})
                if e['type']=='way' and 'Sopraelevata' in t.get('name','') and len(e.get('geometry',[]))>3: out['lines'].append([round(v) for p in xy(e['geometry']) for v in p])
        print(id,'near',len(N),'far',len(F),'kept',len(out['b']),'corners',sum((len(b)-3)//2 for b in out['b']),'water %.3f %.3f'%(share,far_share),'bytes',len(json.dumps(out,separators=(',',':'))))
    res[id]=out
names={k:v.pop('named') for k,v in res.items()}
json.dump(names,open('work/career/landmarks/names.json','w',encoding='utf8'),ensure_ascii=False,indent=0)
Path('src/career/places').mkdir(exist_ok=True)
Path('src/career/places/map.json').write_text(json.dumps(res,separators=(',',':')))
print(Path('src/career/places/map.json').stat().st_size)
