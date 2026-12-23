import sys,os
HERE=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,HERE);os.chdir(HERE)
import numpy as np, cv2
from PIL import Image,ImageDraw,ImageFont
from warp import warp
from pal import quantise
from patgen import gen_pattern
A=4096/1500; rng=np.random.default_rng(7)
def rgb(h):return tuple(int(h[i:i+2],16) for i in (1,3,5))
ORANGE=rgb('#f4681e');LB=rgb('#62b2ee');MB=rgb('#3a82d2');NAVY=rgb('#161e80');BLACK=rgb('#0e0f12');WHITE=rgb('#ecf0f4')
# ---------- A. left side from photo 1
def build_side():
    ph=cv2.imread('refs/full1.jpg');k=ph.shape[1]/1500
    pairs=[((445,552),(370,273)),((1197,545),(1204,273))]
    def aff(px,py):return (370+(px-445)*1.109,273+(py-552)*1.0)
    src=[[p[0]*k,p[1]*k] for p,_ in pairs];dst=[[d[0]*A,d[1]*A] for _,d in pairs]
    for (px,py) in [(100,500),(100,620),(1350,430),(1330,620),(700,350),(900,620),(700,620),(900,400)]:
        src.append([px*k,py*k]);x,y=aff(px,py);dst.append([x*A,y*A])
    out=warp(ph,np.array(src),np.array(dst),(4096,1024))
    q,_=quantise(out)
    return q  # RGB
SIDE=build_side()
# ---------- pattern swatch (from left side upper body)
sw=SIDE[256:486,1382:1792].copy()
_pc={}
def pattern(w,h,ox=0,oy=0):
    return gen_pattern(w,h,seed=ox+oy*7+w,density=1.15)
