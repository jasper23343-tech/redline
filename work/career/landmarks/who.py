"""Where a named thing stands: python -I who.py <id> <regex>  -> centre x,z length x width, turn of the long side"""
import json,sys,math,re,glob
from shapely.geometry import MultiPoint
dem=json.load(open('work/career/landmarks/dem.json'))
def rows(id,rx):
    D=dem[id];kx=111320*math.cos(math.radians(D['lat'])); E=[]
    for f in glob.glob(f'work/career/downloads/landmarks/osm/{id}*.json'): E+=json.load(open(f,encoding='utf8'))['elements']
    seen=set()
    for e in E:
        t=e.get('tags',{}); s=' '.join(f'{k}={v}' for k,v in t.items())
        if e['id'] in seen or not re.search(rx,s,re.I): continue
        seen.add(e['id'])
        g=[p for p in e.get('geometry',[]) if p] or [p for m in e.get('members',[]) for p in (m.get('geometry') or []) if p] or ([e] if 'lon' in e else [])
        if not g: continue
        P=[((p['lon']-D['lon'])*kx-D['cx'],(D['lat']-p['lat'])*111320-D['cz']) for p in g]
        r=MultiPoint(P).minimum_rotated_rectangle; c=r.centroid
        if r.geom_type=='Polygon':
            q=list(r.exterior.coords);a=(q[1][0]-q[0][0],q[1][1]-q[0][1]);b=(q[2][0]-q[1][0],q[2][1]-q[1][1]);a,b=(a,b) if math.hypot(*a)>math.hypot(*b) else (b,a); size=f'{math.hypot(*a):.0f}x{math.hypot(*b):.0f} yaw {math.atan2(a[1],a[0]):.2f}'
        else: size='point'
        n=t.get('name:en') or t.get('name') or ''
        yield (n+' '+next((k+'='+t[k] for k in('man_made','attraction','building','leisure','tourism','natural','historic','highway') if k in t),''))[:60],round(c.x),round(c.y),size,t.get('height',t.get('building:levels','')),e['id']
if __name__=='__main__':
    for r in list(rows(sys.argv[1],sys.argv[2]))[:int(sys.argv[3]) if len(sys.argv)>3 else 60]: print(*[str(v).encode('ascii','ignore').decode() for v in r],sep=' | ')
