import cv2,numpy as np,sys,json
im=cv2.imread('refs/src1.jpg')
lines=cv2.imread('../templates/audi/lines.png',cv2.IMREAD_UNCHANGED)
def warp(src,dst,region,name):
    """region=(x,y,w,h) in atlas; dst in atlas coords"""
    H=cv2.getPerspectiveTransform(np.float32(src),np.float32(dst))
    T=np.array([[1,0,-region[0]],[0,1,-region[1]],[0,0,1]],np.float64)
    w=cv2.warpPerspective(im,T@H,(region[2],region[3]),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_CONSTANT,borderValue=(40,40,40))
    cv2.imwrite(name+'.png',w)
    l=lines[region[1]:region[1]+region[3],region[0]:region[0]+region[2]]
    a=l[...,3:4]/255.0
    ov=(w*(1-a)+(0,0,255)*a).astype(np.uint8)
    cv2.imwrite(name+'_ov.png',ov)
    return w
if __name__=='__main__':
    warp([(1058,598),(1377,517),(1360,663),(1067,790)],[(1330,1024+420),(2490,1024+400),(2250,1024+880),(1330,1024+950)],(0,1024,4096,1024),'side_door')
    a=cv2.imread('side_door_ov.png'); cv2.imwrite('side_door_ov_s.png',cv2.resize(a,(2048,512)))
