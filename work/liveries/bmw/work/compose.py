import cv2, numpy as np, sys, random
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0,'work')
exec(open('work/right_warp.py').read().split("out=warp")[0].replace("import cv2, numpy as np, sys",""))  # pairs
from tps import warp
T='../templates/bmw/'
mask=cv2.imread(T+'mask.png',0)
# ---- left
src=cv2.imread('refs/as_asimg_321_5166799b6a53450.jpg')
sx,sy=4.107,3.9; fx,fy=237,380
M=np.float32([[sx,0,735-fx*sx],[0,sy,743-fy*sy]])
left=cv2.warpAffine(src,M,(4096,1024),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
# ---- right
r46=cv2.imread('refs/crr_right_b.jpg')[:800]
right=warp(r46,pairs,4096,1024,lam=50)
# take "32" patch from left
patch32=left[590:770,1360:1640].copy()
# cover 46
cv2.rectangle(right,(2350,545),(2700,690),(238,238,238),-1)
right[560:560+180,2420-20:2420+260]=patch32[:, :]
# remove TURBO logo
x0,y0,x1,y1=930,330,1480,470
roi=right[y0:y1,x0:x1]
hsv=cv2.cvtColor(roi,cv2.COLOR_BGR2HSV)
m=((hsv[:,:,1]<90)&(hsv[:,:,2]>170)).astype(np.uint8)*255
m=cv2.dilate(m,np.ones((9,9),np.uint8))
mm=np.zeros(right.shape[:2],np.uint8); mm[y0:y1,x0:x1]=m
right=cv2.inpaint(right,mm,9,cv2.INPAINT_TELEA)
# nose fender text cover
cv2.rectangle(right,(3890,300),(4096,760),(235,235,235),-1)
# ---- canvas
C=np.zeros((4096,4096,3),np.uint8)+128
C[0:1024]=right; C[1024:2048]=left
# colours (BGR)
RED=(40,24,225); BLUE=(120,40,20); LB=(235,150,40); WH=(240,240,238); BLK=(25,25,25)
def pil(): return Image.fromarray(cv2.cvtColor(C,cv2.COLOR_BGR2RGB))
img=pil(); d=ImageDraw.Draw(img,'RGBA')
rgb=lambda c:(c[2],c[1],c[0])
# ---- TOP (y 2048..3584) full-res
d.rectangle((0,2048,4095,3583),fill=rgb(WH))
cy=2816
# hood rear: blue patch car-left (top), red car-right (bottom)
d.polygon([(2860,2060),(3300,2060),(3240,cy-10),(2860,cy-10)],fill=rgb(BLUE))
d.rectangle((2230,2048,2430,2300),fill=rgb(LB)); d.rectangle((2230,3330,2430,3583),fill=rgb(BLUE))
d.polygon([(2860,cy),(3240,cy),(3300,3570),(2860,3570)],fill=rgb(RED))

# left (top) front fender red
d.polygon([(3000,2048),(3900,2048),(4000,2420),(3500,2330),(3000,2300)],fill=rgb(RED))
# roof
d.rectangle((1130,2048,1800,3583),fill=rgb(RED))
d.polygon([(1800,2048),(2230,2048),(2230,2330),(1750,2330)],fill=rgb(LB))
d.polygon([(1130,2330),(2230,2330),(2230,2480),(1130,2480)],fill=rgb(WH))
d.polygon([(1800,3583),(2230,3583),(2230,3300),(1700,3300)],fill=rgb(LB))
d.polygon([(1700,3300),(2230,3300),(2230,3210),(1760,3210)],fill=rgb(BLUE))
d.rectangle((1950,2640,2230,2990),fill=rgb(WH))
# rear deck
d.rectangle((300,2048,1130,3583),fill=rgb(RED))
d.polygon([(300,3583),(900,3583),(300,3380)],fill=rgb(BLUE))
# wing
d.rectangle((20,2040,340,3580),fill=(22,22,22))
d.rectangle((20,2040,60,3580),fill=rgb(RED))
img=img.convert('RGB')
d=ImageDraw.Draw(img,'RGBA')
# text via fonts
F=lambda s,f='ariblk.ttf': ImageFont.truetype('C:/Windows/Fonts/'+f,s)
def rot_text(txt,font,fill,center,angle):
    w,h=font.getbbox(txt)[2:]; t=Image.new('RGBA',(w+20,h+20),(0,0,0,0)); ImageDraw.Draw(t).text((10,0),txt,font=font,fill=fill)
    t=t.rotate(angle,expand=True,resample=Image.BICUBIC); img.paste(t,(center[0]-t.width//2,center[1]-t.height//2),t)
rot_text('32',F(260),(20,20,20,255),(2090,2815),90)
rot_text('ROWE',F(70),(220,30,40,255),(2160,2815),90)
rot_text('SKECHERS',F(105),(20,20,20,255),(3790,cy),90)
rot_text('SKECHERS',F(110),(255,255,255,255),(180,cy),90)
# sketch lines on white (hood)
random.seed(4)
sk=Image.new('RGBA',img.size,(0,0,0,0)); sd=ImageDraw.Draw(sk)
for _ in range(220):
    x=random.randint(2800,3980); y=random.randint(2100,3500)
    pts=[(x,y)]
    for k in range(random.randint(2,5)):
        x+=random.randint(-120,120); y+=random.randint(-120,120); pts.append((x,y))
    sd.line(pts,fill=(30,30,30,random.randint(60,150)),width=random.choice([2,3]))
for _ in range(14):
    x=random.randint(2850,3900); y=random.randint(2150,3450); r=random.randint(25,90)
    sd.ellipse((x-r,y-r,x+r,y+r),outline=(30,30,30,110),width=2)
img.alpha_composite(sk) if img.mode=='RGBA' else img.paste(sk,(0,0),sk)
d=ImageDraw.Draw(img,'RGBA')
# ---- FRONT (0..2048, 3584..4096), right of car at image left
d.rectangle((0,3584,2047,4095),fill=rgb(WH))
d.polygon([(1230,3584),(2047,3584),(2047,3980),(1700,3900),(1230,3700)],fill=rgb(RED))
d.polygon([(0,3584),(200,3584),(0,3700)],fill=rgb(BLUE))
for cx in (570,1450):
    d.rectangle((cx-70,3925,cx+70,3975),fill=(255,205,0))
    d.text((cx-55,3930),'PIRELLI',font=F(36,'arialbd.ttf'),fill=(20,20,20))
d.text((200,4020),'Fastron',font=F(44,'arialbd.ttf'),fill=(20,20,20))
d.text((1650,4020),'Fastron',font=F(44,'arialbd.ttf'),fill=(20,20,20))
# ---- REAR (2048..4096)
d.rectangle((2048,3584,4095,4095),fill=rgb(RED))
d.polygon([(2048,3900),(2400,3860),(2400,4095),(2048,4095)],fill=rgb(BLUE))
d.polygon([(4095,3900),(3740,3860),(3740,4095),(4095,4095)],fill=rgb(BLUE))
for k in range(3):
    d.rectangle((2048,3820+k*30,2420,3835+k*30),fill=rgb(WH)); d.rectangle((3720,3820+k*30,4095,3835+k*30),fill=rgb(WH))
# ---- sponsor on right-side sill: copy of left strip logos reversed order skip
out=np.array(img.convert('RGB'))[:,:,::-1].copy()
# invalid fill: outside eroded paint mask in side views, propagate nearest
valid=cv2.erode((mask>200).astype(np.uint8),np.ones((9,9),np.uint8))
inv=(valid==0).astype(np.uint8)
dist,lab=cv2.distanceTransformWithLabels(inv,cv2.DIST_L2,3,labelType=cv2.DIST_LABEL_PIXEL)
ys,xs=np.where(valid>0)
# label ids correspond to zero pixels (valid) in scan order
cl=np.zeros(lab.max()+1,np.int64)
zl=lab[valid>0]; cl[zl]=np.arange(len(zl))
idx=cl[lab]
out2=out[ys[idx],xs[idx]]
cv2.imwrite('livery.png',out2)
print('saved')
