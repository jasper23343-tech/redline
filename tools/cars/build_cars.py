"""Turn a raw Sketchfab GT3 model into the game's car contract (Blender, headless).

  blender -b -P tools/cars/build_cars.py -- build  <id>   -> work/cars/<id>.raw.glb + work/cars/<id>.meta.json
  blender -b -P tools/cars/build_cars.py -- render <id>   -> work/cars/<id>_front.png / _rear.png (re-imports public/models/<id>.glb)

Contract (matches src/car/Model.ts): x right, y up, -z forward (glTF); origin on the ground between the axles; wheel_fl/fr/rl/rr
nodes with their origin at the hub; real metres; one "paint", one "glass" material; interior in one mesh named "interior".
"""
import bpy, bmesh, sys, os, json, math, re
import numpy as np
from mathutils import Vector, Matrix

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import config as C  # noqa: E402

ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
WORK = os.path.join(ROOT, 'work', 'cars')

# triangle budgets per category (whole car, summed over its meshes); wheel parts are per corner
BUDGET = dict(paint=46000, trim=8000, carbon=9000, metal=3000, under=5000, glass=5000, headlight=5000, taillight=3500,
              interior=11000, tyre=2600, rim=3200, disc=700, caliper=700)

def srgb(h):
    c = [((h >> s) & 255) / 255 for s in (16, 8, 0)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]

# name -> (sRGB hex, metallic, roughness, alpha)
MATS = dict(
    paint=(0xb3121c, 0.2, 0.35, 1), glass=(0x0c1114, 0.0, 0.05, 0.25), tyre=(0x111111, 0.0, 0.92, 1),
    rim=(0x2b2d31, 0.85, 0.32, 1), brake_disc=(0x6b6c70, 0.8, 0.45, 1), caliper=(0xc01616, 0.2, 0.4, 1),
    headlight=(0xdde4e8, 0.0, 0.1, 1), taillight=(0x8a0a0a, 0.0, 0.2, 1), carbon=(0x0d0d0e, 0.3, 0.4, 1),
    metal=(0x8c9094, 0.9, 0.3, 1), trim=(0x1b1b1d, 0.1, 0.6, 1), underbody=(0x141414, 0.2, 0.7, 1), interior=(0x1c1c1e, 0.0, 0.8, 1),
)
CAT_MAT = dict(paint='paint', glass='glass', tyre='tyre', rim='rim', disc='brake_disc', caliper='caliper', headlight='headlight',
               taillight='taillight', carbon='carbon', metal='metal', trim='trim', under='underbody', interior='interior')

def log(*a):
    print('[cars]', *a, flush=True)

def tri_count(o):
    o.data.calc_loop_triangles()
    return len(o.data.loop_triangles)

def verts(o):
    n = len(o.data.vertices)
    co = np.empty(n * 3, dtype=np.float64)
    o.data.vertices.foreach_get('co', co)
    return co.reshape(n, 3)

def make_material(name):
    hexc, met, rough, alpha = MATS[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = srgb(hexc) + [1]
    b.inputs['Metallic'].default_value = met
    b.inputs['Roughness'].default_value = rough
    b.inputs['Alpha'].default_value = alpha
    if alpha < 1:
        try:
            m.surface_render_method = 'BLENDED'
        except Exception:
            m.blend_method = 'BLEND'
    return m

def key_of(o, use_mats=True):
    names = []
    p = o
    while p is not None and len(names) < 3:  # the mesh and its two nearest ancestors; higher ones are just file roots
        names.append(p.name)
        p = p.parent
    mats = [m.name for m in o.data.materials if m] if use_mats else []
    return ' '.join(names + mats).lower()

def classify(key, rules):
    for rx, cat in rules:
        if re.search(rx, key):
            return cat
    return C.DEFAULT_CAT

def load_raw(src, use_mats=True):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT, src))
    bpy.context.view_layer.update()
    meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    infos = {}
    for o in meshes:
        infos[o.name] = key_of(o, use_mats)
    # flatten: bake the world matrix into the vertices and drop the hierarchy
    for o in meshes:
        mw = o.matrix_world.copy()
        if o.data.users > 1:
            o.data = o.data.copy()
        o.parent = None
        o.data.transform(mw)
        if mw.determinant() < 0:
            o.data.flip_normals()
        o.matrix_world = Matrix.Identity(4)
    for o in list(bpy.context.scene.objects):
        if o.type != 'MESH':
            bpy.data.objects.remove(o, do_unlink=True)
    return meshes, infos

