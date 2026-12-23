"""Ground heights along each circuit from public height models (opentopodata.org). Saves work/career/layouts/climb.json"""
import sys; sys.path.insert(0,'tools')
import career_tracks as C,json,math,subprocess,time
from pathlib import Path
to=Path('work/career/layouts/climb.json'); D=json.loads(to.read_text()) if to.exists() else {}
sets=lambda i:'ned10m' if i[:2]=='us' else 'srtm30m' if i[:2] in('au','cn','jp','bh','sa','ca','mx','br','az','sg','qa','ae') else 'eudem25m'
for id in C.LENGTH:
    if id in D: continue
    _,o,line,q=C.build(id); a=[C.START[id][:2]] if id in C.START else [o]
    # q is fitted; add back the start in map metres
    s=C.project([a[0]],o)[0]; i=int(((line-s)**2).sum(1).argmin()); s=line[i]
    k=111320*math.cos(math.radians(o[1])); n=96
    pts=[q[int(len(q)*j/n)]-q[0]+s for j in range(n)]
    loc='|'.join(f'{o[1]-p[1]/111195:.6f},{o[0]+p[0]/k:.6f}' for p in pts)
    for t in range(4):
        r=subprocess.run(['curl','-sS','-m','40','-A','circuit-outline-script/1.0','-H','Content-Type: application/json','-d',json.dumps({'locations':loc,'interpolation':'cubic'}),'https://api.opentopodata.org/v1/'+sets(id)],capture_output=True).stdout
        try: h=[x['elevation'] for x in json.loads(r)['results']]; break
        except Exception: print(id,r[:200]); time.sleep(5)
    else: continue
    D[id]=h; to.write_text(json.dumps(D)); time.sleep(1.5)
