# Download selected CC0 Poly Haven assets into public/assets/ph/<id>/ and write manifest.json.
# --tex <ids>: fetch only those textures (see below).
import json, os, sys, urllib.request
OUT = 'public/assets/ph'
UA = {'User-Agent': 'redline-dev/0.1 (personal project)'}
TEX = {  # id: resolution
    'asphalt_track': '2k', 'worn_asphalt': '1k', 'road_damaged': '1k', 'brushed_concrete': '1k', 'concrete_wall_008': '1k',
    'gravel_road': '1k', 'leafy_grass': '2k', 'sparse_grass': '1k', 'forest_ground_04': '2k', 'forest_leaves_02': '1k',
    'aerial_grass_rock': '1k', 'rock_face': '1k', 'mossy_rock': '1k', 'metal_plate': '1k', 'white_plaster_rough_01': '1k',
    'roof_slates_02': '1k', 'pine_bark': '1k', 'bark_brown_02': '1k', 'dirt': '1k',
}
MODELS = ['fir_tree_01', 'pine_tree_01', 'fir_sapling', 'fir_sapling_medium', 'pine_sapling_medium', 'tree_small_02',
          'shrub_01', 'shrub_02', 'shrub_03', 'shrub_04', 'fern_02', 'grass_medium_01', 'grass_medium_02', 'dandelion_01',
          'celandine_01', 'nettle_plant', 'moss_01', 'rock_moss_set_01', 'rock_moss_set_02', 'boulder_01', 'tree_stump_01',
          'dead_tree_trunk', 'dry_branches_medium_01']
HDRI = {'kloppenheim_06_puresky': '2k', 'kloppenheim_06': '1k'}
MAPS = {'Diffuse': 'diff', 'nor_gl': 'nor_gl', 'Rough': 'rough', 'arm': 'arm', 'AO': 'ao', 'Displacement': 'disp'}

def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120).read()
def save(url, path):
    if os.path.exists(path) and os.path.getsize(path) > 0: return os.path.getsize(path)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    b = get(url); open(path, 'wb').write(b); return len(b)

if '--tex' in sys.argv:
    # textures only: python tools/fetch_polyhaven.py --tex id1 id2 ...  -> 1k jpg (diff, nor_gl, arm) into data/raw/ph/tex,
    # converted to WebP in public/assets/ph/<id>/ and merged into public/assets/manifest.json (nothing else is touched)
    from PIL import Image
    ids = sys.argv[sys.argv.index('--tex') + 1:]
    man_path = 'public/assets/manifest.json'
    man = json.load(open(man_path, encoding='utf-8'))
    total = 0
    for tid in ids:
        files = json.loads(get(f'https://api.polyhaven.com/files/{tid}'))
        entry = {}
        for key, short in (('Diffuse', 'diff'), ('nor_gl', 'nor_gl'), ('arm', 'arm')):
            f = files.get(key, {}).get('1k', {}).get('jpg')
            if not f: continue
            raw = f'data/raw/ph/tex/{tid}/{tid}_{short}_1k.jpg'
            total += save(f['url'], raw)
            out = f'{OUT}/{tid}/{tid}_{short}_1k.webp'
            os.makedirs(os.path.dirname(out), exist_ok=True)
            Image.open(raw).convert('RGB').save(out, 'WEBP', quality=88 if short == 'diff' else 92, method=6)
            entry[short] = out.replace('public/', '')
        man['textures'][tid] = entry
        print('tex', tid, list(entry), f'{total/1e6:.1f} MB downloaded', flush=True)
    json.dump(man, open(man_path, 'w', encoding='utf-8'), indent=1)
    sys.exit(0)

manifest = {'license': 'CC0 (polyhaven.com)', 'textures': {}, 'models': {}, 'hdris': {}}
total = 0
for tid, res in TEX.items():
    files = json.loads(get(f'https://api.polyhaven.com/files/{tid}'))
    entry = {}
    for key, short in MAPS.items():
        if key not in files or short in ('ao', 'disp'): continue
        f = files[key].get(res, {}).get('jpg')
        if not f: continue
        p = f'{OUT}/{tid}/{tid}_{short}_{res}.jpg'
        total += save(f['url'], p); entry[short] = p.replace('public/', '')
    manifest['textures'][tid] = entry
    print('tex', tid, list(entry), f'{total/1e6:.1f} MB', flush=True)
for mid in MODELS:
    files = json.loads(get(f'https://api.polyhaven.com/files/{mid}'))
    g = files.get('gltf', {}).get('1k', {}).get('gltf')
    if not g: print('no gltf', mid); continue
    base = f'data/raw/ph/{mid}'
    total += save(g['url'], f'{base}/{mid}_1k.gltf')
    for rel, inc in g.get('include', {}).items():
        total += save(inc['url'], f'{base}/{rel}')
    manifest['models'][mid] = f'assets/ph/{mid}/{mid}_1k.gltf'
    print('model', mid, f'{total/1e6:.1f} MB', flush=True)
for hid, res in HDRI.items():
    files = json.loads(get(f'https://api.polyhaven.com/files/{hid}'))
    f = files['hdri'][res]['hdr']
    p = f'{OUT}/{hid}/{hid}_{res}.hdr'
    total += save(f['url'], p); manifest['hdris'][hid] = p.replace('public/', '')
    print('hdri', hid, f'{total/1e6:.1f} MB', flush=True)
json.dump(manifest, open(f'{OUT}/manifest.json', 'w'), indent=1)
print('total', f'{total/1e6:.1f} MB')
