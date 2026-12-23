exec(open('work/career/base.py',encoding='utf8').read().split("kt=open(")[0])
p='src/career/record.ts'; s=open(p).read()
a=s.index("/** Country code of a round"); b=s.index("export function performance")
s=s[:a]+"""/** Countries with several circuits keep the national code for the main one. */
const local: Record<string, string> = { 'it-1914': 'MUG', 'it-1953': 'IMO', 'us-2022': 'MIA', 'us-2023': 'LVG', 'es-2026': 'MAD' };
export const roundCode = (track: string) => local[track] ?? three[placeOf(track)] ?? placeOf(track);

"""+s[b:]
s=s.replace("roundCode(c.tier, r.track)","roundCode(r.track)").replace("order, points, rating, tracks, type","order, points, rating, type")
open(p,'w').write(s)
