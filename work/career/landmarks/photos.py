"""Contact sheets of Wikimedia Commons photos, for looking only. python -I photos.py <dir>"""
import json,sys,urllib.request,urllib.parse,io,time
from pathlib import Path
from PIL import Image,ImageDraw
out=Path(sys.argv[1]); out.mkdir(parents=True,exist_ok=True)
Q={
'au':['Albert Park circuit aerial','Albert Park Lake Melbourne skyline','Australian Grand Prix start straight stands'],
'cn':['Shanghai International Circuit main grandstand','Shanghai International Circuit wing bridge','Shanghai International Circuit lotus grandstand','Shanghai International Circuit paddock'],
'jp':['Suzuka Circuit ferris wheel','Suzuka Circuit main stand','Suzuka Circuit crossover'],
'bh':['Bahrain International Circuit Sakhir tower','Bahrain International Circuit night','Bahrain International Circuit main grandstand'],
'sa':['Jeddah Corniche Circuit','Jeddah Corniche Circuit aerial','Jeddah corniche towers skyline'],
'us22':['Hard Rock Stadium canopy exterior','Miami International Autodrome','Miami Grand Prix marina'],
'ca':['Montreal Casino Notre Dame island','Montreal Biosphere','Circuit Gilles Villeneuve aerial','Circuit Gilles Villeneuve hairpin'],
'mc':['Monaco Grand Prix harbour','Monaco Grand Prix aerial Port Hercule','Fairmont hairpin Monaco','Rascasse Monaco Grand Prix','Monaco Grand Prix casino square'],
'es':['Circuit de Barcelona-Catalunya main straight','Circuit de Barcelona-Catalunya aerial'],
'at':['Red Bull Ring bull sculpture','Red Bull Ring aerial','Red Bull Ring main straight'],
'gb':['Silverstone Wing','Silverstone Circuit aerial'],
'be':['Eau Rouge Raidillon Spa','Spa-Francorchamps La Source pit building','Spa-Francorchamps aerial'],
'hu':['Hungaroring main straight','Hungaroring aerial'],
'nl':['Circuit Zandvoort aerial','Circuit Zandvoort grandstand dunes'],
'mz':['Monza old banking','Autodromo Monza main straight podium','Autodromo Monza aerial'],
'md':['Madring circuit IFEMA','IFEMA Madrid pavilions aerial'],
'az':['Baku City Circuit old city','Flame Towers Baku skyline','Baku Grand Prix Government House'],
'sg':['Singapore Grand Prix night','Marina Bay Street Circuit aerial','Singapore Flyer pit building'],
'cota':['Circuit of the Americas tower','Circuit of the Americas turn 1','Circuit of the Americas main grandstand'],
'mx':['Foro Sol Mexican Grand Prix','Autodromo Hermanos Rodriguez aerial','Palacio de los Deportes Mexico'],
'br':['Interlagos circuit aerial','Autodromo Jose Carlos Pace main straight'],
'lv':['Las Vegas Grand Prix Sphere','Las Vegas Strip Circuit night','Las Vegas Strip aerial night'],
'qa':['Losail International Circuit grandstand','Lusail International Circuit night'],
'ae':['Yas Marina Circuit hotel','Yas Marina Circuit aerial','Ferrari World Abu Dhabi roof'],
'mu':['Mugello Circuit aerial','Mugello Circuit main straight'],
'de':['Hockenheimring Motodrom','Hockenheimring aerial'],
'im':['Imola circuit aerial','Autodromo Enzo e Dino Ferrari main straight'],
}
import subprocess
def get(u):
    for _ in range(5):
        time.sleep(.9)
        r=subprocess.run(['curl','-s','-f','-m','40','-A','map-study/1.0','-w','%{stderr}%{http_code} %header{retry-after}',u],capture_output=True)
        if r.returncode==0: return r.stdout
        c=r.stderr.decode().split(); print(c,flush=True); time.sleep(min(60,int(c[1])+2) if len(c)>1 and c[1].isdigit() else 5)
    return b''
for k,qs in Q.items():
    if sys.argv[2:] and k not in sys.argv[2:]: continue
    if (out/f'{k}.jpg').exists(): continue
    seen=set(); ims=[]
    for q in qs:
        u='https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode(dict(action='query',format='json',generator='search',gsrsearch=q+' filetype:bitmap',gsrnamespace=6,gsrlimit=5,prop='imageinfo',iiprop='url',iiurlwidth=500))
        d=get(u)
        if not d: continue
        n=0
        for p in sorted(json.loads(d).get('query',{}).get('pages',{}).values(),key=lambda p:p['index']):
            if p['title'] in seen or n>=3 or 'thumburl' not in p['imageinfo'][0]: continue
            seen.add(p['title']); b=get(p['imageinfo'][0]['thumburl'])
            try: im=Image.open(io.BytesIO(b)).convert('RGB')
            except Exception: continue
            im.thumbnail((480,320)); ims.append((im,p['title'][5:60])); n+=1; time.sleep(.3)
    if not ims: continue
    c=4; rows=(len(ims)+c-1)//c; S=Image.new('RGB',(c*480,rows*336)); D=ImageDraw.Draw(S)
    for i,(im,t) in enumerate(ims): S.paste(im,((i%c)*480,(i//c)*336)); D.text(((i%c)*480+4,(i//c)*336+322),t.encode('ascii','ignore').decode(),fill='white')
    S.save(out/f'{k}.jpg',quality=80); print(k,len(ims),flush=True)
