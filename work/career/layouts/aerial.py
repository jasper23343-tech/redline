"""Reference photo of a kart course with the OSM line on top (for looking at only, never used in the game). aerial.py name pad"""
import sys; sys.path.insert(0,'work/career/layouts')
import match,numpy as np,math,json,subprocess
from PIL import Image,ImageDraw
from pathlib import Path
ids=dict(lonato=75490872,genk=67660672,kristianstad=87888593,franciacorta=1474753154)
def merc(lon,lat): return 6378137*math.radians(lon),6378137*math.log(math.tan(math.pi/4+math.radians(lat)/2))
for name in sys.argv[1:]:
    g=[e for e in json.loads((match.osm/(name+'.json')).read_text())['elements'] if e['id']==ids[name]][0]['geometry']
    m=np.array([merc(p['lon'],p['lat']) for p in g]); c=(m.min(0)+m.max(0))/2; h=max(m.max(0)-m.min(0))/2+40
    d=Path('work/career/downloads/layouts/aerial'); d.mkdir(exist_ok=True); f=d/(name+'-photo.png')
    R=math.pi*6378137; t=2*R/2**18
    if not f.exists():
        x0,x1=int((c[0]-h+R)//t),int((c[0]+h+R)//t); y0,y1=int((R-c[1]-h)//t),int((R-c[1]+h)//t); big=Image.new('RGB',(256*(x1-x0+1),256*(y1-y0+1)))
        for x in range(x0,x1+1):
            for y in range(y0,y1+1):
                q=d/f'{name}-{x}-{y}.jpg'
                subprocess.run(['curl','-sS','-A','circuit-outline-script/1.0','-o',str(q),f'https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/{y}/{x}'])
                big.paste(Image.open(q),(256*(x-x0),256*(y-y0)))
        k=256/t; ox,oy=(c[0]-h+R-x0*t)*k,(R-c[1]-h-y0*t)*k; big.crop((int(ox),int(oy),int(ox+2*h*k),int(oy+2*h*k))).resize((1800,1800)).save(f)
    im=Image.open(f).convert('RGB'); px=[tuple(v) for v in np.c_[(m[:,0]-c[0]+h),(c[1]+h-m[:,1])]*1800/(2*h)]
    im.save(f'work/career/out/layouts/aerial-{name}.jpg'); ImageDraw.Draw(im).line(px,fill='red',width=1); im.save(f'work/career/out/layouts/aerial-{name}-line.jpg')
    print(name,'m per px',2*h/1800*math.cos(math.radians(g[0]['lat'])))
