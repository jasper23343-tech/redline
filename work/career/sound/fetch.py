"""Downloads the chosen recordings, each into its own folder, and writes manifest.json."""
import sys,json,subprocess,urllib.parse,pathlib,re,time
UA='audio-asset-search/1.0'
root=pathlib.Path(__file__).resolve().parents[1]/'downloads'/'sound'
def curl(u,o=None,extra=()): 
    return subprocess.run(['curl','-sL','--fail','--max-time','300','-A',UA,*extra,u]+(['-o',str(o)] if o else []),capture_output=True)
S='SSE_Library_';D='Designers-Choice-Collection-'
arch=[('twostroke',S+'VEHICLES','2 Stroke dirt bike'),('kartidle',S+'VEHICLES','go cart or lawn'),('yamaha',S+'VEHICLES','Yamaha motorcycle roaring'),('porsche',S+'VEHICLES','1972 Porsche drive by'),
('skidcorner',S+'VEHICLES','Cars skidding around corners'),('skidtakes',S+'VEHICLES','Car skids around corner; multiple'),('skidchoice',S+'VEHICLES','Choice heavy car skids'),('skiddull',S+'VEHICLES','Dull car skids'),('skiddirt',S+'VEHICLES','Car skid on dirt; no engine'),
('backfire',S+'MOTORS','BACKFIRE'),('turbine',S+'MOTORS','TURBINE'),('crowdout',S+'CROWDS','Outdoor crowd reactions'),('crowdhuge',S+'CROWDS','Football cheers; huge'),('crowdclap',D+'Crowds','Crowd Applause, Cheering'),
('helihover',S+'AIRCRAFT','Helicopter in; hover'),('heliby',S+'AIRCRAFT','Helicopter fly by'),('wrench',D+'Tools','Impact Wrench'),('nailgun',D+'Tools','Nail Gun, Burst 01'),('nozzle',S+'AIR','Air nozzle'),('airburst',S+'AIR','Steam or fire ext'),
('rainheavy',D+'Rain','Smartphone, CU_Heavy_'),('rainroof',D+'Rain','On Car Roof'),('windsteady',S+'WIND','Steady wind'),('windrumble',S+'WIND','Jim Cook'),('hose',S+'WATER','Fire Hose'),('debris',S+'DIRT_SAND','Falling rock'),('stones',D+'Rocks','Small Stones'),
('swipes',S+'DESTRUCTION','Various side swipes'),('crashtires',S+'DESTRUCTION','pile of tires'),('crashheavy',S+'DESTRUCTION','Big heavy car'),('static',S+'COMMUNICATIONS','Shortwave'),('button',D+'Communications','Exposure, Release, Trigger'),('slide',D+'Communications','T Mobile Wing')]
com=[('gtr','Nissan GT-R with Fi Exhaust - engine and exhaust sound (YouTube FC-YlgfD7sc).opus'),('m5v10','BMW M5 E60 - engine and exhaust sound (YouTube lFomO9-3vdM).opus'),('r34','Nissan Skyline GT-R with HKS exhaust - engine and exhaust sound (YouTube 3mz7fase9pk).opus'),
('ref-str1','Red-Bull-Cosworth-STR1-2006-David-Coulthard.ogg'),('ref-fw32','Williams-Cosworth FW32 (2010).ogg'),('ref-rb1','Red Bull-Cosworth RB1 (2005).ogg'),('ref-fw18','Williams-Renault FW18 (1996).ogg'),('kart-honda','Wurstelprater Wien 2024 GoKart Honda.ogg')]
mf=root/'manifest.json'; man=json.loads(mf.read_text('utf8')) if mf.exists() else {}
meta={}
for n,i,p in arch:
    if n in man: continue
    if i not in meta: meta[i]=json.loads(curl('https://archive.org/metadata/'+i).stdout)
    f=[x for x in meta[i]['files'] if x['name'].endswith('.flac') and p.lower() in x['name'].lower()]
    if not f: print('MISSING',n); continue
    f=f[0]; d=root/n; d.mkdir(parents=True,exist_ok=True); o=d/'src.flac'
    r=curl('https://archive.org/download/%s/%s'%(i,urllib.parse.quote(f['name'])),o)
    if r.returncode: print('FAIL',n,r.stderr); continue
    m=meta[i]['metadata']; man[n]=dict(file=str(o.relative_to(root)),name=f['name'],source='https://archive.org/details/'+i,author=m.get('creator') or 'USC / Sunset Editorial (SSE Library), via '+str(m.get('uploader','archive.org')).split('@')[0],licence=m['licenseurl'],bytes=o.stat().st_size)
    print(n,o.stat().st_size//1024); mf.write_text(json.dumps(man,indent=1),'utf8')
left=[(n,t) for n,t in com if n not in man]
if left:
    # one request for all of them, after the pause the server asks for
    time.sleep(60)
    q=json.loads(curl('https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode(dict(action='query',format='json',titles='|'.join('File:'+t for _,t in left),prop='imageinfo',iiprop='url|extmetadata'))).stdout)
    info={p['title'][5:]:p['imageinfo'][0] for p in q['query']['pages'].values() if 'imageinfo' in p}
    for n,t in left:
        i=info.get(t.replace('_',' '))
        if not i: print('MISSING',n,t); continue
        e=i['extmetadata']; d=root/n; d.mkdir(parents=True,exist_ok=True); o=d/('src'+pathlib.Path(t).suffix); time.sleep(15)
        r=curl(i['url'],o)
        if r.returncode: print('FAIL',n,r.returncode); continue
        man[n]=dict(file=str(o.relative_to(root)),name=t,source=i['descriptionurl'],author=re.sub('<[^>]+>','',e.get('Artist',{}).get('value','?')).strip(),licence=e['LicenseShortName']['value'],bytes=o.stat().st_size)
        print(n,o.stat().st_size//1024,man[n]['author'],man[n]['licence']); mf.write_text(json.dumps(man,indent=1),'utf8')
