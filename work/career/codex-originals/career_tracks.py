"""Rebuild circuit outlines from Tomislav Bacinger's f1-circuits (MIT)."""
import json, math, urllib.request
from pathlib import Path
src=Path('work/career/raw.json')
src.parent.mkdir(parents=True,exist_ok=True)
if not src.exists():
    urllib.request.urlretrieve('https://raw.githubusercontent.com/bacinger/f1-circuits/master/f1-circuits.geojson',src)
data={}
for f in json.loads(src.read_text(encoding='utf8'))['features']:
    props=f['properties']
    pts=f['geometry']['coordinates'][:-1]
    x,y=pts[0][:2]
    data[props['id']]=dict(length=props['length'],points=[[round((v[0]-x)*111320*math.cos(math.radians(y)),1),round((y-v[1])*111320,1)] for v in pts])
Path('public/career/routes.json').write_text(json.dumps(data,separators=(',',':')))
