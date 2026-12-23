import requests, pathlib, concurrent.futures,hashlib
def get(n):
 d=pathlib.Path('public/assets/club',n)
 f=requests.get('https://api.polyhaven.com/files/'+n,headers={'User-Agent':'ApexCircuit/1.0 local project'}).json()['gltf']['1k']['gltf']
 for k,v in {n+'.gltf':f,**f['include']}.items():
  out=d/k
  assert '..' not in k and not pathlib.Path(k).is_absolute()
  out.parent.mkdir(exist_ok=True,parents=True)
  if out.exists() and out.stat().st_size==v['size']:continue
  data=requests.get(v['url'],timeout=45).content
  assert hashlib.md5(data).hexdigest()==v['md5'],(n,k,data[:40])
  out.write_bytes(data)
 print(n,sum(v['size'] for v in f['include'].values()))
with concurrent.futures.ThreadPoolExecutor(5) as pool:list(pool.map(get,['sofa_03','potted_plant_02','modern_coffee_table_01','mid_century_lounge_chair','modern_ceiling_lamp_01']))
