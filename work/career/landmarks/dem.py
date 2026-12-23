"""Ground heights around each circuit from the open Terrarium elevation tiles. python -I dem.py <tiledir> <out.json>"""
import json,sys,math,io,urllib.request
from pathlib import Path
from PIL import Image
import numpy as np
tiles=Path(sys.argv[1]); raw=json.load(open('work/career/landmarks/raw.json',encoding='utf8'))['features']
use='au-1953 cn-2004 jp-1962 bh-2002 sa-2021 us-2022 ca-1978 mc-1929 es-1991 at-1969 gb-1948 be-1925 hu-1986 nl-1948 it-1922 es-2026 az-2016 sg-2008 us-2012 mx-1962 br-1940 us-2023 qa-2004 ae-2009 it-1914 de-1932 it-1953 it-1972 it-1951'.split()
memo={}
def tile(z,x,y):
    if (z,x,y) not in memo:
        p=tiles/f'{z}-{x}-{y}.png'
        if not p.exists():
            r=urllib.request.Request(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png',headers={'User-Agent':'map-study/1.0'})
            p.write_bytes(urllib.request.urlopen(r,timeout=60).read())
        a=np.asarray(Image.open(p).convert('RGB')).astype(float); memo[z,x,y]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
    return memo[z,x,y]
def height(lon,lat,z):
    n=2**z; X=(lon+180)/360*n*256-.5; s=math.sin(math.radians(lat)); Y=(.5-math.log((1+s)/(1-s))/(4*math.pi))*n*256-.5
    i,j=math.floor(X),math.floor(Y); u,v=X-i,Y-j; g=lambda a,b: tile(z,a//256,b//256)[b%256,a%256]
    return (g(i,j)*(1-u)+g(i+1,j)*u)*(1-v)+(g(i,j+1)*(1-u)+g(i+1,j+1)*u)*v
out={}
for f in raw:
    id=f['properties']['id']
    if id not in use or (len(sys.argv)>3 and id not in sys.argv[3:]): continue
    c=f['geometry']['coordinates'][:-1]; lon0,lat0=c[0][:2]; kx=111320*math.cos(math.radians(lat0)); ky=111320
    P=[((p[0]-lon0)*kx,(lat0-p[1])*ky) for p in c]
    # arc-length centroid of the outline
    L=0;sx=sz=0
    for a,b in zip(P,P[1:]+P[:1]):
        d=math.hypot(a[0]-b[0],a[1]-b[1]); L+=d; sx+=d*(a[0]+b[0])/2; sz+=d*(a[1]+b[1])/2
    cx,cz=sx/L,sz/L
    at=lambda x,z,q: height(lon0+x/kx,lat0-z/ky,q)
    road=[round(at(x,z,14),1) for x,z in P]
    xs=[p[0] for p in P]; zs=[p[1] for p in P]; m=620; step=60
    x0,x1,z0,z1=min(xs)-m-60,max(xs)+m+60,min(zs)-m-60,max(zs)+m+60
    nx=int((x1-x0)/step)+2; nz=int((z1-z0)/step)+2
    grid=[[round(at(x0+i*step,z0+j*step,13)) for i in range(nx)] for j in range(nz)]
    # horizon: 72 directions, 9 distances from the centroid
    rings=[1200,1800,2500,3300,4200,5200,6400,8000,10000]
    far=[[round(at(cx+math.cos(a*math.pi/36)*r,cz+math.sin(a*math.pi/36)*r,11)) for a in range(72)] for r in rings]
    out[id]=dict(lon=lon0,lat=lat0,cx=round(cx,1),cz=round(cz,1),road=road,x0=round(x0-cx),z0=round(z0-cz),nx=nx,step=step,grid=sum(grid,[]),far=far)
    print(id,'road',min(road),max(road),'near',np.min(grid),np.max(grid),'far',np.min(far),np.max(far),flush=True)
Path(sys.argv[2]).write_text(json.dumps(out))