def separate_loose(o):
    """split one object into its loose parts; returns the list of resulting objects"""
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    before = set(bpy.context.scene.objects)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.separate(type='LOOSE')
    bpy.ops.object.mode_set(mode='OBJECT')
    return [x for x in bpy.context.scene.objects if x not in before] + [o]

def join(objs, name):
    objs = [o for o in objs if o.name in bpy.data.objects]
    if not objs:
        return None
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1:
        bpy.ops.object.join()
    r = bpy.context.view_layer.objects.active
    r.name = name
    r.data.name = name
    return r

def apply_matrix(objs, M):
    for o in objs:
        o.data.transform(M)

def decimate(o, target):
    t = tri_count(o)
    if t <= target:
        return
    bpy.context.view_layer.objects.active = o
    md = o.modifiers.new('dec', 'DECIMATE')
    md.ratio = max(0.02, target / t)
    md.use_collapse_triangulate = True
    v0 = verts(o)
    lo, hi = v0.min(0), v0.max(0)
    bpy.ops.object.modifier_apply(modifier=md.name)
    v1 = verts(o)
    if (v1.min(0) < lo - 0.02).any() or (v1.max(0) > hi + 0.02).any():
        # collapse occasionally flings a vertex of a degenerate mesh far away; cull every face that uses such a vertex
        bad = np.where(((v1 < lo - 0.02) | (v1 > hi + 0.02)).any(1))[0]
        log('   decimate stray verts', o.name, len(bad))
        bm = bmesh.new()
        bm.from_mesh(o.data)
        bm.verts.ensure_lookup_table()
        bmesh.ops.delete(bm, geom=[bm.verts[i] for i in bad], context='VERTS')
        bm.to_mesh(o.data)
        bm.free()

def smooth(o, deg=38):
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    try:  # imported custom normals can be wrong after the transforms / decimation: shade from the geometry instead
        bpy.ops.mesh.customdata_custom_splitnormals_clear()
    except Exception:
        pass
    try:
        bpy.ops.object.shade_smooth_by_angle(angle=math.radians(deg))
    except Exception:
        bpy.ops.object.shade_smooth()

def strip_uv(o):
    for l in list(o.data.uv_layers):
        o.data.uv_layers.remove(l)
    for a in list(o.data.color_attributes):
        o.data.color_attributes.remove(a)

def kill_by_uv(o, rects):
    """delete faces whose UV centroid lies in any rect (u0,v0,u1,v1; v up as in glTF flipped to Blender)"""
    me = o.data
    if not me.uv_layers:
        return
    uv = np.empty(len(me.loops) * 2)
    me.uv_layers.active.data.foreach_get('uv', uv)
    uv = uv.reshape(-1, 2)
    bm = bmesh.new()
    bm.from_mesh(me)
    uvl = bm.loops.layers.uv.active
    dele = []
    for f in bm.faces:
        c = np.mean([l[uvl].uv[:] for l in f.loops], axis=0)
        for (u0, v0, u1, v1) in rects:
            if u0 <= c[0] <= u1 and v0 <= c[1] <= v1:
                dele.append(f)
                break
    bmesh.ops.delete(bm, geom=dele, context='FACES')
    bm.to_mesh(me)
    bm.free()

def islands(o):
    """connected face groups of a mesh: list of (face index array, bbox min, bbox max) in the object's (blender) space"""
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bm.faces.ensure_lookup_table()
    seen = set()
    out = []
    for f0 in bm.faces:
        if f0.index in seen:
            continue
        stack, idx, pts = [f0], [], []
        seen.add(f0.index)
        while stack:
            f = stack.pop()
            idx.append(f.index)
            for v in f.verts:
                pts.append(v.co[:])
                for nf in v.link_faces:
                    if nf.index not in seen:
                        seen.add(nf.index)
                        stack.append(nf)
        pts = np.array(pts)
        out.append((idx, pts.min(0), pts.max(0)))
    bm.free()
    return out

