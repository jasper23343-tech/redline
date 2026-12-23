import numpy as np, cv2
LB=(86,168,234);MB=(50,120,208);DB=(28,78,164);VD=(18,52,132)
def gen_pattern(w,h,seed=1,density=1.0):
    r=np.random.default_rng(seed)
    img=np.zeros((h,w,3),np.uint8);img[:]=LB
    area=w*h/1e6
    def walk(n,col,thick,step,turn,pts_n=(10,40)):
        for _ in range(int(n*area*density)):
            x,y=r.uniform(0,w),r.uniform(0,h);a=r.uniform(0,6.28);pts=[(x,y)]
            for _ in range(r.integers(*pts_n)):
                a+=r.normal(0,turn);x+=np.cos(a)*step*r.uniform(.6,1.4);y+=np.sin(a)*step*r.uniform(.6,1.4);pts.append((x,y))
            cv2.polylines(img,[np.array(pts,np.int32)],False,col,thick,cv2.LINE_AA)
    # big soft blobs of mid blue
    for _ in range(int(16*area*density)):
        c=(r.uniform(0,w),r.uniform(0,h));ax=(r.uniform(30,160),r.uniform(15,80));ang=r.uniform(0,180)
        cv2.ellipse(img,(int(c[0]),int(c[1])),(int(ax[0]),int(ax[1])),ang,0,360,MB,-1,cv2.LINE_AA)
    for _ in range(int(12*area*density)):  # lighter inner highlights
        c=(r.uniform(0,w),r.uniform(0,h));ax=(r.uniform(15,70),r.uniform(8,35));ang=r.uniform(0,180)
        cv2.ellipse(img,(int(c[0]),int(c[1])),(int(ax[0]),int(ax[1])),ang,0,360,LB,-1,cv2.LINE_AA)
    walk(22,MB,9,14,.35)
    walk(45,DB,3,10,.25)
    walk(25,VD,2,8,.5)
    for _ in range(int(22*area*density)):  # gears / rivets
        c=(int(r.uniform(0,w)),int(r.uniform(0,h)));rad=int(r.uniform(8,34))
        cv2.circle(img,c,rad,DB,4,cv2.LINE_AA)
        if r.random()<.6:cv2.circle(img,c,max(3,rad//3),VD,-1,cv2.LINE_AA)
        if r.random()<.4:cv2.circle(img,c,int(rad*1.5),DB,3,cv2.LINE_AA)
    for _ in range(int(16*area*density)):  # circuit-trace rectangles
        x,y=int(r.uniform(0,w)),int(r.uniform(0,h));ww,hh=int(r.uniform(20,110)),int(r.uniform(10,60))
        cv2.rectangle(img,(x,y),(x+ww,y+hh),DB,3,cv2.LINE_AA)
        cv2.rectangle(img,(x+8,y+8),(x+ww-8,y+hh-8),MB,2,cv2.LINE_AA)
    return cv2.cvtColor(cv2.GaussianBlur(cv2.cvtColor(img,cv2.COLOR_BGR2RGB),(0,0),0.8),cv2.COLOR_RGB2BGR)
if __name__=='__main__':
    cv2.imwrite('_pat.png',cv2.cvtColor(gen_pattern(1200,600,3),cv2.COLOR_RGB2BGR))
