import sys; sys.path[:0]=['tools','work/career/layouts']
import career_tracks as C,json,numpy as np,math
from PIL import Image,ImageDraw,ImageFont
from match import Sheet
R=json.load(open('work/career/layouts/roads.json')); B=json.load(open('work/career/layouts/routes-before.json'))
F=ImageFont.truetype('arial.ttf',20)
import io,contextlib
def one(id,size=640):
    with contextlib.redirect_stdout(io.StringIO()): _,o,line,q=C.build(id)
    p=np.array(R[id]['p']); off=q[0]; now=p[:,:2]-p[0,:2]+off
    s=Sheet(line,size,28); s.line(line,'#cfcfcf',7,True)
    if id in B: b=np.array(B[id]['points']); s.line(b,'#e02020',2,True); s.dot(b[0],'#e02020',6)
    s.line(now,'#1040d0',2,True); s.dot(now[0],'#1040d0',5); s.arrow(now[0],now[min(len(now)-1,int(70/ (3 if id[0]!='k' else 6)))],'#1040d0')
    c=Image.new('RGB',(size,size+26),'white'); c.paste(s.im,(0,26)); ImageDraw.Draw(c).text((6,2),id,fill='black',font=F); return c
ids=[i for i in C.LENGTH if i[0]!='k']
for part in range(3):
    S=Image.new('RGB',(4*640,3*666),'white')
    for k,i in enumerate(ids[part*12:part*12+12]): S.paste(one(i),(640*(k%4),666*(k//4)))
    S.save(f'work/career/out/layouts/cars-before-after-{part+1}.png')
# karts: the road as built, over the reference photo's geometry
S=Image.new('RGB',(1800,1800),'white')
for k,i in enumerate(['k1','k2','k3','k4']):
    p=np.array(R[i]['p']); w=R[i]['w']; n=np.c_[-np.sin(p[:,4]),np.cos(p[:,4])]; s=Sheet(np.vstack([p[:,:2]+n*9,p[:,:2]-n*9]),880,30)
    s.line(p[:,:2],'#777777',2*w*s.k,True)
    for e,cc in((1,'#208040'),(-1,'#2060d0')): s.line(p[:,:2]+n*(e*p[:,6 if e>0 else 5])[:,None],cc,1,True)
    s.line(p[:,:2]+n*p[:,3:4],'red',2,True); s.dot(p[0,:2],'orange',7); s.arrow(p[0,:2],p[14,:2],'orange')
    h=max(range(len(p)),key=lambda j:p[j,2]); l=min(range(len(p)),key=lambda j:p[j,2]); s.text(p[h,:2],f'{p[h,2]:+.1f} m'); s.text(p[l,:2],f'{p[l,2]:+.1f} m')
    S.paste(s.im,(900*(k%2)+10,900*(k//2)+10))
S.save('work/career/out/layouts/karts-map.png')
