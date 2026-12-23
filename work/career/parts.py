"""Blender 5.2. Formula assets. Run from redline root."""
import bpy as b, math
from pathlib import Path
from mathutils import Vector
root = Path.cwd()

def material(name, rough=.38, metal=.28):
    m=b.data.materials.new(name)
    m.roughness=rough
    m.metallic=metal
    m.diffuse_color=(1,1,1,1)
    return m

def mesh(name,v,f,m,colors=None,smooth=True):
    data=b.data.meshes.new(name)
    data.from_pydata(v,[],f)
    data.update()
    ob=b.data.objects.new(name,data)
    b.context.collection.objects.link(ob)
    data.materials.append(m)
    if smooth:
        for p in data.polygons: p.use_smooth=True
    if colors:
        col=data.color_attributes.new('Color','BYTE_COLOR','POINT')
        for c,rgb in zip(col.data,colors): c.color_srgb=(*[x/255 for x in rgb],1)
    return ob

def wheel(side,front,y,x,r,width):
    n=28
    v=[];f=[];colors=[]
    rubber=(40,40,44); rim=(64,67,75); hub=(172,172,175); stripe=(251,191,54)
    # Lathed tyre shoulders, compound stripe, stepped rim and centre lock.
    for j,(a,q,c) in enumerate([(-1,.01,rim),(-1,.86,rubber),(-.96,.964,rubber),(-.79,1,rubber),(.79,1,rubber),(.96,.964,rubber),(1,.895,rubber),(1,.867,stripe),(1,.842,stripe),(1,.812,rubber),(1,.65,rubber),(1,.629,hub),(.95,.594,rim),(.87,.54,rim),(.86,.19,rim),(.98,.14,hub),(1,.1,stripe),(1,.01,rim)]):
        for i in range(n):
            t=math.tau*i/n
            v.append((side*width*.5*a,r*q*math.cos(t),r*q*math.sin(t)))
            colors.append(c)
            if j:
                z=j*n+i
                nxt=j*n+(i+1)%n
                f.append((z-n,nxt-n,nxt,z)[::side])
    o=mesh('wheel_'+('F' if front else 'R')+('L' if side<0 else 'R'),v,f,slick,colors)
    o.location=(side*x,y,r)
