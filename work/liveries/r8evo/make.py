"""Audi R8 LMS GT3 Evo launch livery (matte silver, Audi red, black).  python -I work/liveries/r8evo/make.py -> livery.svg
Coordinates are atlas pixels (4096).  Side features are authored for the RIGHT view and mirrored to the left;
top/front/rear are authored for one half and mirrored.  Logos: Wikimedia Commons Audi_Sport_logo.svg / Audi-Logo_2016.svg."""
import base64,os,subprocess
H=os.path.dirname(os.path.abspath(__file__))
BASE='#9ea1a5'; RED='#d42b16'; BLK='#0d0e11'; DGREY='#3a3c40'
def b64(p): return 'data:image/png;base64,'+base64.b64encode(open(os.path.join(H,'logos',p),'rb').read()).decode()
SPORT=b64('sport.png'); RINGS=b64('rings.png'); RINGS_RED=b64('rings_red.png')
def poly(pts,c): return '<polygon fill="%s" points="%s"/>'%(c,' '.join('%d,%d'%p for p in pts))
def off(pts,dx,dy): return [(x+dx,y+dy) for x,y in pts]
def img(href,x,y,w,h,rot=0): 
    t='transform="rotate(%s %s %s)"'%(rot,x+w/2,y+h/2) if rot else ''
    return '<image href="%s" x="%s" y="%s" width="%s" height="%s" %s/>'%(href,x,y,w,h,t)
def mirx(s): return '<g transform="translate(4096,1024) scale(-1,1)">%s</g>'%s       # right view -> left view
def mirtop(s): return '<g transform="translate(0,5632) scale(1,-1)">%s</g>'%s       # top half -> other half
def mirfront(s,cx): return '<g transform="translate(%d,0) scale(-1,1)">%s</g>'%(2*cx,s)
o=[]
o.append('<rect width="4096" height="4096" fill="%s"/>'%BASE)

# ---------------- RIGHT side view (x>0), nose at right.  full-image px.
side=[]
FX,FY=2300,0   # front crop offset
def F(pts): return off(pts,FX,FY)
# A-pillar and roof-edge red
side.append(poly(F([(150,140),(300,195),(520,285),(760,400),(840,432),(720,445),(560,432),(430,382),(290,300),(170,232),(100,190)]),RED))
side.append(poly([(1990,118),(2300,118),(2450,138),(2450,215),(2300,200),(2000,190)],RED))
# fender crest stripes (visible edge-on)
for i,(y0,x1) in enumerate([(414,720),(430,680),(446,640),(462,600)]):
    side.append(poly(F([(480,y0),(x1,y0+22),(x1,y0+34),(480,y0+12)]),RED))
# black fender corner above arch / headlight cheek
side.append(poly(F([(760,425),(1060,462),(1290,556),(1236,592),(1080,525),(800,470)]),BLK))
# bumper corner: black below the upper canard, red canards
side.append(poly(F([(1240,778),(1545,852),(1745,880),(1748,942),(1175,968),(1180,800)]),BLK))
side.append(poly(F([(1245,760),(1300,772),(1545,838),(1545,862),(1300,818),(1250,790)]),RED))
side.append(poly(F([(1245,835),(1300,848),(1515,912),(1515,932),(1300,885),(1250,865)]),RED))
side.append(poly(F([(1176,946),(1745,930),(1750,950),(1178,968)]),RED))                # splitter lip
# black rear quarter blade intake
side.append(poly([(1215,523),(1480,508),(1650,500),(1700,640),(1760,848),(1560,835),(1430,822),(1330,722),(1240,610)],BLK))
# rear bumper corner + diffuser black
side.append(poly([(120,560),(480,570),(470,935),(200,975),(130,830)],BLK))
# wing endplate + upright
side.append(poly([(35,122),(310,122),(310,255),(150,255),(35,215)],BLK))
side.append(poly([(240,95),(365,92),(440,150),(500,385),(470,388),(400,170),(330,138),(240,130)],BLK))
side.append(img(RINGS_RED,78,150,190,67))
side.append(img(SPORT,2705-0,0,0,0)) if False else None
o.append('\n'.join(s for s in side if s))
o.append(mirx('\n'.join(s for s in side if s)))

