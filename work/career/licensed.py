def licensed(k):
    from mathutils import Matrix
    import urllib.request
    source={2:'088/a11b00033ce344aba75918fea71b1863',4:'018/a95e66e713b74626ac950bff8a08d7d2'}[k]
    file=root/'work/career'/('f10.glb' if k==2 else 'f19.glb')
    file.parent.mkdir(parents=True,exist_ok=True)
    if not file.exists():
        urllib.request.urlretrieve('https://huggingface.co/datasets/allenai/objaverse/resolve/main/glbs/000-'+source+'.glb',file)
    b.ops.import_scene.gltf(filepath=str(file),import_shading='NORMALS')
    keep=[]
    for o in list(b.context.scene.objects):
        if o.type!='MESH':continue
        name=o.data.materials[0].name
        if k==2:
            if name not in ['chassis_mat','wing_mat']:continue
            # Remove the turntable and studio rotation. +Z source nose maps to Blender +Y.
            mat=Matrix.Diagonal((-.306,-.306,.306,1.0))
            mat.translation=(0,0,.519)
            finish=paint if name=='chassis_mat' else carbon
        else:
            if int(o.name.split('_')[1]) not in (4,6,7,8,9,10,11,13,14,26,27,28,29):continue
            mat=Matrix.Rotation(-math.pi/2,4,'Z') @ Matrix.Scale(.4,4)
            mat.translation=(0,.17,-.262)
            mat=mat @ o.matrix_world
            finish={'body':paint,'Livery_Colour_2':white,'backlight':red,'mirror.001':visor,'Grey':gold}.get(name,carbon)
        keep.append((o,mat,finish))
    assert len(keep)==(2 if k==2 else 13)
    for o,mat,finish in keep:
        o.parent=None
        o.matrix_world=Matrix.Identity(4)
        o.data.transform(mat)
        o.data.materials.clear()
        o.data.materials.append(finish)
    for o in list(b.context.scene.objects):
        if o not in [x[0] for x in keep]:b.data.objects.remove(o,do_unlink=True)
    b.context.view_layer.update()
    for o,_,_ in keep:
        print('BOUNDS',o.name,[round(x,3) for x in o.dimensions])
    for s in [-1,1]:
        if k==2:
            wheel(s,True,1.34,.827,.322,.269)
            wheel(s,False,-1.347,.812,.332,.318)
        else:
            wheel(s,True,1.899,.836,.346,.313)
            wheel(s,False,-1.898,.804,.346,.392)
    driver()
