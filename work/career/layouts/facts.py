"""Course length and pole time from the infoboxes of the Wikipedia race pages (facts only)."""
import sys; sys.stdout.reconfigure(encoding="utf8")
import re,subprocess,json,time,sys
from urllib.parse import quote
gps='Australian Chinese Japanese Bahrain Saudi_Arabian Miami Canadian Monaco Barcelona-Catalunya Austrian British Belgian Hungarian Dutch Italian Spanish Azerbaijan Singapore United_States Mexico_City São_Paulo Las_Vegas Qatar Abu_Dhabi'.split()
def raw(titles):
    u='https://en.wikipedia.org/w/api.php?action=query&prop=revisions&rvprop=content&rvslots=main&redirects=1&format=json&formatversion=2&titles='+quote('|'.join(titles))
    for k in range(5):
        r=subprocess.run(['curl','-sS','-A','circuit-facts-script/1.0',u],capture_output=True).stdout
        try: d=json.loads(r); break
        except ValueError: print(r[:200]); time.sleep(10*2**k)
    return {p['title']:p['revisions'][0]['slots']['main']['content'] for p in d['query']['pages'] if 'revisions' in p}
out={}
for y in ((2025,2026) if len(sys.argv)<2 else ()):
    for k in range(0,24,12):
        out.update(raw([f'{y}_{g}_Grand_Prix' for g in gps[k:k+12]])); time.sleep(5)
for t,s in (out.items() if len(sys.argv)<2 else []):
    f=lambda k:(re.search(r'\|\s*'+k+r'\s*=\s*(.*)',s) or [0,''])[1].strip()[:60]
    print(t,'|',f('Course'),'|',f('Course_km'),'|pole',f('Pole_Time'),'|fast',f('Fast_Time'),'|',f('Weather')[:30])
rounds={}
for y in (2025,2026):
    for c in ('Formula_2','Formula_3'):
        places='Melbourne Sakhir Jeddah Imola Monte_Carlo Barcelona Spielberg Silverstone Spa-Francorchamps Budapest Monza Zandvoort Baku Lusail Yas_Island Madrid Miami Montreal Yas_Marina'.split()
        for k in range(0,19,7): rounds.update(raw([f'{y}_{p}_{c}_round' for p in places[k:k+7]])); time.sleep(5)
for t,s in rounds.items():
    q=re.search(r'qualif.*',s,re.I|re.S); m=re.findall(r"1:\d\d\.\d{3}|2:0\d\.\d{3}",q[0] if q else '')
    print(t,'|',m[:2])
