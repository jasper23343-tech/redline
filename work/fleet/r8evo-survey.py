import bpy,sys,colorsys,json
out=sys.argv[sys.argv.index('--')+1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath='data/raw/cars/r8evo/scene.glb')
bpy.context.view_layer.update()
mats={}
objs=[o for o in bpy.context.scene.objects if o.type=='MESH']
names=sorted({m.name for o in objs for m in o.data.materials if m})
leg={}
for i,n in enumerate(names):
    r,g,b=colorsys.hsv_to_rgb((i*0.137)%1,0.9,0.9)
    m=bpy.data.materials.new('S_'+n);m.use_nodes=True
    nt=m.node_tree;nt.nodes.clear()
    e=nt.nodes.new('ShaderNodeEmission');e.inputs[0].default_value=(r,g,b,1)
    o=nt.nodes.new('ShaderNodeOutputMaterial');nt.links.new(e.outputs[0],o.inputs[0])
    mats[n]=m;leg[n]=(round(r,2),round(g,2),round(b,2))
for o in objs:
    o.data.materials.clear() if False else None
    for i,s in enumerate(o.material_slots):
        if s.material: s.material=mats[s.material.name]
import mathutils
mn=mathutils.Vector((1e9,)*3);mx=mathutils.Vector((-1e9,)*3)
for o in objs:
    for c in o.bound_box:
        w=o.matrix_world@mathutils.Vector(c)
        for k in range(3): mn[k]=min(mn[k],w[k]);mx[k]=max(mx[k],w[k])
print('BBOX',list(mn),list(mx))
ctr=(mn+mx)/2;size=(mx-mn).length
sc=bpy.context.scene;sc.render.engine='BLENDER_EEVEE' if 'BLENDER_EEVEE' in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items] else 'BLENDER_EEVEE_NEXT'
sc.render.resolution_x=1400;sc.render.resolution_y=900
sc.world=bpy.data.worlds.new('w');sc.world.color=(0.2,0.2,0.2)
cam=bpy.data.cameras.new('c');cam.type='ORTHO';cam.ortho_scale=size*0.9
co=bpy.data.objects.new('c',cam);sc.collection.objects.link(co);sc.camera=co
import math
views={'side':(1,0,0),'top':(0,0,1),'front':(0,1,0),'back':(0,-1,0),'q':(1,1,.6),'q2':(-1,-1,.6)}
for k,d in views.items():
    v=mathutils.Vector(d).normalized()
    co.location=ctr+v*size*2
    direction=ctr-co.location
    co.rotation_euler=direction.to_track_quat('-Z','Y').to_euler()
    sc.render.filepath=out+'_'+k+'.png'
    bpy.ops.render.render(write_still=True)
json.dump(leg,open(out+'_legend.json','w'))
