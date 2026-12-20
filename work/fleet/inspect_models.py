import json,struct,pathlib,re,shutil
ids={'r8':(5,'2020_audi_r8_lms_evo'),'gtr':(62,'2018_nissan_gt-r_nismo_gt3'),'rcf':(126,'2018_lexus_rc_f_gt3'),'mustang':(106,'2024_ford_mustang_gt3'),'sls':(225,'mercedes_sls_gt3'),'mp650':(55,'2015_mclaren_650s_gt3'),'gr':(40,'toyota_gr_gt3'),'bentley':(89,'bentley_gt3')}
cat=json.load(open('work/fleet/catalog.json'))
out={}
for id,(i,f) in ids.items():
 p=pathlib.Path('data/raw/cars')/id/'scene.glb'
 p.parent.mkdir(exist_ok=True)
 shutil.copyfile('D:/Downloads/'+f+'.glb',p)
 with p.open('rb') as h:
  h.seek(12);sz=struct.unpack('<I',h.read(4))[0];h.read(4);j=json.loads(h.read(sz))
 names=[m.get('name','') for m in j['materials']]
 print(id,len(j['meshes']),len(names),' '.join([x for x in names if re.search('body|paint|rim|tire|tyre|glass|ext_window|wheel',x,re.I)])[:220],j.get('asset',{}).get('extras',{}).get('author'))
 pathlib.Path('work/fleet/'+id+'.txt').write_text('\n'.join(names)+'\n---\n'+'\n'.join([m.get('name','') for m in j['meshes']]),encoding='utf8')
 x=cat[i];out[id]=dict(title=x['name'],author=x['user']['displayName'],authorUrl=x['user']['profileUrl'],license=x['license']['label'],source='https://sketchfab.com/3d-models/'+x['uid'])
json.dump(out,open('work/fleet/credits.json','w'))
