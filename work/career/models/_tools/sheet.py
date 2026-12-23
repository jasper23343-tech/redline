import json,urllib.request,io,sys,re,os
from PIL import Image,ImageDraw
base='C:/Users/soups/Documents/redline/work/career/downloads/models/_index/'
out='C:/Users/soups/Documents/redline/work/career/out/models/'
r=json.load(open(base+'search.json',encoding='utf-8'))
mode=sys.argv[1]
good=lambda m:(m['faces'] or 0)>2500 and 'NonCommercial' not in (m['lic'] or '') and 'NoDeriv' not in (m['lic'] or '')
bad=re.compile(r'tyre|tire|wheel|mario|banana|mineral|apatite|porsche|ambulance|voxel|lego|reddit|circuit|roblox|helmet|crash team|tux|steering',re.I)
items=[(u,m) for u,m in r.items() if good(m) and not bad.search(m['name']) and bool(m['obj'])==(mode=='obj')]
if mode!='obj':
    w=re.compile(r'kart|f1|f2|f3|f4|formula|dallara|tatuus|sf23|racer',re.I)
    items=[x for x in items if w.search(x[1]['name'])]
    items.sort(key=lambda x:(x[1]['q'],x[1]['date']),reverse=False)
else: items.sort(key=lambda x:x[1]['q'])
print(len(items))
for p in range(0,min(len(items),120),30):
    im=Image.new('RGB',(6*320,5*214),(20,20,20));d=ImageDraw.Draw(im)
    for n,(u,m) in enumerate(items[p:p+30]):
        try:
            t=Image.open(io.BytesIO(urllib.request.urlopen(urllib.request.Request(m['thumb'],headers={'User-Agent':'model-search/1.0'}),timeout=30).read())).convert('RGB')
        except Exception as e: continue
        t.thumbnail((320,180));x,y=(n%6)*320,(n//6)*214;im.paste(t,(x,y))
        d.text((x+4,y+182),f"{p+n} {m['name'][:44]}".encode('ascii','replace').decode(),fill=(255,255,255))
        d.text((x+4,y+196),f"{m['user'][:22]} {u[:8]} {m['faces']} {m['date'][:4]}",fill=(170,200,255))
    im.save(out+f'sheet-{mode}-{p//30}.jpg',quality=85)
json.dump([u for u,_ in items],open(base+f'items-{mode}.json','w'))
