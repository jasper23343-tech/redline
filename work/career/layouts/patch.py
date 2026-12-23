import json,math,re
D=json.load(open('work/career/layouts/climb.json')); from_map='jp-1962 bh-2002 es-1991 at-1969 gb-1948 be-1925 hu-1986 it-1922 es-2026 br-1940 us-2023 it-1914 it-1953 it-1972 it-1951 k1 k2 k3 k4'.split()
SC={'k1':.6,'k2':.6,'k3':.6,'it-1922':.78,'bh-2002':.85,'es-2026':.9,'at-1969':.94}
def knots(id):
    h=D[id]; n=len(h); L=json.load(open('public/career/routes.json'))[id]['length']; sig=(40 if id[0]=='k' else 90)/(L/n); m=int(4*sig)+1
    a=[sum(h[(i+j)%n]*math.exp(-(j/sig)**2/2) for j in range(-m,m+1))/sum(math.exp(-(j/sig)**2/2) for j in range(-m,m+1)) for i in range(n)]
    a=[(v-a[0])*SC.get(id,1) for v in a]+[0]; keep={0,n}
    tol=.5 if id[0]=='k' else 1.6
    def rec(i,j):
        if j-i<2: return
        d,k=max((abs(a[q]-(a[i]+(a[j]-a[i])*(q-i)/(j-i))),q) for q in range(i+1,j))
        if d>tol: keep.add(k); rec(i,k); rec(k,j)
    far=max(range(n),key=lambda i:abs(a[i])); keep.add(far); rec(0,far); rec(far,n)
    if id=='be-1925':
        a=dict((k/n,a[k]) for k in keep if k<n and k/n>.21); a.update({0:0,.04:4,.115:-22,.135:-25,.155:-16,.177:3,.205:19}); return '['+', '.join(f'[{round(k,3):g}, {round(a[k],1):g}]' for k in sorted(a))+']'
    return '['+', '.join(f'[{round(k/n,3):g}, {round(a[k],1):g}]' for k in sorted(keep) if k<n)+']'
p='src/career/layouts.ts'; s=open('work/career/layouts/layouts-before.ts',encoding='utf8',newline='').read(); nl='\r\n' if '\r\n' in s else '\n'; s=s.replace('\r\n','\n')
s=s.replace('''/*
 * Course data. Kart courses are drawn as rounded polygons, [x, z, corner radius] in metres, so straights are
 * straight and hairpins are real arcs. Grand Prix outlines come from public/career/routes.json.
 * Elevation is [fraction of the lap, metres above the start line], closed smoothly.
 */
export type Corner = [x: number, z: number, radius: number];
''','''/*
 * Course data. Outlines and lap lengths come from public/career/routes.json (tools/career_tracks.py).
 * Elevation is [fraction of the lap, metres above the start line], closed smoothly.
 */
''').replace('  corners?: Corner[];\n','')
a=s.index('  // --- karting'); b=s.index('  // --- circuits'); 
s=s[:a]+'''  // --- karting: Lonato, Genk, Kristianstad, Franciacorta
  k1: { width: 4.7, climb: K1 },
  k2: { width: 4.4, climb: K2 },
  k3: { width: 4.8, climb: K3 },
  k4: { width: 4.9, climb: K4 },

'''.replace('K1',knots('k1')).replace('K2',knots('k2')).replace('K3',knots('k3')).replace('K4',knots('k4'))+s[b:]
s=s.replace("  // --- circuits: elevation shaped after the real places, rounded\n","  // --- circuits: elevation from public height models where they are good enough, otherwise shaped after the real places\n")
for id in from_map:
    if id[0]=='k' or f"'{id}'" not in s: continue
    s=re.sub(rf"('{id}': \{{.*?climb: ).*( \}},)\n",lambda m:m[1]+knots(id)+m[2]+'\n',s,count=1)
s=s.replace("  'it-1953': {","  'it-1972': { width: 6.6, runoff: 17, trap: 1, climb: "+knots('it-1972')+" },\n  'it-1951': { width: 6, runoff: 14, trap: 1, climb: "+knots('it-1951')+" },\n  'it-1953': {",1)
a=s.index('/** Rounded polygon to points'); b=s.index('/** Smooth closed curve'); s=s[:a]+s[b:]
open(p,'w',encoding='utf8',newline='').write(s.replace('\n',nl))
p='src/career/road.ts'; s=open('work/career/layouts/road-before.ts',encoding='utf8',newline='').read(); nl='\r\n' if '\r\n' in s else '\n'; s=s.replace('\r\n','\n')
def sub(x,y):
    global s
    assert s.count(x)==1,(x,s.count(x)); s=s.replace(x,y)
sub("profile, streets, trace }","profile, streets }"); sub("!!course.corners","id.startsWith('k')")
sub('''    const drawn = course.corners ? trace(course.corners, 1) : routes[id].points;
    const pts = drawn
''','''    const pts = routes[id].points
''')
sub('''    const spline = this.kart ? null : new T.CatmullRomCurve3(pts, true, 'centripetal');
''','''    const spline = new T.CatmullRomCurve3(pts, true, 'centripetal');
''')
sub('''    if (spline) spline.arcLengthDivisions = 4000;
    const raw = spline ? spline.getLength() : lengths(pts);
    this.L = spline ? routes[id].length : raw;
''','''    spline.arcLengthDivisions = 4000;
    const raw = spline.getLength();
    this.L = routes[id].length;
''')
sub('''    if (spline) for (let i''','''    for (let i'''); sub('''    else path = resample(pts, this.n);
    // short transition curves into and out of each arc
    for (let k = 0; k < (this.kart ? 6 : 4); k++)
''','''    for (let k = 0; k < 2; k++)
''')
open(p,'w',encoding='utf8',newline='').write(s.replace('\n',nl))
