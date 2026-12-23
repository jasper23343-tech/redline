"""peek.py name lon lat half-size-metres zoom: reference photo for looking at"""
import sys,math,subprocess
from PIL import Image
from pathlib import Path
n,lon,lat,h,z=sys.argv[1],*map(float,sys.argv[2:6]); z=int(z)
R=math.pi*6378137; t=2*R/2**z; h/=math.cos(math.radians(lat))
X=6378137*math.radians(lon); Y=6378137*math.log(math.tan(math.pi/4+math.radians(lat)/2))
d=Path('work/career/downloads/layouts/aerial'); f=lambda v:int(v//t)
x0,x1,y0,y1=f(X-h+R),f(X+h+R),f(R-Y-h),f(R-Y+h); im=Image.new('RGB',(256*(x1-x0+1),256*(y1-y0+1)))
for x in range(x0,x1+1):
    for y in range(y0,y1+1):
        q=d/f'{n}-{z}-{x}-{y}.jpg'
        if not q.exists(): subprocess.run(['curl','-sS','-A','circuit-outline-script/1.0','-o',str(q),f'https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'])
        try: im.paste(Image.open(q),(256*(x-x0),256*(y-y0)))
        except Exception as e: print(e)
k=256/t; a,b=(X-h+R-x0*t)*k,(R-Y-h-y0*t)*k; im.crop((int(a),int(b),int(a+2*h*k),int(b+2*h*k))).resize((1000,1000)).save(f'work/career/out/layouts/peek-{n}.jpg')
print('m/px',2*h/1000*math.cos(math.radians(lat)))
