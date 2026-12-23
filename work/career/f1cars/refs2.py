import json,subprocess,urllib.parse,time,sys,re
from pathlib import Path
def get(u):return subprocess.run(['curl','-sfL','--max-time','40','-A','livery-reference/1.0',u],capture_output=True,check=True).stdout
D=Path('work/career/downloads/f1cars');Q={'williams':'Williams FW48','alpine':'Alpine A526','mclaren':'McLaren MCL40','audi':'Audi R26 F1','rb':'VCARB 03','redbull':'Red Bull RB22','aston':'Aston Martin AMR26','haas':'Haas VF-26','ferrari':'Ferrari SF-26','mercedes':'Mercedes W17 F1 2026','cadillac':'Cadillac MAC-26'}
Q={'mercedes':'2026 Chinese GP Mercedes','cadillac':'2026 Chinese GP Cadillac'}
for k,q in Q.items():
    d=D/k
    if len(list(d.glob('*.jpg')))>=6:continue
    d.mkdir(parents=True,exist_ok=True)
    for t in range(4):
        try:
            u='https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode(dict(action='query',generator='search',gsrsearch=q,gsrnamespace=6,gsrlimit=14,prop='imageinfo',iiprop='url|size|extmetadata',iiurlwidth=1280,format='json'))
            j=json.loads(get(u));assert 'query' in j;break
        except Exception as e:print(k,str(e)[-40:],flush=True);time.sleep(20*(t+1))
    else:continue
    log=[]
    for n,p in enumerate(list(j.get('query',{}).get('pages',{}).values())):
        i=p['imageinfo'][0];m=i['extmetadata']
        if not p['title'].lower().endswith('.jpg'):continue
        try:
            b=get(i['thumburl']);(d/f'{n}.jpg').write_bytes(b)
            log.append(dict(file=f'{n}.jpg',title=p['title'],page=i['descriptionurl'],author=re.sub('<[^>]+>','',m.get('Artist',{}).get('value',''))[:80],licence=m.get('LicenseShortName',{}).get('value'),bytes=len(b)))
        except Exception as e:print(k,n,str(e)[-40:],flush=True)
        time.sleep(1.2)
    (d/'source.json').write_text(json.dumps(log,indent=1));print(k,len(log),[l['title'][5:60] for l in log],flush=True)
    time.sleep(2)
