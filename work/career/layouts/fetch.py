"""OpenStreetMap raceways around each circuit (ODbL), one small Overpass query each. python -I fetch.py [ids]"""
import sys; sys.stdout.reconfigure(encoding="utf8")
import json,subprocess,sys,time
from pathlib import Path
root=Path(__file__).resolve().parents[3]
out=root/'work/career/downloads/layouts/osm'; out.mkdir(parents=True,exist_ok=True)
boxes={}
for f in json.loads((root/'work/career/raw.json').read_text(encoding='utf8'))['features']:
    c=f['geometry']['coordinates']; xs=[p[0] for p in c]; ys=[p[1] for p in c]
    boxes[f['properties']['id']]=(min(ys)-.003,min(xs)-.004,max(ys)+.003,max(xs)+.004)
def kart(la,lo,r=.008): return (la-r,lo-r*1.4,la+r,lo+r*1.4)
boxes.update(lonato=kart(45.4433,10.4925,.01),genk=kart(50.9890,5.5620,.01),kristianstad=kart(56.0137,14.0890,.02),franciacorta=kart(45.5170,10.0110,.012),
 zuera=kart(41.8290,-.7880,.02),pfi=kart(53.0420,-.6700,.02),portimao=kart(37.2330,-8.6310,.012),wackersdorf=kart(49.3270,12.1830,.02),lemans=kart(47.9430,.2100,.015),sarno=kart(40.8330,14.5790,.02))

boxes.update({'it-1972':kart(43.9614,12.6842,.012),'it-1951':kart(42.1570,12.3700,.015)})
career='au-1953 cn-2004 jp-1962 bh-2002 sa-2021 us-2022 ca-1978 mc-1929 es-1991 at-1969 gb-1948 be-1925 hu-1986 nl-1948 it-1922 es-2026 az-2016 sg-2008 us-2012 mx-1962 br-1940 us-2023 qa-2004 ae-2009 it-1914 de-1932 it-1953 it-1972 it-1951'.split()
groups=[['lonato','genk','kristianstad','franciacorta','it-1972','it-1951'],['zuera','pfi','portimao','wackersdorf','sarno']]
rest=career
for k in range(0,len(rest),7): groups.append(rest[k:k+7])
def inside(e,b):
    g=e.get('geometry') or [p for m in e.get('members',[]) for p in m.get('geometry',[])]
    return any(p and b[0]<=p['lat']<=b[2] and b[1]<=p['lon']<=b[3] for p in g)
for group in groups:
    ids=[i for i in group if not (out/(i+'.json')).exists()]
    if not ids: continue
    q='[out:json][timeout:90];('+''.join(f"way[highway=raceway]({b});rel[type=circuit]({b});" for b in (','.join(f'{v:.5f}' for v in boxes[i]) for i in ids))+');out body geom;'
    for k in range(9):
        r=subprocess.run(['curl','-sS','-m','120','-A','circuit-outline-script/1.0','--data-urlencode','data='+q,['https://maps.mail.ru/osm/tools/overpass/api/interpreter','https://overpass-api.de/api/interpreter'][k%2]],capture_output=True)
        try: d=json.loads(r.stdout); break
        except Exception: print(ids[0],k,r.stdout[:60],r.stderr[-200:],flush=True); time.sleep(min(240,15*2**k))
    else: continue
    for i in ids:
        e=[x for x in d['elements'] if inside(x,boxes[i])]
        (out/(i+'.json')).write_text(json.dumps({'elements':e}))
        print(i,'ways',sum(x['type']=='way' for x in e),'rels',[x['tags'].get('name') for x in e if x['type']=='relation'][:8],flush=True)
    time.sleep(10)
