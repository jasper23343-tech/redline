import cv2,numpy as np
im=cv2.imread('refs/hrt-09.jpg')
src=np.float32([[348,933],[844,1050],[656,628],[1312,773]])
dst=np.float32([[3830,3260-2048],[3830,2330-2048],[2760,3330-2048],[2760,2260-2048]])
H=cv2.getPerspectiveTransform(src,dst)
w=cv2.warpPerspective(im,H,(4096,1536),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
cv2.imwrite('top_hood_warp.png',w)
lines=cv2.imread('../templates/mustang/lines.png',cv2.IMREAD_UNCHANGED)[2048:3584]
a=lines[...,3:4]/255.0
ov=(w*(1-a)+(0,0,255)*a).astype(np.uint8)
cv2.imwrite('top_hood_overlay.png',cv2.resize(ov[:,2000:],(1024,int(1536*1024/2096))))

# ---- clean: relocate Allianz block between the game's vents
w=cv2.imread('top_hood_warp.png')
Y0=2048
ax0,ay0,ax1,ay1=3355,2715-Y0,3705,3232-Y0
blk=w[ay0:ay1,ax0:ax1].copy()
mn=blk.min(axis=2).astype(np.float32)
a=np.clip((mn-110)/90.0,0,1)
a[(2900-Y0-ay0):,(3640-ax0):]=0
wm=cv2.dilate((a>0.04).astype(np.uint8),np.ones((13,13),np.uint8))
bg=cv2.inpaint(blk,wm*255,7,cv2.INPAINT_TELEA)
w[ay0:ay1,ax0:ax1]=bg
sc=0.60
na=cv2.resize(a,None,fx=sc,fy=sc,interpolation=cv2.INTER_AREA)
cx,cy=3515,2830-Y0
h,wd=na.shape
px0,py0=cx-wd//2,cy-h//2
roi=w[py0:py0+h,px0:px0+wd].astype(np.float32)
roi=roi*(1-na[...,None])+255*na[...,None]
w[py0:py0+h,px0:px0+wd]=roi.astype(np.uint8)
cv2.imwrite('top_hood_clean.png',w)
