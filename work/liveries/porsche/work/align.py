import cv2, numpy as np, sys
src=cv2.imread('refs/mm_side_2400.jpg')
fw=(640,1070); rw=(1766,1070)
sx=(3067-944)/(rw[0]-fw[0]); k=float(sys.argv[1]) if len(sys.argv)>1 else 0.93
sy=sx*k
M=np.float32([[sx,0,944-fw[0]*sx],[0,sy,747-fw[1]*sy]])
out=cv2.warpAffine(src,M,(4096,1024),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
lines=cv2.imread('../templates/porsche/lines.png',cv2.IMREAD_UNCHANGED)[1024:2048]
ov=out.copy(); ov[lines[:,:,3]>60]=(255,0,255)
cv2.imwrite('work/left_overlay.jpg',cv2.resize(ov,(2048,512)))
print(sx,sy)
