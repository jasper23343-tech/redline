for k in range(1,5):
    b.ops.wm.read_factory_settings(use_empty=True)
    paint=material('Team')
    slick=material('Slick')
    carbon=material('Composite')
    carbon.diffuse_color=(.009,.011,.014,1)
    white=material('Ivory')
    gold=material('Gold')
    red=material('RearLamp')
    red.diffuse_color=(1,.01,.001,1)
    visor=material('Glass',.175,.72)
    chassis(k)
    b.ops.object.select_all(action='DESELECT')
    for o in list(b.context.scene.objects):
        if o.type!='MESH' or 'wheel' in o.name:continue
        b.context.view_layer.objects.active=o
        o.select_set(True)
    b.ops.object.join()
    ob=b.context.object
    ob.name='Chassis'
    b.ops.object.transform_apply(location=True,rotation=True,scale=True)
    b.ops.export_scene.gltf(filepath=str(root/f'public/career/class{k}.glb'),export_format='GLB',export_yup=True,export_vertex_color='ACTIVE')
