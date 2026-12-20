"""Merge work/cars/<id>.meta.json + public/models/<id>.glb sizes into public/models/cars.json."""
import json, os, glob
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
out = {}
for f in sorted(glob.glob(os.path.join(ROOT, 'work', 'cars', '*.meta.json'))):
    cid = os.path.basename(f).split('.')[0]
    glb = os.path.join(ROOT, 'public', 'models', cid + '.glb')
    if not os.path.exists(glb):
        continue
    m = json.load(open(f))
    w = m.pop('wheels')
    order = ('fl', 'fr', 'rl', 'rr')
    m = dict(
        url='models/%s.glb' % cid, fileMB=round(os.path.getsize(glb) / 1048576, 2), triangles=m.pop('triangles'),
        length=m.pop('length'), width=m.pop('width'), height=m.pop('height'), wheelbase=m.pop('wheelbase'),
        wheelNodes=['wheel_' + k for k in order],
        wheelPos=[w[k]['pos'] for k in order],
        tyreRadius=round(sum(w[k]['tyreRadius'] for k in order) / 4, 4),
        tyreRadii={k: w[k]['tyreRadius'] for k in order}, tyreWidth=round(sum(w[k]['tyreWidth'] for k in order) / 4, 3),
        paintMaterials=['paint'], glassMaterials=['glass'],
        cockpitHide=['interior'],          # the whole cabin is one mesh named "interior"
        lampMaterials=dict(head='headlight', tail='taillight'),
        brakeMeshes=['brake_disc_fl', 'brake_disc_fr', 'brake_disc_rl', 'brake_disc_rr', 'caliper_fl', 'caliper_fr', 'caliper_rl', 'caliper_rr'],
        noseZ=m.pop('noseZ'), tailZ=m.pop('tailZ'),
        eye=m.pop('eye'), bonnetEye=m.pop('bonnetEye'),
        license=m.pop('license'), notes=m.pop('notes', []),
        paintBBox=m.pop('paintBBox'),
    )
    out[cid] = m
json.dump(out, open(os.path.join(ROOT, 'public', 'models', 'cars.json'), 'w'), indent=1)
print('cars.json:', {k: (v['triangles'], v['fileMB']) for k, v in out.items()})
