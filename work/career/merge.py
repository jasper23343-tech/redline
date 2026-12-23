    # Bake fixed colours per face corner. Only the team panel needs a runtime material swap.
    data=ob.data
    for uv in list(data.uv_layers):data.uv_layers.remove(uv)
    for attr in list(data.color_attributes):data.color_attributes.remove(attr)
    attr=data.color_attributes.new('Color','BYTE_COLOR','CORNER')
    colors={carbon:(31,33,39),gold:(255,182,27),white:(246,239,211),red:(255,21,8),visor:(17,51,74),paint:(255,255,255)}
    ids=[]
    for face in data.polygons:
        m=data.materials[face.material_index]
        ids.append(int(m==paint))
        c=(*[x/255 for x in colors[m]],1)
        for i in face.loop_indices:attr.data[i].color_srgb=c
    data.materials.clear()
    data.materials.append(material('Fixed'))
    data.materials.append(paint)
    for face,idx in zip(data.polygons,ids):face.material_index=idx
    b.ops.export_scene.gltf(filepath=str(root/f'public/career/class{k}.glb'),export_format='GLB',export_yup=True,export_vertex_color='ACTIVE')