def kill_islands(o, rules, dump=False):
    """remove small loose islands (badges, logos) by size and car-space box [x0,x1,up0,up1,z0,z1]; dump=True lists candidates"""
    isl = islands(o)
    kill = []
    for idx, a, b in isl:
        size = float(max(b - a))
        # car space: x, up=z_b, z=-y_b
        cx, cu, cz = (a[0] + b[0]) / 2, (a[2] + b[2]) / 2, -(a[1] + b[1]) / 2
        if dump and size < 0.3 and len(isl) > 1:
            log('   island', o.name, 'tris~%d' % len(idx), 'size %.3f' % size, 'centre x%.3f up%.3f z%.3f' % (cx, cu, cz))
        for r in rules:
            if size <= r.get('maxdim', 0.3) and r['box'][0] <= cx <= r['box'][1] and r['box'][2] <= cu <= r['box'][3] and r['box'][4] <= cz <= r['box'][5]:
                kill += idx
                break
    if kill:
        bm = bmesh.new()
        bm.from_mesh(o.data)
        bm.faces.ensure_lookup_table()
        bmesh.ops.delete(bm, geom=[bm.faces[i] for i in set(kill)], context='FACES')
        bm.to_mesh(o.data)
        bm.free()
        log('   removed', len(set(kill)), 'faces from', o.name)

def kill_bright_uv(o, thresh):
    """delete faces whose UV centre sits on a bright pixel of the object's base-colour texture (logo / sponsor art on a black atlas)"""
    img = None
    for m in o.data.materials:
        if m and m.node_tree:
            for n in m.node_tree.nodes:
                if n.type == 'TEX_IMAGE' and n.image and 'normal' not in n.image.name.lower():
                    img = n.image
                    break
        if img:
            break
    if img is None or not o.data.uv_layers:
        return
    img = img.copy()
    img.scale(256, 256)
    px = np.array(img.pixels[:], dtype=np.float32).reshape(256, 256, 4)[:, :, :3].max(axis=2)
    bm = bmesh.new()
    bm.from_mesh(o.data)
    uvl = bm.loops.layers.uv.active
    dele = []
    for f in bm.faces:
        u = sum(l[uvl].uv[0] for l in f.loops) / len(f.loops)
        v = sum(l[uvl].uv[1] for l in f.loops) / len(f.loops)
        if px[min(255, max(0, int((v % 1.0) * 256))), min(255, max(0, int((u % 1.0) * 256)))] > thresh:
            dele.append(f)
    log('   bright-uv faces removed from', o.name, len(dele), 'of', len(bm.faces))
    bmesh.ops.delete(bm, geom=dele, context='FACES')
    bm.to_mesh(o.data)
    bm.free()

