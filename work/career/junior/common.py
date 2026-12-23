import math,bpy as b
from math import sin,cos,tau
def tyre(g,slick,s,front,z,r,w,spokes,alloy,rimc,wide=1,tip=1):
    """w is half the width; spokes stand in front of a dark drum"""
    rub=(35,35,39);face=(20,22,26);line=(238,177,39);k=r/.343
    prof=[(-1,.012,face),(-1,.225*k,face),(-1,.27*k,rub),(-.975,r-.031,rub),(-.91,r-.008,rub),(-.78,r,rub),(.78,r,rub),(.91,r-.008,rub),(.975,r-.031,rub),(1,.296*k,rub),(1,.294*k,line),(1,.283*k,line),(1,.281*k,rub),(1,.243*k,rub),(.985,.238*k,alloy),(.955,.226*k,alloy),(.90,.212*k,rimc),(.62,.196*k,face),(.60,.05,face),(.80,.046,rimc),(.80,.012,rimc)]
    n=36;ob=g.turn([(w*a,d) for a,d,_ in prof],s,slick,n);ob.name='wheel_'+('F' if front else 'R')+('L' if s<0 else 'R')
    col=ob.data.color_attributes.new('Color','BYTE_COLOR','POINT')
    for j,c in enumerate(col.data):c.color_srgb=tuple(x/255 for x in prof[j//n][2])+(1,)
    bits=[ob]
    for i in range(spokes):
        a=tau*(i+.5)/spokes;ca,sa=cos(a),sin(a);rows=[]
        for rad,half,deep,out in [(.04,.012*tip,.022,.80),(.10*k,.0125*wide,.026,.82),(.17*k,.0145*wide,.028,.88),(.214*k,.026*wide,.024,.93)]:
            rows.append([(s*w*out-s*(deep if j in (0,3) else 0),rad*ca-half*e*sa,rad*sa+half*e*ca) for j,e in enumerate((-1,-.75,.75,1))])
        o=g.skin(rows,slick);c=o.data.color_attributes.new('Color','BYTE_COLOR','POINT')
        for v in c.data:v.color_srgb=tuple(x/255 for x in alloy)+(1,)
        for f in o.data.polygons:f.use_smooth=False
        bits.append(o)
    o=g.join(bits,ob.name);o.data.name=o.name;o.location=g.xyz((s*(.95-w),r,z))
def thin(o,ratio):
    m=o.modifiers.new('thin','DECIMATE');m.ratio=ratio
def tris(o):
    d=b.context.evaluated_depsgraph_get();e=o.evaluated_get(d);me=e.to_mesh();t=sum(len(p.vertices)-2 for p in me.polygons);e.to_mesh_clear();return t
def ball(b,g,c,r,m,seg=16,ring=8):
    b.ops.mesh.primitive_uv_sphere_add(segments=seg,ring_count=ring,location=g.xyz(c));o=b.context.object;o.name='part';o.scale=(r[0],r[2],r[1]);o.data.materials.append(m)
    for f in o.data.polygons:f.use_smooth=True
    return o
def driver(b,g,y,z,mats,hub,floor=.66):
    """helmet of three shells in the colours the game knows, shoulders, belts"""
    white,visor,gold,suit,belt=mats
    ball(b,g,(0,y,z),(.153,.157,.164),white,20,10);ball(b,g,(0,y+.014,z-.04),(.160,.059,.171),visor,20,10);ball(b,g,(0,y+.106,z),(.130,.074,.141),gold,20,10)
    ball(b,g,(0,y-.165,z+.03),(.225,.075,.13),suit)
    for s in (-1,1):
        g.tube([(s*.085,y-.093,z+.06),(s*.083,y-.088,z-.01),(s*.07,y-.115,z-.075),(s*.055,y-.165,z-.12)],[.017]*4,belt,6)
        # sleeves and gloves on the wheel rim
        g.tube([(s*.205,y-.165,z-.01),(s*.225,y-.215,z-.14),(s*.17,hub[1]-.012,hub[2]+.09)],[.052,.046,.034],suit,8)
        ball(b,g,(s*.128,hub[1]+.004,hub[2]+.022),(.027,.041,.036),suit,10,6)
