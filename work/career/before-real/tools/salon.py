"""Run Blender in background with --factory-startup -P tools/salon.py."""
import bpy, math, random
from pathlib import Path
from mathutils import Matrix, Vector
import bmesh

root = Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
random.seed(73)
parts = {}
def finish(name, rgb, metal=0, rough=.42, glow=0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    node = mat.node_tree.nodes.get('Principled BSDF')
    color = tuple((v/255)**2.2 for v in bytes.fromhex(rgb))+(1,)
    node.inputs['Base Color'].default_value = color
    node.inputs['Metallic'].default_value = metal
    node.inputs['Roughness'].default_value = rough
    if glow:
        node.inputs['Emission Color'].default_value = color
        node.inputs['Emission Strength'].default_value = glow
    parts[mat] = bmesh.new()
    return mat

oak=finish('American walnut','733F28')
dark=finish('Espresso','281A17')
gold=finish('Brushed champagne','E6AE63',.67,.28)
green=finish('Racing green leather','17534B',0,.51)
red=finish('Oxblood','973B21')
stone=finish('Travertine','E3C7A0')
ink=finish('Lacquer','121E20',.15,.24)
ivory=finish('Porcelain','FFF5DB')
lamp=finish('Opal glass','FFCE83',glow=2.6)
amber=finish('Shelf lighting','FFAA46',glow=3)
def box(m,x,y,z,w,h,d,r=0):
    mesh=parts[m]
    verts=bmesh.ops.create_cube(mesh,size=1,matrix=Matrix.Translation((x,-z,y))@Matrix.Diagonal((w,d,h,1)))['verts']
    if r:
        edges=list({e for v in verts for e in v.link_edges})
        bmesh.ops.bevel(mesh,geom=edges,offset=r,segments=4,affect='EDGES',clamp_overlap=True)

def lathe(m,x,y,z,profile,n=28):
    mesh=parts[m]
    rings=[]
    for radius,height in profile:
        rings.append([mesh.verts.new((x+radius*math.cos(i*math.tau/n),-z+radius*math.sin(i*math.tau/n),y+height)) for i in range(n)])
    for a,b in zip(rings,rings[1:]):
        for i in range(n):
            mesh.faces.new((a[i-1],a[i],b[i],b[i-1])).smooth=True
    mesh.faces.new(rings[0][::-1])
    mesh.faces.new(rings[-1])

def drum(m,x,y,z,r,h):
    lathe(m,x,y,z,[(r,0),(r,h)])

def cup(x,y,z):
    drum(ivory,x,y,z,.1,.014)
    lathe(ivory,x,y,z,[(.032,.014),(.055,.09),(.05,.095)])
    drum(dark,x,y+.095,z,.046,.002)

def light(x,y,z):
    lathe(gold,x,y,z,[(.12,0),(.12,.02),(.022,.05),(.018,.31),(.065,.32)])
    lathe(lamp,x,y,z,[(.19,.31),(.19,.34),(.16,.415),(.11,.46),(.05,.48)])
    drum(gold,x,y+.48,z,.033,.012)

# Backlit coffee bar with stepped plinth, ribbed leather and brass foot rail.
box(dark,0,1.97,6.59,9,3.94,.48,.06)
box(green,0,2.23,6.325,8.81,2.97,.06)
box(oak,0,.51,6.23,8.85,1,.61,.03)
box(stone,0,1.05,6.18,8.91,.095,.72,.026)
for sign in [-1,1]:
    for k in range(3):
        y=1.48+k*.63
        box(oak,3*sign,y,6.13,2.78,.064,.43)
        box(amber,3*sign,y-.04,6.04,2.69,.014,.019)
        for j in range(14):
            x=3*sign+(j-6.5)*.18
            h=random.uniform(.21,.36)
            m=random.choice([red,green,ink,gold])
            lathe(m,x,y+.032,6.14,[(.059,0),(.059,h*.63),(.026,h*.79),(.026,h)],12)
            drum(random.choice([stone,ivory,dark]),x,y+.1,6.14,.06,.087)
            drum(gold,x,y+.025+h,6.14,.029,.032)
    for x in (1.55,4.4):
        box(gold,x*sign,2.41,6,.035,2.62,.04)
    light(3.69*sign,1.14,5.18)
    for j in range(3):
        cup(sign*(1.5+.24*j),1.14,5.1)
box(dark,0,.52,5.34,8.25,1,.58,.08)
for j in range(85):
    box(oak,(j-42)*.095,.55,5.035,.067,.87,.08,.012)
box(gold,0,.99,5.32,8.32,.05,.74,.02)
box(stone,0,1.075,5.32,8.44,.13,.84,.04)
box(amber,0,.959,4.968,8.15,.018,.018)
box(gold,0,.2,4.83,8.07,.036,.036)
for x in [-3.24,-2.16,-1.08,1.08,2.16,3.24]:
    lathe(gold,x,0,4.38,[(.27,0),(.27,.025),(.09,.073),(.045,.13),(.045,.68),(.245,.72)])
    lathe(green,x,.72,4.38,[(.245,0),(.287,.033),(.287,.112),(.264,.14),(.21,.15)])
    drum(gold,x,.755,4.38,.29,.008)
    box(gold,x,.2,4.94,.028,.035,.26)
for x in [-3,-1.5,0,1.5,3]:
    drum(ink,x,2.66,5.21,.011,1.72)
    lathe(gold,x,2.48,5.21,[(.27,0),(.277,.03),(.124,.18),(.045,.205),(.041,.29)])
    drum(lamp,x,2.46,5.21,.249,.026)
# Chrome espresso machine
box(ink,0,1.38,5.36,1.08,.47,.48,.055)
box(gold,0,1.51,5.36,1.12,.185,.51,.033)
for i in range(5):
    drum(ivory,(i-2)*.176,1.607,5.36,.067,.085)
# Channel-stitched banquette, reading tables, magazines
box(dark,-4.64,.215,1.98,3.93,.4,1.19,.086)
box(green,-4.64,.456,1.94,3.97,.19,1.04,.08)
for j in range(20):
    box(green,-6.54+j*.2,.82,2.47,.198,1.03,.27,.082)
box(gold,-4.64,1.329,2.49,4,.022,.138,.009)
for x in [-5.58,-3.69]:
    lathe(gold,x,0,.77,[(.31,0),(.31,.034),(.06,.086),(.042,.58),(.24,.62)])
    drum(stone,x,.62,.77,.52,.056)
    light(x-.2,.676,.84)
    cup(x+.19,.676,.61)
    for j,m in enumerate([red,stone,green]):
        box(m,x+.15,.69+j*.022,1,.21,.021,.24)
for x,z in [(5.21,-3.68),(5.22,.89)]:
    drum(oak,x,0,z,.34,.53)
    drum(gold,x,.53,z,.35,.024)
    light(x,.554,z)

for material,mesh in parts.items():
    data=bpy.data.meshes.new(material.name)
    mesh.to_mesh(data)
    mesh.free()
    data.materials.append(material)
    obj=bpy.data.objects.new(material.name,data)
    bpy.context.collection.objects.link(obj)
bpy.ops.wm.save_as_mainfile(filepath=str(root/'work/salon.blend'))
bpy.ops.export_scene.gltf(filepath=str(root/'public/assets/club/salon.glb'),export_format='GLB',export_yup=True)

