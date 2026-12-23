import json, struct, numpy as np, os
class Glb:
    """just enough glTF for quantised meshes and loose arrays"""
    def __init__(s): s.b = bytearray(); s.j = dict(asset=dict(version='2.0', generator='tools/career_driver.py'), extensionsUsed=['KHR_mesh_quantization'], extensionsRequired=['KHR_mesh_quantization'], scene=0, scenes=[dict(nodes=[])], nodes=[], meshes=[], accessors=[], bufferViews=[], materials=[], extras={})
    def add(s, a, kind, norm=False, target=None):
        a = np.ascontiguousarray(a)
        while len(s.b) % 4: s.b.append(0)
        v = dict(buffer=0, byteOffset=len(s.b), byteLength=a.nbytes)
        if target: v['target'] = target
        if target == 34962: v['byteStride'] = a.strides[0]
        s.b += a.tobytes(); s.j['bufferViews'].append(v)
        c = {'int8': 5120, 'uint8': 5121, 'int16': 5122, 'uint16': 5123, 'uint32': 5125, 'float32': 5126}[a.dtype.name]
        o = dict(bufferView=len(s.j['bufferViews']) - 1, componentType=c, count=len(a), type=kind)
        if norm: o['normalized'] = True
        if kind == 'VEC3' and target: o['min'], o['max'] = a[:, :3].min(0).tolist(), a[:, :3].max(0).tolist()
        s.j['accessors'].append(o); return len(s.j['accessors']) - 1
    def mesh(s, name, p, n, t, extra={}, unit=1000., scale=.01):
        """unit: integer steps per model unit, scale: model units to metres"""
        pad = lambda a, d: np.c_[a, np.zeros(len(a), a.dtype)].astype(d)
        at = dict(POSITION=s.add(pad(np.round(p * unit), np.int16), 'VEC3', target=34962), NORMAL=s.add(pad(np.round(n * 127), np.int8), 'VEC3', True, 34962))
        for k, v in extra.items(): at[k] = s.add(v, {1: 'SCALAR', 2: 'VEC2', 4: 'VEC4'}[v.shape[1]], True, 34962)
        i = s.add(t.astype(np.uint16 if len(p) < 65535 else np.uint32).reshape(-1), 'SCALAR', target=34963)
        s.j['meshes'].append(dict(name=name, primitives=[dict(attributes=at, indices=i)])); s.j['nodes'].append(dict(name=name, mesh=len(s.j['meshes']) - 1, scale=[scale / unit] * 3)); s.j['scenes'][0]['nodes'].append(len(s.j['nodes']) - 1)
    def cards(s, group, name, v):
        P, G, W, S, T = (v[k] for k in 'PGWST'); n, k = P.shape[:2]; seed = np.random.default_rng(1).integers(0, 255, n)
        e = dict(n=n, k=k, p=s.add(np.round(P.reshape(-1, 3) * 1000).astype(np.int16), 'VEC3'), g=s.add(np.c_[np.round(np.nan_to_num(G).reshape(-1, 3) * 127), np.round(np.nan_to_num(S).reshape(-1) * 127)].astype(np.int8), 'VEC4'),
                 w=s.add(np.c_[np.clip(np.round(W.reshape(-1) * 120), 0, 255), np.repeat(T, k), np.repeat(seed, k), np.zeros(n * k)].astype(np.uint8), 'VEC4'))
        s.j['extras'].setdefault(group, {})[name] = e
    def write(s, path):
        while len(s.b) % 4: s.b.append(0)
        s.j['buffers'] = [dict(byteLength=len(s.b))]
        if not s.j['materials']: del s.j['materials']
        j = json.dumps(s.j, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
        with open(path, 'wb') as f: f.write(struct.pack('<III', 0x46546c67, 2, 28 + len(j) + len(s.b)) + struct.pack('<II', len(j), 0x4e4f534a) + j + struct.pack('<II', len(s.b), 0x4e4942) + s.b)
        print(path, os.path.getsize(path))
