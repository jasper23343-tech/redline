"""Plan drawings of the map file. python -I plan.py <out> ids..."""
import json,sys,math
from PIL import Image,ImageDraw
M=json.load(open('src/career/places/map.json')); D=json.load(open('work/career/landmarks/dem.json')); raw={f['properties']['id']:f for f in json.load(open('work/career/landmarks/raw.json',encoding='utf8'))['features']}
def un(m):
    o=[];v=0
    for r in m['r']: o+=[v]*r; v=1-v
    return o
ims=[]
for id in sys.argv[2:]:
    q=M[id];d=D[id];R=1500;k=.32;S=int(2*R*k);im=Image.new('RGB',(S,S),(70,80,60));dr=ImageDraw.Draw(im);t=lambda x,z:((x+R)*k,(z+R)*k)
    for w in('sea','water'):
        if w in q:
            m=q[w];a=un(m)
            for i,v in enumerate(a):
                if v or w=='water':
                    x=m['x']+(i%m['n'])*m['s'];z=m['z']+(i//m['n'])*m['s']
                    if abs(x)<R+100 and abs(z)<R+100: dr.rectangle([*t(x,z),*t(x+m['s'],z+m['s'])],fill=(30,80,150) if v else (70,80,60))
    for b in q['b']:
        x=z=0;p=[]
        for j in range(3,len(b),2): x+=b[j];z+=b[j+1];p.append(t(x/2,z/2))
        c=min(255,100+b[0]*2);dr.polygon(p,fill=(c,c,c//2 if b[0]>38 else c))
    kx=111320*math.cos(math.radians(d['lat']));P=[t((c[0]-d['lon'])*kx-d['cx'],(d['lat']-c[1])*111320-d['cz']) for c in raw[id]['geometry']['coordinates']]
    dr.line(P,fill=(255,60,40),width=3);dr.ellipse([P[0][0]-5,P[0][1]-5,P[0][0]+5,P[0][1]+5],fill=(255,255,0));dr.line(P[:8],fill=(255,200,0),width=3)
    acc=[0]
    for a,b in zip(P,P[1:]): acc.append(acc[-1]+math.hypot(a[0]-b[0],a[1]-b[1]))
    j=0
    for q5 in range(20):
        while acc[j+1]<acc[-1]*q5/20: j+=1
        u=(acc[-1]*q5/20-acc[j])/(acc[j+1]-acc[j]); X=P[j][0]+(P[j+1][0]-P[j][0])*u; Y=P[j][1]+(P[j+1][1]-P[j][1])*u; dr.ellipse([X-3,Y-3,X+3,Y+3],fill='white'); dr.text((X+5,Y-5),'%d'%(q5*5),fill='white')
    for g in range(-1500,1501,500): dr.line([*t(g,-R),*t(g,R)],fill=(110,110,110));dr.line([*t(-R,g),*t(R,g)],fill=(110,110,110))
    dr.text((5,5),id,fill='white');ims.append(im)
c=int(__import__('os').environ.get('C','3'));W=ims[0].width;r=(len(ims)+c-1)//c;o=Image.new('RGB',(c*W,r*W))
for i,im in enumerate(ims):o.paste(im,((i%c)*W,(i//c)*W))
o.thumbnail((1900,1900));o.save(sys.argv[1])