def build(cid):
    cfg = C.CARS[cid]
    meshes, infos = load_raw(cfg['src'], cfg.get('key_mats', True))
    objs = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    log(cid, 'imported', len(objs), 'meshes', sum(tri_count(o) for o in objs), 'tris')

    # 1. classify
    cats = {}
    for o in objs:
        cats[o.name] = classify(infos.get(o.name) or key_of(o), cfg['rules'])
    # kill sponsor / badge faces by UV region (material-name regex -> rects) before anything is merged
    for o in objs:
        for rx, rects in cfg.get('kill_uv', {}).items():
            if re.search(rx, infos.get(o.name, '')):
                kill_by_uv(o, rects)
    for o in objs:
        for rx, th in cfg.get('kill_bright_uv', {}).items():
            if re.search(rx, infos.get(o.name, '')):
                kill_bright_uv(o, th)
    for o in [o for o in objs if cats[o.name] == 'drop']:
        bpy.data.objects.remove(o, do_unlink=True)
    objs = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    cat_of = {o.name: cats[o.name] for o in objs}
    stat = {}
    for o in objs:
        stat[cat_of[o.name]] = stat.get(cat_of[o.name], 0) + tri_count(o)
    log(cid, 'tris by category (raw)', stat)
    if os.environ.get('CARS_SURVEY'):
        for cat in os.environ['CARS_SURVEY'].split(','):
            rows = sorted(((tri_count(o), infos.get(o.name, o.name)[:110]) for o in objs if cat_of[o.name] == cat), reverse=True)[:int(os.environ.get('CARS_N', 25))]
            for t, k in rows:
                log('  ', cat, t, k)

    # 2. wheel parts: split into loose pieces so merged wheel meshes can be assigned per corner
    wheel_cats = ('tyre', 'rim', 'disc', 'caliper', 'wheel')  # 'wheel': undifferentiated wheel parts, split into tyre/rim by radius below
    pieces = []
    for o in list(objs):
        c = cat_of[o.name]
        if c in wheel_cats:
            parts = separate_loose(o) if cfg.get('split_wheels', True) else [o]
            for p in parts:
                cat_of[p.name] = c
                pieces.append(p)
    objs = [o for o in bpy.context.scene.objects if o.type == 'MESH']

    # 3. frame: yaw from the body footprint, tilt + origin from the four hubs
    body = [o for o in objs if cat_of[o.name] in ('paint', 'glass')]
    P = np.vstack([verts(o)[:, :2] for o in body])
    P = P - P.mean(axis=0)
    w, v = np.linalg.eigh(np.cov(P.T))
    ax = v[:, np.argmax(w)]
    ang = math.atan2(ax[1], ax[0])  # long axis angle
    R = Matrix.Rotation(math.pi / 2 - ang, 4, 'Z')  # long axis -> +Y
    apply_matrix(objs, R)
    # front = +Y: the head lamps must sit ahead of the tail lamps (cfg['flip'] forces the answer when lamps are ambiguous)
    hy = [verts(o)[:, 1].mean() for o in objs if cat_of[o.name] == 'headlight']
    ty = [verts(o)[:, 1].mean() for o in objs if cat_of[o.name] == 'taillight']
    flip = cfg.get('flip')
    if flip is None:
        ref = float(np.vstack([verts(o) for o in body])[:, 1].mean())  # lamps vs the body centre when one lamp kind is missing
        flip = bool(hy and ty and np.mean(hy) < np.mean(ty)) if (hy and ty) else bool((hy and np.mean(hy) < ref) or (ty and np.mean(ty) > ref))
    log(cid, 'flip' if flip else 'no flip', 'head y %.3f tail y %.3f' % (np.mean(hy) if hy else 0, np.mean(ty) if ty else 0))
    if flip:
        Rf = Matrix.Rotation(math.pi, 4, 'Z')
        apply_matrix(objs, Rf)

    def hubs_from(parts):
        """corner -> (all vertices of that corner's tyre pieces, bbox centre); corners by the middle of the piece centres' extent"""
        src = [p for p in parts if cat_of[p.name] == 'tyre' and len(p.data.vertices) > 100] or [p for p in parts if cat_of[p.name] == 'wheel']
        cs = np.array([(verts(p).min(0) + verts(p).max(0)) / 2 for p in src])
        # axle / side split at the middle of the robust extent (the median is skewed when one axle has more pieces)
        mx_, my_ = [(np.percentile(cs[:, i], 3) + np.percentile(cs[:, i], 97)) / 2 for i in (0, 1)]
        grp = {}
        for p, c in zip(src, cs):
            grp.setdefault(('f' if c[1] > my_ else 'r') + ('l' if c[0] < mx_ else 'r'), []).append(verts(p))
        return {k: (np.vstack(v), (np.vstack(v).min(0) + np.vstack(v).max(0)) / 2) for k, v in grp.items()}, my_

    hubs, ymid = hubs_from(pieces)
    if len(hubs) != 4:
        raise RuntimeError('found %d tyres, wanted 4: %s' % (len(hubs), list(hubs)))
    H = np.array([hubs[k][1] for k in ('fl', 'fr', 'rl', 'rr')])
    # tilt: plane through the hubs
    cen = H.mean(0)
    n = np.linalg.svd(H - cen)[2][-1]
    if n[2] < 0:
        n = -n
    zaxis = Vector((0, 0, 1))
    nv = Vector(n)
    tilt = nv.rotation_difference(zaxis).to_matrix().to_4x4()
    apply_matrix(objs, tilt)
    hubs, ymid = hubs_from(pieces)
    # yaw refinement: the footprint PCA can be a degree or two off; make the axles exactly perpendicular to the car's axis
    Hh = np.array([hubs[k][1] for k in ('fl', 'fr', 'rl', 'rr')])
    axle = (Hh[1] - Hh[0] + Hh[3] - Hh[2]) / 2
    yaw = math.atan2(axle[1], axle[0])
    log(cid, 'yaw refinement deg', round(math.degrees(yaw), 2))
    apply_matrix(objs, Matrix.Rotation(-yaw, 4, 'Z'))
    hubs, ymid = hubs_from(pieces)
    H = np.array([hubs[k][1] for k in ('fl', 'fr', 'rl', 'rr')])
    tyre_d = max(np.ptp(hubs[k][0][:, 2]) for k in hubs)
    scale = 10 ** round(math.log10(0.70 / tyre_d))
    log(cid, 'tilt deg', round(math.degrees(nv.angle(zaxis)), 2), 'tyre dia raw', round(tyre_d, 5), 'scale', scale)
    zmin = min(hubs[k][0][:, 2].min() for k in hubs)
    T = Matrix.Scale(scale, 4) @ Matrix.Translation((-H[:, 0].mean(), -H[:, 1].mean(), -zmin))
    apply_matrix(objs, T)

    # 3b. loose badges / logos that are part of a bigger mesh
    for o in [o for o in bpy.context.scene.objects if o.type == 'MESH' and cat_of.get(o.name) not in wheel_cats]:
        k = infos.get(o.name, '')
        for rx, rules in cfg.get('kill_islands', {}).items():
            if re.search(rx, k):
                kill_islands(o, rules)
        if os.environ.get('CARS_ISLANDS') and re.search(os.environ['CARS_ISLANDS'], k):
            kill_islands(o, [], dump=True)

    # 3c. one mesh holding both head and tail lamps: front half -> headlight, rear half -> taillight
    for o in [o for o in bpy.context.scene.objects if o.type == 'MESH']:
        if cfg.get('split_lamps') and re.search(cfg['split_lamps'], infos.get(o.name, '')):
            tail = o.copy()
            tail.data = o.data.copy()
            bpy.context.scene.collection.objects.link(tail)
            for obj, keep_front in ((o, True), (tail, False)):
                bm = bmesh.new()
                bm.from_mesh(obj.data)
                bmesh.ops.delete(bm, geom=[f for f in bm.faces if (f.calc_center_median().y > 0) != keep_front], context='FACES')
                bm.to_mesh(obj.data)
                bm.free()
            tail.name = o.name + '_tail'
            cat_of[o.name], cat_of[tail.name] = 'headlight', 'taillight'
            infos[tail.name] = infos[o.name]

    # 4. wheel corners (after the frame is final, front = +Y)
    pieces = [p for p in pieces if p.name in bpy.data.objects]
    corner = {}
    cs = {p.name: (verts(p).min(0) + verts(p).max(0)) / 2 for p in pieces}
    for p in pieces:  # the origin now sits between the axles and on the centre line
        c = cs[p.name]
        corner[p.name] = ('f' if c[1] > 0 else 'r') + ('l' if c[0] < 0 else 'r')
    # undifferentiated wheel parts: tyre = anything reaching the tyre's outer radius around the hub, the rest is rim
    for k in ('fl', 'fr', 'rl', 'rr'):
        wp = [p for p in pieces if corner[p.name] == k and cat_of[p.name] == 'wheel']
        if not wp:
            continue
        Vk = np.vstack([verts(p) for p in wp])
        hub = (Vk.min(0) + Vk.max(0)) / 2
        R = np.ptp(Vk[:, 2]) / 2
        for p in wp:
            v = verts(p)
            r = np.sqrt((v[:, 1] - hub[1]) ** 2 + (v[:, 2] - hub[2]) ** 2).max()
            cat_of[p.name] = 'tyre' if r > 0.86 * R else 'rim'
        if os.environ.get('CARS_DEBUG'):
            tp = [p for p in wp if cat_of[p.name] == 'tyre']
            Tk = np.vstack([verts(p) for p in tp])
            log('   corner', k, 'wheel pieces', len(wp), 'tyre pieces', len(tp), 'hub(union)', np.round(hub, 3), 'R', round(R, 3), 'tyre bbox size', np.round(np.ptp(Tk, axis=0), 3), 'tyre centre', np.round((Tk.min(0) + Tk.max(0)) / 2, 3))
    log(cid, 'wheel pieces', {k: sum(1 for p in pieces if corner[p.name] == k) for k in ('fl', 'fr', 'rl', 'rr')})

    # 5. group + join
    groups = {}
    for o in [o for o in bpy.context.scene.objects if o.type == 'MESH']:
        c = cat_of[o.name]
        k = (c, corner.get(o.name)) if c in wheel_cats else (c, None)
        groups.setdefault(k, []).append(o)
    joined = {}
    for (c, cr), lst in groups.items():
        nm = (c if c in ('paint', 'glass', 'interior') else CAT_MAT[c]) + ('_' + cr if cr else '')
        if c == 'disc': nm = 'brake_disc_' + cr
        if c == 'caliper': nm = 'caliper_' + cr
        if c == 'under': nm = 'underbody'
        if c == 'headlight': nm = 'headlight'
        if c == 'taillight': nm = 'taillight'
        joined[(c, cr)] = join(lst, nm)
    mats = {n: make_material(n) for n in MATS}
    if 'rim_color' in cfg:
        mats['rim'].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = srgb(cfg['rim_color']) + [1]
    if 'caliper_color' in cfg:
        mats['caliper'].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = srgb(cfg['caliper_color']) + [1]
    for (c, cr), o in joined.items():
        strip_uv(o)
        o.data.materials.clear()
        o.data.materials.append(mats[CAT_MAT[c]])

    if cfg.get('fix_normals'):  # sources with mixed winding: make every shell face outwards again
        for o in joined.values():
            bpy.ops.object.select_all(action='DESELECT')
            o.select_set(True)
            bpy.context.view_layer.objects.active = o
            bpy.ops.object.mode_set(mode='EDIT')
            bpy.ops.mesh.select_all(action='SELECT')
            bpy.ops.mesh.normals_make_consistent(inside=False)
            bpy.ops.object.mode_set(mode='OBJECT')

    # 6. decimate per category budget
    by_cat = {}
    for (c, cr), o in joined.items():
        by_cat.setdefault(c, []).append(o)
    for c, lst in by_cat.items():
        tot = sum(tri_count(o) for o in lst)
        per_corner = c in wheel_cats
        for o in lst:
            tgt = BUDGET[c] * cfg.get('budget_scale', {}).get(c, 1.0) * (1 if per_corner else tri_count(o) / tot)
            decimate(o, int(tgt))
            smooth(o, 30 if c in ('tyre', 'rim') else 40)
    # keep disc/caliper/tyre/rim budgets honest: they are per corner (see above)

    # 7. wheel nodes: empty at the hub; tyre + rim become children with vertices relative to the hub
    nodes = {}
    corner_idx = dict(fl=0, fr=1, rl=2, rr=3)
    wheel_info = {}
    for cr in ('fl', 'fr', 'rl', 'rr'):
        t = joined[('tyre', cr)]
        vt = verts(t)
        hub = (vt.min(0) + vt.max(0)) / 2
        radius = (vt[:, 2].max() - vt[:, 2].min()) / 2
        wheel_info[cr] = dict(hub=[float(hub[0]), float(hub[2]), float(-hub[1])], radius=float(radius), width=float(np.ptp(vt[:, 0])))
        e = bpy.data.objects.new('wheel_' + cr, None)
        e.empty_display_type = 'PLAIN_AXES'
        bpy.context.scene.collection.objects.link(e)
        e.location = Vector(hub)
        for c in ('tyre', 'rim'):
            o = joined.get((c, cr))
            if o is None:
                continue
            o.data.transform(Matrix.Translation(-Vector(hub)))
            o.parent = e
            o.location = (0, 0, 0)
            o.name = 'wheel_%s_%s' % (cr, c)
        nodes[cr] = e
    for cr in ('fl', 'fr', 'rl', 'rr'):
        for c in ('disc', 'caliper'):
            o = joined.get((c, cr))
            if o is not None:
                o.location = (0, 0, 0)

    # 8. measurements (car space: x, y=up, z=-forward)
    allm = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    def world_verts(o):
        v = verts(o)
        if o.parent is not None:
            v = v + np.array(o.parent.location)
        return v
    V = np.vstack([world_verts(o) for o in allm if o.name != 'interior'])
    mn, mx = V.min(0), V.max(0)
    if os.environ.get('CARS_DEBUG'):
        for o in allm:
            w = world_verts(o)
            log('   obj', o.name, len(w), [round(float(x), 2) for x in w.min(0)], [round(float(x), 2) for x in w.max(0)])
    glass = verts(joined[('glass', None)])
    paint = verts(joined[('paint', None)])
    meta = dict(
        wheels={k: dict(pos=[round(x, 4) for x in wheel_info[k]['hub']], tyreRadius=round(wheel_info[k]['radius'], 4),
                        tyreWidth=round(wheel_info[k]['width'], 4)) for k in wheel_info},
        length=round(float(mx[1] - mn[1]), 3), width=round(float(mx[0] - mn[0]), 3), height=round(float(mx[2] - mn[2]), 3),
        noseZ=round(float(-mx[1]), 3), tailZ=round(float(-mn[1]), 3),
        wheelbase=round(float(wheel_info['fl']['hub'][2] * -1 + wheel_info['rl']['hub'][2]), 3),
        paintMaterial='paint', glassMaterial='glass', interiorNodes=['interior'],
        triangles=sum(tri_count(o) for o in allm),
        glassTop=round(float(glass[:, 2].max()), 3),
    )
    meta['eye'], meta['bonnetEye'] = eye_points(glass, paint, mx, mn)
    meta['license'] = cfg['license']
    meta['notes'] = cfg.get('notes', [])
    meta['paintBBox'] = [round(float(x), 3) for x in list(paint.min(0)) + list(paint.max(0))]

    # 9. export
    for o in allm:
        o.select_set(False)
    bpy.ops.object.select_all(action='SELECT')
    out = os.path.join(WORK, cid + '.raw.glb')
    os.makedirs(WORK, exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_yup=True, export_apply=False,
                              export_materials='EXPORT', export_image_format='NONE', export_cameras=False, export_lights=False,
                              export_texcoords=False, export_attributes=False)
    json.dump(meta, open(os.path.join(WORK, cid + '.meta.json'), 'w'), indent=1)
    log(cid, 'exported', out, meta['triangles'], 'tris', meta['length'], 'x', meta['width'], 'x', meta['height'], 'wb', meta['wheelbase'])

