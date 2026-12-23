# Lettering as outlines, from the project's own open fonts. stdin: {id: [line, ...]}, line = {y, x, runs: [{t, f, w, wd, i, size, track, skew, fill, dy}]}
import sys, json, os
sys.stdin.reconfigure(encoding='utf-8')
here = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, here + '/shim')
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
mods = here + '/../../../node_modules/'
cache = {}
def font(f, w, wd, i):
    k = (f, w, wd, i)
    if k in cache: return cache[k]
    s = 'italic' if i else 'normal'
    if f == 'barlow': t = TTFont(f'{mods}@fontsource/barlow-semi-condensed/files/barlow-semi-condensed-latin-{w}-{s}.woff2')
    elif f == 'saira': t = instancer.instantiateVariableFont(TTFont(f'{mods}@fontsource-variable/saira/files/saira-latin-standard-{s}.woff2'), {'wght': w, 'wdth': wd})
    elif f == 'stix': import matplotlib; t = TTFont(os.path.dirname(matplotlib.__file__) + '/mpl-data/fonts/ttf/STIXGeneral' + ('BolIta' if i else 'Bol' if w > 500 else '') + '.ttf')
    else: t = instancer.instantiateVariableFont(TTFont(f'{mods}@fontsource-variable/inter/files/inter-latin-opsz-{s}.woff2'), {'wght': w, 'opsz': 32})
    kern = {}
    for lk in (t['GPOS'].table.LookupList.Lookup if 'GPOS' in t else []):
        for st in lk.SubTable:
            if st.LookupType == 9: st = st.ExtSubTable
            if st.LookupType == 2: kern.setdefault('t', []).append(st)
    cache[k] = (t, t.getGlyphSet(), t.getBestCmap(), kern.get('t', []))
    return cache[k]
def pair(subs, a, b):
    for st in subs:
        if a not in st.Coverage.glyphs: continue
        if st.Format == 1:
            for r in st.PairSet[st.Coverage.glyphs.index(a)].PairValueRecord:
                if r.SecondGlyph == b: return (r.Value1.XAdvance if r.Value1 and hasattr(r.Value1, 'XAdvance') else 0)
        else:
            v = st.Class1Record[st.ClassDef1.classDefs.get(a, 0)].Class2Record[st.ClassDef2.classDefs.get(b, 0)].Value1
            return v.XAdvance if v and hasattr(v, 'XAdvance') else 0
    return 0
out = {}
for name, lines in json.load(sys.stdin).items():
    shapes = []; widths = []
    for l in lines:
        x = 0; got = []
        for r in l['runs']:
            t, gs, cmap, subs = font(r.get('f', 'inter'), r.get('w', 800), r.get('wd', 100), r.get('i', False))
            s = r.get('size', 1000) / t['head'].unitsPerEm; prev = None; pen = SVGPathPen(gs, lambda v: f'{v:.1f}')
            for ch in r['t']:
                g = cmap.get(ord(ch))
                if g is None: raise SystemExit(f'{name}: no glyph for {ch}')
                if prev: x += pair(subs, prev, g) * s
                k = r.get('stretch', 1); gs[g].draw(TransformPen(pen, (s * k, 0, s * r.get('skew', 0), -s, x + r.get('dx', 0), r.get('dy', 0))))
                x += gs[g].width * s * k + r.get('track', 0); prev = g
            x -= r.get('track', 0) - r.get('gap', 0)
            if r.get('ol'): got.append({'skip': 1, 'st': r['ol'][1], 'fill': r['ol'][0], 'd': pen.getCommands()})
            got.append({'fill': r.get('fill'), 'd': pen.getCommands()})
        widths.append(x); shapes.append((l, got))
    W = max(widths)
    out[name] = [dict(g, dx=l.get('x', 0) + (0 if l.get('left') else (W - w) / 2), dy=l.get('y', 0)) for (l, gg), w in zip(shapes, widths) for g in gg]
json.dump(out, sys.stdout)