def pil(a):return Image.fromarray(a)
def noise_edge(n,amp,scale,seed):
    r=np.random.default_rng(seed);v=r.normal(size=n//scale+3)
    return np.interp(np.arange(n)/scale,np.arange(len(v)),v)*amp
def fill(img,mask,color):
    m=mask[...,None]>0.5
    img[:]=np.where(m,np.array(color,np.uint8),img)
def alpha_over(dst,src_rgb,a):
    a=a[...,None].astype(np.float32);dst[:]=(dst*(1-a)+src_rgb*a).astype(np.uint8)
def poly_mask(h,w,pts,blur=1.2):
    m=Image.new('L',(w,h),0);ImageDraw.Draw(m).polygon([tuple(p) for p in pts],fill=255)
    m=np.array(m,np.float32)/255
    return cv2.GaussianBlur(m,(0,0),blur) if blur else m
def gulf(w,h,rot=0):
    im=Image.open('logos/Gulf_logo.png').convert('RGBA').resize((w,h),Image.LANCZOS)
    if rot:im=im.rotate(rot,expand=True,resample=Image.BICUBIC)
    return im
def paste_rgba(canvas,im,cx,cy):
    arr=np.array(im);h,w=arr.shape[:2];x0=int(cx-w/2);y0=int(cy-h/2)
    ys=slice(max(y0,0),min(y0+h,canvas.shape[0]));xs=slice(max(x0,0),min(x0+w,canvas.shape[1]))
    sub=arr[ys.start-y0:ys.stop-y0,xs.start-x0:xs.stop-x0]
    a=sub[...,3:4]/255.0
    canvas[ys,xs]=(canvas[ys,xs]*(1-a)+sub[...,:3]*a).astype(np.uint8)
FONT='C:/Windows/Fonts/arialbd.ttf'
# ---------- B. left side finished
L=SIDE.copy()
# above the shoulder: generated body colour (glass / roof rails)
top_band=pattern(4096,330,100,40)
yy=np.arange(330)[:,None]; fade=np.clip((330-yy)/60,0,1)  # 1 at top
fade=np.broadcast_to(fade,(330,4096))
roof=np.zeros((330,4096),np.float32)
roofx=np.arange(4096)[None,:]
rm=((roofx>1500)&(roofx<2300)&(yy<260)).astype(np.float32)
rm=cv2.GaussianBlur(rm,(0,0),6)
base=top_band.astype(np.float32)
base=base*(1-rm[...,None])+np.array(ORANGE,np.float32)*rm[...,None]
xm=((roofx>1330)&(roofx<3600)).astype(np.float32);xm=cv2.GaussianBlur(xm,(0,0),20)
w=(fade*xm)[...,None]
L[:330]=(L[:330]*(1-w)+base*w).astype(np.uint8)
# rear wing: carbon black
wm=np.zeros((1024,4096),np.float32)
wm[:380,3480:]=1
wm=cv2.GaussianBlur(wm,(0,0),3)
# but keep body below the wing line (rear deck top) -- wing region is y<380*? handled by polygon
wing_poly=[(3440,330),(3560,60),(4096,60),(4096,330),(3700,400),(3440,400)]
# simpler: only paint the wing plane region from the template: y<340 and x>3560, plus stay legs
wm=poly_mask(1024,4096,[(3500,120),(3640,110),(4096,100),(4096,330),(3600,320),(3470,330)],2)
alpha_over(L,np.array(BLACK,np.float32),wm)
def logo_rects():
    # (x,y,w,h) on the left side image
    return dict(plate=(1736,540,340,300),rofgo=(2060,500,640,230),dog=(2690,400,300,350),mouse=(2680,750,310,170),tag=(1372,690,160,130),venture=(1360,860,330,90),pirelli=(180,830,230,100),aws=(3700,100,396,170))
RECTS=logo_rects()
def side_plate(w,h):
    im=Image.new('RGBA',(w,h),(0,0,0,0));d=ImageDraw.Draw(im)
    d.rounded_rectangle([0,0,w-1,h-1],14,fill=WHITE+(255,))
    d.text((w*0.5,h*0.20),'FANATEC GT',font=ImageFont.truetype(FONT,int(h*0.1)),fill=(20,20,30,255),anchor='mm')
    d.text((w*0.5,h*0.52),'159',font=ImageFont.truetype(FONT,int(h*0.5)),fill=(14,14,18,255),anchor='mm')
    d.text((w*0.5,h*0.86),'ROWE',font=ImageFont.truetype(FONT,int(h*0.16)),fill=(205,30,35,255),anchor='mm')
    return im
px,py,pw,ph_=RECTS['plate'];paste_rgba(L,side_plate(pw-40,ph_-40),px+pw//2,py+ph_//2)
# ---------- C. right side = mirror + unmirrored logos
R=L[:, ::-1].copy()
for name,(x,y,w_,h_) in RECTS.items():
    patch=L[y:y+h_,x:x+w_].copy()
    nx=4096-x-w_
    m=np.zeros((h_,w_),np.float32);m[8:-8,8:-8]=1;m=cv2.GaussianBlur(m,(0,0),5)
    reg=R[y:y+h_,nx:nx+w_]
    R[y:y+h_,nx:nx+w_]=(reg*(1-m[...,None])+patch*m[...,None]).astype(np.uint8)
# ---------- D. top
TH=1536;T=pattern(4096,TH,60,10)
S=2.56
def tt(x,y):return (x*S,y*S)
# orange roof block with ragged edges
xs=np.arange(4096)[None,:];ys=np.arange(TH)[:,None]
cy=300*S
def ragged(x0,x1,half,seed):
    top=cy-half+noise_edge(4096,22,60,seed)[None,:]
    bot=cy+half+noise_edge(4096,22,60,seed+1)[None,:]
    m=((xs>x0)&(xs<x1)&(ys>top)&(ys<bot)).astype(np.float32)
    # rear edge ragged
    return m
roofm=ragged(1760,2500,150*S,11)
# rear boundary wobble per row
wob=noise_edge(TH,40,50,21)[:,None]
roofm=((xs>1740+wob)&(xs<2500)&(ys>cy-130*S+noise_edge(4096,18,50,5)[None,:])&(ys<cy+130*S+noise_edge(4096,18,50,6)[None,:])).astype(np.float32)
roofm=cv2.GaussianBlur(roofm,(0,0),1.5)
alpha_over(T,np.array(ORANGE,np.float32),roofm)
# roof roundel (text reads nose->tail, so it is rotated 180 in this view)
paste_rgba(T,gulf(380,175,180),2130,int(cy))
# engine cover orange swooshes along both sides (taper from the roof back to the tail)
for sgn in (-1,1):
    xs_=np.linspace(1715,760,80)
    t=(1715-xs_)/(1715-760)           # 0 at roof, 1 at tail
    centre=cy+sgn*(S*(52+70*t)+14*np.sin(xs_/90))
    wid=S*(10+34*np.sin(np.pi*np.clip(t*1.1,0,1))**0.8)+8*np.sin(xs_/37)
    poly=[(x,y-w_) for x,y,w_ in zip(xs_,centre,wid)]+[(x,y+w_) for x,y,w_ in zip(xs_[::-1],centre[::-1],wid[::-1])]
    m=poly_mask(TH,4096,poly,1.5)
    alpha_over(T,np.array(ORANGE,np.float32),m)
    # drip fingers off the swoosh edge
    for xx in np.linspace(1500,900,7):
        yy0=np.interp(xx,xs_[::-1],centre[::-1]);ww=np.interp(xx,xs_[::-1],wid[::-1])
        L_=r_=None
        d=poly_mask(TH,4096,[(xx,yy0+sgn*ww),(xx+26,yy0+sgn*ww),(xx+8,yy0+sgn*(ww+44+20*np.sin(xx))),(xx+4,yy0+sgn*(ww+62))],1.2)
        alpha_over(T,np.array(ORANGE,np.float32),d)
# hood orange cowl
hood=poly_mask(TH,4096,[(1190*S,cy-120*S),(1262*S,cy-128*S),(1275*S,cy+125*S),(1190*S,cy+120*S)],1.5)
alpha_over(T,np.array(ORANGE,np.float32),hood)
# cowl logo + text (reads across the car)
txt=Image.new('RGBA',(300,120),(0,0,0,0));td=ImageDraw.Draw(txt)
td.text((150,84),'ESTATES',font=ImageFont.truetype(FONT,44),fill=(70,30,15,255),anchor='mm')
for dx in (-24,24):
    td.line([(150+dx-20,30),(150+dx,10),(150+dx+20,30),(150+dx+20,50),(150+dx-20,50),(150+dx-20,30)],fill=(70,30,15,255),width=5)
paste_rgba(T,txt.rotate(90,expand=True,resample=Image.BICUBIC),int(1226*S),int(cy))
# hood orange drips toward the nose
for sgn in (-1,1):
    for k_,off in enumerate((40,85)):
        x0=1262*S;yb=cy+sgn*off*S*0.9
        alpha_over(T,np.array(ORANGE,np.float32),poly_mask(TH,4096,[(x0-10,yb-30),(x0-10,yb+30),(x0+120+30*k_,yb+10*sgn),(x0+60,yb-12)],2))
# hood roundel: text reads across car, bottom->top in atlas (rotate 90 ccw)
paste_rgba(T,gulf(300,258,90),int(1395*S),int(cy))
# front fender plates (white with 159)
def plate(w,h,rot):
    im=Image.new('RGBA',(w,h),(0,0,0,0));d=ImageDraw.Draw(im)
    d.rounded_rectangle([0,0,w-1,h-1],10,fill=WHITE+(255,))
    f=ImageFont.truetype(FONT,int(h*0.62));d.text((w/2,h*0.46),'159',font=f,fill=(15,15,20,255),anchor='mm')
    f2=ImageFont.truetype(FONT,int(h*0.2));d.text((w/2,h*0.86),'ROWE',font=f2,fill=(200,30,30,255),anchor='mm')
    return im.rotate(rot,expand=True,resample=Image.BICUBIC)
paste_rgba(T,plate(300,150,180),int(1245*S),int(cy-200*S*0.9))
paste_rgba(T,plate(300,150,0),int(1245*S),int(cy+200*S*0.9))
# rear wing: black carbon plane
wing=poly_mask(TH,4096,[(25*S,45*S),(165*S,45*S),(165*S,555*S),(25*S,555*S)],1)
alpha_over(T,np.array(BLACK,np.float32),wing)
# ---------- E. front & rear
F=pattern(2048,512,0,5);Rr=pattern(2048,512,300,5)
def drip(img,pts,color):alpha_over(img,np.array(color,np.float32),poly_mask(img.shape[0],img.shape[1],pts,1.5))
# front: orange splashes low at the corners, black under-lip
for sx in (0,1):
    ox=0 if sx==0 else 2048
    f=1 if sx==0 else -1
    pts=[(ox,330),(ox+f*190,300),(ox+f*330,360),(ox+f*480,400),(ox+f*600,470),(ox,512)]
    drip(F,pts,ORANGE)
drip(F,[(0,470),(2048,470),(2048,512),(0,512)],BLACK)
# rear: black centre, white outer lower corners, orange flame
drip(Rr,[(380,0),(1670,0),(1670,512),(380,512)],NAVY)
drip(Rr,[(520,200),(1530,200),(1530,512),(520,512)],BLACK)
for sx in (0,1):
    ox=0 if sx==0 else 2048;f=1 if sx==0 else -1
    drip(Rr,[(ox,260),(ox+f*330,230),(ox+f*420,512),(ox,512)],WHITE)
    drip(Rr,[(ox+f*10,300),(ox+f*140,250),(ox+f*200,330),(ox+f*110,360),(ox+f*60,420),(ox+f*10,400)],ORANGE)
# ---------- assemble
atlas=np.zeros((4096,4096,3),np.uint8)
atlas[0:1024]=R; atlas[1024:2048]=L; atlas[2048:3584]=T
atlas[3584:4096,0:2048]=F; atlas[3584:4096,2048:4096]=Rr
Image.fromarray(atlas).save('livery.png')
print('ok')
