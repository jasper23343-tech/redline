"""Map data around each circuit from OpenStreetMap (ODbL). python -I osm.py <outdir> [ids]"""
import json,sys,math,time,urllib.request,urllib.parse
from pathlib import Path
out=Path(sys.argv[1]); ids=sys.argv[2:]
raw=json.load(open('work/career/landmarks/raw.json',encoding='utf8'))['features']
use='au-1953 cn-2004 jp-1962 bh-2002 sa-2021 us-2022 ca-1978 mc-1929 es-1991 at-1969 gb-1948 be-1925 hu-1986 nl-1948 it-1922 es-2026 az-2016 sg-2008 us-2012 mx-1962 br-1940 us-2023 qa-2004 ae-2009 it-1914 de-1932 it-1953 it-1972 it-1951'.split()
hosts=['https://overpass-api.de/api/interpreter','https://overpass.kumi.systems/api/interpreter','https://maps.mail.ru/osm/tools/overpass/api/interpreter']
import subprocess
def ask(q,k=0):
    r=subprocess.run(['curl','-s','-f','-m','170','-A','map-study/1.0','--data-urlencode','data@-',hosts[k%3]],input=q.encode(),capture_output=True)
    if r.returncode: raise Exception('curl %d'%r.returncode)
    return json.loads(r.stdout)
for f in raw:
    id=f['properties']['id']
    if id not in use or (ids and id not in ids) or (out/f'{id}.json').exists(): continue
    c=f['geometry']['coordinates']; lo=[p[0] for p in c]; la=[p[1] for p in c]
    m=450; dy=m/111320; dx=dy/math.cos(math.radians(la[0]))
    near=f'{min(la)-dy},{min(lo)-dx},{max(la)+dy},{max(lo)+dx}'
    m=4500; dy=m/111320; dx=dy/math.cos(math.radians(la[0]))
    far=f'{min(la)-dy},{min(lo)-dx},{max(la)+dy},{max(lo)+dx}'
    q=f'''[out:json][timeout:160];(way["building"]({near});relation["building"]({near});way["building:part"]["height"]({near});
way["natural"~"water|coastline|beach"]({near});relation["natural"="water"]({near});way["man_made"~"pier|tower|breakwater|bridge|water_tower|chimney"]({near});node["man_made"~"tower|water_tower|flagpole|chimney"]({near});way["highway"="raceway"]({near});way["abandoned:highway"]({near});way["historic"]({near});way["barrier"="city_wall"]({near});way["attraction"]({near});node["attraction"]({near});way["tourism"]({near});way["leisure"~"marina|stadium|bleachers"]({near});
way["building"]["height"~"^([6-9][0-9]|[1-9][0-9][0-9])"]({far});way["building"]["building:levels"~"^([2-9][0-9]|1[0-9][0-9])"]({far});relation["building"]["height"~"^([6-9][0-9]|[1-9][0-9][0-9])"]({far});relation["building"]["building:levels"~"^([2-9][0-9]|1[0-9][0-9])"]({far});
way["natural"="coastline"]({far});way["natural"="water"](if:length()>1200)({far});relation["natural"="water"]({far}););out tags geom;'''
    for k in (0,2,0,1,0):
        try:
            d=ask(q,k); (out/f'{id}.json').write_text(json.dumps(d),encoding='utf8'); print(id,len(d['elements']),flush=True); break
        except Exception as e: print(id,k,str(e)[:90],flush=True); time.sleep(8)
    time.sleep(2)
