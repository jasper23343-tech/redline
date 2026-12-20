import json,re
a=json.load(open('work/fleet/catalog.json'))
for i,x in enumerate(a):
 d=x['description'] or ''
 if re.search(r'csr2|assetto|forza|ripped|racing 3|gran turismo|gamemodels|real racing|asphalt 9|sketchfab.com/3d-models|nfs|from.+game|gtsport|gta v|need for speed|rr3|racing rivals|acc |project cars|car parking|mobile legends|racing master|game model',d,re.I) or x['faceCount']>900000 or x['faceCount']<2500:continue
 if not re.search('gt3|lms|audi r8',x['name'],re.I):continue
 print(i,x['name'][:30],x['user']['username'],x['faceCount']//1000,d.replace('\n',' ')[:64])
