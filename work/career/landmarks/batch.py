"""python work/career/landmarks/batch.py [--flags] mc sg ...  shoots three circuits per browser and makes a sheet of each"""
import json,subprocess,sys
S=json.load(open('work/career/landmarks/specs.json')); a=[x for x in sys.argv[1:] if not x.startswith('--')]; F=[x for x in sys.argv[1:] if x.startswith('--')]
if a==['all']: a=list(S)
n=1 if '--time' in F else 3
for i in range(0,len(a),n):
    cmd=['node','work/career/turn.mjs','landmarks','node','work/career/landmarks/shoot.cjs']
    for k in a[i:i+n]: cmd+=[S[k][0],'work/career/out/landmarks/'+k,*([] if '--time' in F else S[k][1:]),'+']
    subprocess.run(cmd[:-1]+F)
    if '--time' in F: continue
    for k in a[i:i+n]:
        try: subprocess.run([sys.executable,'work/career/landmarks/sheet.py','work/career/out/landmarks/'+k,'work/career/out/landmarks/%s.jpg'%k,*[q.split('=')[0] for q in S[k][1:]]],check=True,capture_output=True)
        except Exception as e: print(k,'no sheet',flush=True)
