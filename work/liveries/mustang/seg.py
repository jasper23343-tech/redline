import cv2,numpy as np
w=cv2.imread('left_warp.png')
hsv=cv2.cvtColor(w,cv2.COLOR_BGR2HSV)
cand=((hsv[...,1]<45)&(hsv[...,2]>150)).astype(np.uint8)
n,lab=cv2.connectedComponents(cand,connectivity=4)
border=set(np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])))-{0}
bg=np.isin(lab,list(border))
cv2.imwrite('left_bg.png',(bg*255).astype(np.uint8))
print(bg.mean())
vis=w.copy(); vis[bg]=(0,255,0)
cv2.imwrite('left_seg.png',cv2.resize(vis,(2048,512)))
