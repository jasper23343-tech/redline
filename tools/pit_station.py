"""Blender -b -P tools/pit_station.py. Dimensions in metres, service face towards -X."""
from pathlib import Path
source=Path(__file__).with_name('salon.py').read_text(encoding='utf-8-sig')
exec(source.split('# Backlit coffee')[0])
parts.clear()
team=finish('Team enamel','D1262D',.26)
steel=finish('Alloy','899AA8',.64,.31)
black=finish('Powder coat','19212C',.26,.46)
tyre=finish('Slick','15151A',0,.86)
white=finish('Work light','D7F1FF',glow=3)
yellow=finish('Safety','FFC32A',.2)
blue=finish('Air','147DD2',.24)
red=finish('Fire','EE231B')
def tube(m,points,r=.015):
    for a,b in zip(points,points[1:]):
        v=Vector((a[0],-a[2],a[1]))
        w=Vector((b[0],-b[2],b[1]))
        mat=Matrix.Translation((v+w)/2)@(w-v).to_track_quat('Z','Y').to_matrix().to_4x4()
        bmesh.ops.create_cone(parts[m],cap_ends=True,cap_tris=False,segments=10,radius1=r,radius2=r,depth=(v-w).length,matrix=mat)
box(black,2.37,1.51,0,.14,3.02,6.78)
box(team,1.36,3.04,0,2.03,.14,6.74,.04)
box(black,1.37,2.946,0,1.95,.052,6.58)
for x in (.46,1.34,2.12):
    box(white,x,2.91,0,.066,.036,6.48)
for z in (-3.23,3.23):
    box(team,2.09,1.5,z,.22,3,.21,.025)
    tube(steel,[(2,2.31,z),(.8,2.91,z)],.035)
    for y in (.38,.56,.74,.92):
        box(yellow,1.97,y,z,.035,.072,.21)
for side in (-1,1):
    z=side*.69
    box(team,2.00,.55,z,.56,.97,1.32,.028)
    for j in range(6):
        y=.22+j*.136
        box(black,1.708,y,z,.04,.122,1.24,.009)
        box(steel,1.68,y+.036,z,.04,.017,1.17)
        box(team,1.68,y-.02,z+.47,.01,.03,.14)
    for k in (-1,1):
        tube(tyre,[(1.82,.089,z+k*.44),(2,.089,z+k*.44)],.085)
    box(steel,1.96,1.059,z,.71,.065,1.37,.014)
    box(black,2.19,1.69,z,.11,.76,1.25,.028)
    box(white,2.125,1.34,z+.56,.01,.011,.035)
    z=side*2.27
    for j in range(4):
        y=.1+j*.307
        lathe(tyre,1.94,y,z,[(.293,0),(.331,.025),(.334,.26),(.3,.295),(.221,.295),(.218,.01)],24)
        drum(steel,1.94,y+.288,z,.213,.014)
        drum(black,1.94,y+.304,z,.172,.004)
    for k in (-1,1):
        tube(steel,[(1.56,.08,z+k*.41),(2.26,.08,z+k*.41),(2.26,1.41,z+k*.41)],.027)
        box(black,1.9,.046,z+k*.38,.7,.09,.05)
    for k in range(3):
        tube(steel,[(2.24,1.66+k*.22,z-.5),(2.24,1.66+k*.22,z+.5)],.018)
    tube(black,[(2.25,2.5,z),(-1.8,2.5,z)],.048)
    tube(steel,[(1.92,2.9,z),(1.16,2.5,z),(-1.34,2.5,z)],.025)
    for x in (-1.76,1.35):
        box(yellow,x,2.46,z,.22,.15,.12,.018)
        points=[(x+.059*math.sin(i*.66),2.38-i*.007,z+.059*math.cos(i*.66)) for i in range(86)]
        tube(blue if side>0 else red,points,.011)
    x,z=1.99,side*1.58
    lathe(red,x,0,z,[(.097,0),(.097,.48),(.067,.54),(.032,.56)])
    drum(white,x,.24,z,.099,.109)
    box(black,x,.593,z,.063,.042,.194)
    tube(black,[(x,.57,z),(x-.16,.52,z),(x-.14,.21,z)],.016)
for material,mesh in parts.items():
    data=bpy.data.meshes.new(material.name)
    mesh.to_mesh(data)
    mesh.free()
    data.materials.append(material)
    obj=bpy.data.objects.new(material.name,data)
    bpy.context.collection.objects.link(obj)
bpy.ops.wm.save_as_mainfile(filepath=str(root/'work/pit_station.blend'))
bpy.ops.export_scene.gltf(filepath=str(root/'public/assets/club/pit_station.glb'),export_format='GLB',export_yup=True)