def eye_points(glass, paint, mx, mn):
    """suggested driver eye (left-hand drive) and bonnet camera, in car space (blender y-forward -> z = -y)"""
    top = glass[:, 2].max()
    # windscreen header: the forward-most glass vertices that sit at roof height near the centre line
    hdr = glass[(glass[:, 2] > top - 0.14) & (np.abs(glass[:, 0]) < 0.45)]
    hz = hdr[:, 1].max() if len(hdr) else 0.0  # forward-most is the largest blender y
    eye = [-0.36, round(float(top - 0.16), 3), round(float(-(hz - 0.42)), 3)]
    nose = mx[1]
    band = paint[(np.abs(paint[:, 0]) < 0.2) & (paint[:, 1] > nose - 1.35) & (paint[:, 1] < nose - 0.95)]
    by = band[:, 2].max() if len(band) else 0.95
    bonnet = [0.0, round(float(by + 0.05), 3), round(float(-(nose - 1.15)), 3)]
    return eye, bonnet

def render(cid):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    glb = os.path.join(ROOT, 'public', 'models', cid + '.glb')
    try:
        bpy.ops.import_scene.gltf(filepath=glb)
    except Exception:
        glb = os.path.join(WORK, cid + '.raw.glb')
        bpy.ops.import_scene.gltf(filepath=glb)
    sc = bpy.context.scene
    sc.render.resolution_x, sc.render.resolution_y = 960, 540
    sc.eevee.taa_render_samples = 12
    try:
        sc.render.engine = 'BLENDER_EEVEE'
    except Exception:
        sc.render.engine = 'BLENDER_EEVEE_NEXT'
    w = bpy.data.worlds.new('w')
    w.use_nodes = True
    w.node_tree.nodes['Background'].inputs['Color'].default_value = (0.55, 0.62, 0.7, 1)
    w.node_tree.nodes['Background'].inputs['Strength'].default_value = 1.0
    sc.world = w
    ground = bpy.data.objects.new('g', bpy.data.meshes.new('g'))
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=12)
    bm.to_mesh(ground.data)
    bm.free()
    sc.collection.objects.link(ground)
    gm = bpy.data.materials.new('g')
    gm.use_nodes = True
    gm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.25, 0.25, 0.25, 1)
    ground.data.materials.append(gm)
    sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN'))
    sun.data.energy = 4
    sun.rotation_euler = (math.radians(50), 0, math.radians(35))
    sc.collection.objects.link(sun)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    cam.data.lens = 40
    sc.collection.objects.link(cam)
    sc.camera = cam
    # game space: forward is -z; the importer maps that to +y in blender. front 3/4 = ahead-left, rear 3/4 = behind-right
    for name, pos in (('front', (-4.2, 5.6, 1.5)), ('rear', (4.4, -5.8, 1.6))):
        cam.location = pos
        d = Vector((0, 0, 0.6)) - Vector(pos)
        cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
        sc.render.filepath = os.path.join(WORK, '%s_%s.png' % (cid, name))
        bpy.ops.render.render(write_still=True)
    log(cid, 'rendered')

if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--') + 1:]
    mode, cid = args[0], args[1]
    {'build': build, 'render': render}[mode](cid)