# ---------------- TOP view.  crop offset (2300,2048) for the nose end
TX,TY=2300,2048
def T(pts): return off(pts,TX,TY)
top=[]
# roof: red front part with a grey V notch pointing forward
top.append(poly([(1990,2300),(2450,2300),(2450,3335),(1990,3335),(2150,3050),(2300,2816),(2150,2580)],RED))
# windscreen surround / A-pillars
top.append(poly(T([(100,300),(250,235),(550,225),(730,270),(830,400),(890,600),(900,780),(890,950),(830,1110),(730,1230),(600,1300),(430,1290),(240,1240),(100,1190)]),RED))
half=[]
# fender speed stripes (right half = lower half of the top view)
for i,(y,x0,x1) in enumerate([(1150,830,1420),(1190,860,1340),(1230,890,1260),(1268,920,1180)]):
    half.append(poly(T([(x0,y),(x1,y+34),(x1-10,y+54),(x0,y+22)]),RED))
half.append(poly(T([(1000,1270),(1090,1170),(1300,1195),(1470,1270),(1560,1325),(1330,1385),(1060,1388)]),BLK))   # black fender wedge
half.append(poly(T([(1290,1100),(1468,1112),(1300,1168)]),RED))     # bonnet blade
half.append(poly(T([(1040,1000),(1090,1010),(1070,1090)]),RED) if False else '')
top.append('\n'.join(half)); top.append(mirtop('\n'.join(half)))
# rings on the nose
top.append(img(RINGS,TX+1625,TY+700,50,130,0) if False else img(RINGS,TX+1590,TY+734,130,46,90))
o.append('\n'.join(top))

# ---------------- FRONT view (offset 0,3584), car right at image left
FRX,FRY=0,3584
def FR(pts): return off(pts,FRX,FRY)
fr=[]
fr.append(poly(FR([(540,360),(1530,360),(1440,472),(630,472)]),BLK))
fr.append(poly(FR([(40,392),(520,425),(560,480),(40,490)]),BLK))
fr.append(poly(FR([(45,382),(200,392),(400,422),(400,432),(190,408),(48,396)]),RED))
fr.append(poly(FR([(50,414),(200,424),(390,446),(390,456),(190,434),(52,428)]),RED))
fr.append(poly(FR([(40,470),(1024,474),(1024,486),(40,486)]),RED))
o.append('\n'.join(fr)); o.append(mirfront('\n'.join(fr),1024))
# ---------------- REAR view (offset 1800,3584)
RX,RY=1800,3584
def R(pts): return off(pts,RX,RY)
rr=[]
rr.append(poly(R([(285,380),(2270,380),(2270,512),(285,512)]),BLK))
rr.append(poly(R([(300,215),(430,215),(430,380),(300,380)]),BLK))
rr.append(poly(R([(2130,215),(2260,215),(2260,380),(2130,380)]),BLK))
rr.append(img(RINGS,RX+1175,RY+228,205,30))
rr.append(img(SPORT,RX+1110,RY+347,300,37))
o.append('\n'.join(rr))

# ---------------- text/logo decals (not mirrored)
txt=[]
def door(x,y):   # lockup: Audi Sport mark + "customer racing"
    return img(SPORT,x,y,320,40)+'<text x="%d" y="%d" font-family="Arial, Helvetica, sans-serif" font-size="36" fill="%s">customer racing</text>'%(x+45,y+80,DGREY)
txt.append(door(2370,650))        # right view door
txt.append(door(1400,1024+650))   # left view door
def v10(x,y): return '<text x="%d" y="%d" font-family="Arial, Helvetica, sans-serif" font-size="34" font-weight="700" fill="%s">V10</text>'%(x,y,DGREY)
txt.append(v10(2810,520)); txt.append(v10(1202,1024+520))
o.append('\n'.join(txt))
svg='<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 4096 4096" width="4096" height="4096">\n'+'\n'.join(o)+'\n</svg>\n'
open(os.path.join(H,'livery.svg'),'w',encoding='utf8').write(svg)
print('livery.svg',len(svg)//1024,'KB')
