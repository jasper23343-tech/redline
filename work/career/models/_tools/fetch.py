import json,os,urllib.request
os.chdir('C:/Users/soups/Documents/redline/work/career/downloads/models')
r=json.load(open('_index/search.json',encoding='utf-8'))
want={'f5b9ca60':'f1-blender458','bcacdcc5':'f1-3ddude','65dcd974':'f1-luisadrian','5c9f6c97':'f1-speedie','8705fdd8':'f1-frr-fia','55c119e7':'f1-danifold-v3','a11b0003':'f3-tatuus-t318','f48f8e66':'kart-scailman','be75c2ff':'kart-b3s','ad3509b2':'kart-kc'}
for u,m in r.items():
    n=want.get(u[:8])
    if not n: continue
    os.makedirs(n,exist_ok=True)
    f=n+'/'+u+'.glb'
    if not os.path.exists(f):
        urllib.request.urlretrieve('https://huggingface.co/datasets/allenai/objaverse/resolve/main/'+m['obj'],f)
    json.dump(dict(uid=u,source=m['url'],mirror='https://huggingface.co/datasets/allenai/objaverse/resolve/main/'+m['obj'],author=m['user'],licence=m['lic'],name=m['name'],bytes=os.path.getsize(f)),open(n+'/source.json','w'),indent=1)
    print(n,os.path.getsize(f),m['user'],m['lic'])
