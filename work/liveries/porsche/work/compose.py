import cv2, numpy as np, random, math
from PIL import Image, ImageDraw, ImageFont, ImageFilter
T='../templates/porsche/'
mask=cv2.imread(T+'mask.png',0)
src=cv2.imread('refs/mm_side_2400.jpg')
fw=(640,1070); rw=(1766,1070)
sx=(3067-944)/(rw[0]-fw[0]); sy=sx*0.95
M=np.float32([[sx,0,944-fw[0]*sx],[0,sy,747-fw[1]*sy]])
left=cv2.warpAffine(src,M,(4096,1024),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
# mild sharpen
bl=cv2.GaussianBlur(left,(0,0),2.2); left=cv2.addWeighted(left,1.6,bl,-0.6,0)
left=np.clip(left.astype(np.float32)*np.array([1.0,0.90,0.97]),0,255).astype(np.uint8)
right=left[:,::-1].copy()
def feather_paste(dst,patch,x,y,f=14):
    h,w=patch.shape[:2]
    a=np.ones((h,w),np.float32)
    for i in range(f):
        v=(i+1)/(f+1); a[i,:]=np.minimum(a[i,:],v); a[h-1-i,:]=np.minimum(a[h-1-i,:],v); a[:,i]=np.minimum(a[:,i],v); a[:,w-1-i]=np.minimum(a[:,w-1-i],v)
    roi=dst[y:y+h,x:x+w].astype(np.float32)
    dst[y:y+h,x:x+w]=(roi*(1-a[:,:,None])+patch.astype(np.float32)*a[:,:,None]).astype(np.uint8)
boxes=[(1400,440,2400,950),(2780,320,3380,430),(2620,450,2880,630),(3470,640,3650,740),(3460,780,3560,850),(1180,500,1400,760),(300,560,520,700),(800,400,1150,480)]
for (x0,y0,x1,y1) in boxes:
    feather_paste(right,left[y0:y1,x0:x1],4096-x1,y0)
# ---- canvas
C=np.zeros((4096,4096,3),np.uint8)+128
C[0:1024]=right; C[1024:2048]=left
# base yellow = median of door area
yel=np.array([0,212,218.0])
print('yellow bgr',yel)
img=Image.fromarray(cv2.cvtColor(C,cv2.COLOR_BGR2RGB))
d=ImageDraw.Draw(img,'RGBA')
Y=(int(yel[2]),int(yel[1]),int(yel[0])); G=(10,205,0); N=(18,40,110); K=(15,15,15)
F=lambda s,f='ariblk.ttf': ImageFont.truetype('C:/Windows/Fonts/'+f,s)
# KUS crop from left atlas (black text on yellow) -> alpha
kus=left[540:730,1860:2420]; g=cv2.cvtColor(kus,cv2.COLOR_BGR2GRAY)
ka=np.clip((105-g.astype(np.float32))/50,0,1); ka[ka<0.15]=0
kus_img=Image.new('RGBA',(kus.shape[1],kus.shape[0]),(12,12,12,0)); kus_img.putalpha(Image.fromarray((ka*255).astype(np.uint8)))
bb=Image.fromarray(((ka>0.5)*255).astype(np.uint8)).getbbox(); kus_img=kus_img.crop(bb); print('kus',kus_img.size)
def paste_rot(im,center,angle,scale=1.0):
    t=im.resize((int(im.width*scale),int(im.height*scale)),Image.LANCZOS).rotate(angle,expand=True,resample=Image.BICUBIC)
    img.paste(t,(center[0]-t.width//2,center[1]-t.height//2),t)
def rot_text(txt,font,fill,center,angle,spacing=0):
    w,h=font.getbbox(txt)[2:]; t=Image.new('RGBA',(w+30,h+30),(0,0,0,0)); ImageDraw.Draw(t).text((10,5),txt,font=font,fill=fill)
    t=t.rotate(angle,expand=True,resample=Image.BICUBIC); img.paste(t,(center[0]-t.width//2,center[1]-t.height//2),t)
cy=2816
bull=left[40:230,3740:4060].copy()
rr=bull[:,:,2].astype(int); gg=bull[:,:,1].astype(int)
ba=np.clip((rr-gg-60)/60.0,0,1)
bull_img=Image.new('RGBA',(bull.shape[1],bull.shape[0]),(220,25,40,0)); bull_img.putalpha(Image.fromarray((ba*255).astype(np.uint8)))
bbx=Image.fromarray(((ba>0.5)*255).astype(np.uint8)).getbbox(); print('bull',bbx); bull_img=bull_img.crop(bbx) if bbx else bull_img
Ysave,Gsave=Y,G
Y=(188,198,0); G=(0,170,0)
# ---- TOP
d.rectangle((0,2048,4095,3583),fill=Y)
# roof
d.rectangle((1360,2048,2260,3583),fill=G)
d.rectangle((2060,2048,2180,3583),fill=Y)
d.rectangle((1500,2048,1790,3583),fill=Y)

paste_rot(kus_img,(1925,cy),90,1.35)
rot_text('TRICORP',F(78),(20,20,20,255),(1670,cy-10),90)
rot_text('WORKWEAR',F(40,'arial.ttf'),(20,20,20,255),(1610,cy-10),90)
# hood: navy centre
d.polygon([(2900,2480),(3300,2440),(3560,2560),(3560,3080),(3300,3190),(2900,3150)],fill=N)
paste_rot(bull_img,(3110,2680),90,1.0); paste_rot(bull_img,(3110,2950),90,1.0)
rot_text('Red Bull',F(92),(255,255,255,255),(3390,cy),90)
paste_rot(kus_img,(3930,cy),90,0.9)
for yy in (2260,3300):
    d.rounded_rectangle((3050,yy,3380,yy+140),radius=14,fill=(245,245,240)); rot_text('911',F(100),(15,15,15,255),(3215,yy+70),0)
# rear deck / wing
d.rectangle((40,2090,380,3540),fill=N)
d.rectangle((40,2090,80,3540),fill=Y)
rot_text('Red Bull',F(90),(235,30,45,255),(130,cy),90)
d.rectangle((600,2048,1360,3583),fill=Y)
d.rectangle((380,2048,600,3583),fill=Y)
# green line swooshes
random.seed(11)
ov=Image.new('RGBA',img.size,(0,0,0,0)); od=ImageDraw.Draw(ov)
def swoosh(x0,x1,y0,amp,ph,w,col=(20,230,0,215)):
    pts=[(x,y0+amp*math.sin((x-x0)/ (x1-x0)*math.pi*ph)) for x in range(x0,x1,12)]
    od.line(pts,fill=col,width=w,joint='curve')
for k in range(46):
    y=2060+k*32; swoosh(380+random.randint(0,80),1360,y,random.randint(5,40),1.2,random.choice([3,4,5]),(20,230,0,random.randint(120,220)))
for k in range(40):
    y=2060+k*38; swoosh(2300,4080,y,random.randint(20,70),1.0,random.choice([3,4,5]),(20,230,0,random.randint(100,210)))
img.alpha_composite(ov.convert('RGBA')) if img.mode=='RGBA' else img.paste(ov,(0,0),ov)
d=ImageDraw.Draw(img,'RGBA')
d.polygon([(2900,2480),(3300,2440),(3560,2560),(3560,3080),(3300,3190),(2900,3150)],fill=N)
paste_rot(bull_img,(3110,2680),90,1.0); paste_rot(bull_img,(3110,2950),90,1.0)
rot_text('Red Bull',F(92),(255,255,255,255),(3390,cy),90)
paste_rot(kus_img,(3930,cy),90,0.9)
for yy in (2260,3300):
    d.rounded_rectangle((3050,yy,3380,yy+140),radius=14,fill=(245,245,240)); rot_text('911',F(100),(15,15,15,255),(3215,yy+70),0)
Y,G=Ysave,Gsave
# ---- FRONT (car right at image left)
d.rectangle((0,3584,2047,4095),fill=Y)
d.rectangle((560,3960,1500,4095),fill=K)
d.rectangle((760,3990,1010,4075),fill=(215,20,30)); rot_text('MOTUL',F(44),(255,255,255,255),(885,4032),0)
d.rectangle((1060,3995,1300,4070),fill=(245,245,245)); rot_text('H&R',F(44),(20,20,20,255),(1180,4032),0)
rot_text('VELTINS',F(50,'arialbd.ttf'),(15,15,15,255),(1000,3900),0)
paste_rot(kus_img,(1020,3760),0,0.5)
# ---- REAR (car right at image right)
d.rectangle((2048,3584,4095,4095),fill=Y)
d.rectangle((2048,3584,4095,3640),fill=N)
img=img.convert('RGB')
out=np.array(img)[:,:,::-1].copy()
valid=cv2.erode((mask>200).astype(np.uint8),np.ones((9,9),np.uint8))
inv=(valid==0).astype(np.uint8)
dist,lab=cv2.distanceTransformWithLabels(inv,cv2.DIST_L2,3,labelType=cv2.DIST_LABEL_PIXEL)
ys,xs=np.where(valid>0)
cl=np.zeros(lab.max()+1,np.int64); zl=lab[valid>0]; cl[zl]=np.arange(len(zl))
cv2.imwrite('livery.png',out[ys[cl[lab]],xs[cl[lab]]])
print('saved')
