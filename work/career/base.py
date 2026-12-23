import re, builtins
_o=builtins.open
class W:
    def __init__(s,p): s.p=p
    def write(s,t): _o(s.p,'wb').write(t.replace('\r\n','\n').replace('\n','\r\n' if CR.get(s.p) else '\n').encode('utf8'))
CR={}
def open(p,mode='r',**k):
    if mode=='w': return W(p)
    b=_o(p,'rb').read(); CR[p]=b'\r\n' in b
    import io
    return io.StringIO(b.decode('utf8').replace('\r\n','\n'))
def sub(path, pairs):
    s=open(path,encoding='utf8',newline='').read()
    for a,b in pairs:
        assert a in s,(path,a[:80]); s=s.replace(a,b)
    open(path,'w',encoding='utf8',newline='').write(s)
kt=open('C:/Users/soups/AppData/Local/Temp/claude/s/357903777985/scratchpad/kv4/update/src/career/state.ts',encoding='utf8').read().replace('\r','')
kt=kt[kt.index('export const kartTeams'):kt.index('export const teamName')]
S='src/career/state.ts'
s=open(S,encoding='utf8',newline='').read()
i=s.index('export const drivers = [')
s=s[:i]+"/** Unofficial kart entries (fan liveries). The index matches the contract team. */\n"+kt+"""export const teamName = (tier: number, i: number) => (tier === 0 ? kartTeams[i]?.name : undefined) ?? teams[i];
export const teamPaint = (tier: number, i: number) => (tier === 0 ? kartTeams[i]?.paint : undefined) ?? colors[i];

/** How a driver looks. Every number is an index into the lists in look.ts. */
export type Look = {
  face: number; skin: number; eyes: number; hair: number; hairColour: number; brows: number; beard: number;
  /** 0 bare head, 1 team cap, 2 helmet on */
  headwear: number;
  /** helmet design and its three colours; empty colours follow the team */
  helmet: number; paint: [string, string, string];
  visor: number; gloves: number;
  /** racing number, 2 to 99 */
  number: number;
};
export const defaultLook = (): Look => ({
  face: 0, skin: 2, eyes: 0, hair: 1, hairColour: 1, brows: 1, beard: 0, headwear: 0, helmet: 0, paint: ['', '', ''], visor: 0, gloves: 0, number: 27,
});
/** Another person in a seat: online races put real players in the field. Never saved. */
export type Guest = { name: string; nation: string; look: Look };

"""+s[i:]
s=s.replace("  rules: number; // upgrades lost to this season's regulations\n};","  rules: number; // upgrades lost to this season's regulations\n  // Added with driver customisation and online racing (v4).\n  look: Look;\n  guests?: Record<number, Guest>;\n};")
s=s.replace("""  if (c.v === 3) return false;
""","""  if (c.v === 4) return false;
  if (c.v === 3) { c.v = 4; c.look = defaultLook(); return false; }
""")
s=s.replace("  v: 3, seats: seated(tier)","  v: 4, look: defaultLook(), seats: seated(tier)")
s=s.replace("export const nameOf = (c: Career, i: number) => (i === me(c) ? c.name : drivers[c.seats[i]]);","""export const nameOf = (c: Career, i: number) => (i === me(c) ? c.name : c.guests?.[i]?.name ?? drivers[c.seats[i]]);
/** The look of whoever sits in car i. AI drivers get a fixed one from their driver index. */
export function lookOf(c: Career, i: number): Look {
  if (i === me(c)) return c.look;
  if (c.guests?.[i]) return c.guests[i].look;
  return driverLook(c.seats[i]);
}
export function driverLook(k: number): Look {
  const pick = (salt: number, n: number) => Math.floor(fixedNoise(k * 3.31 + salt) * n) % n;
  return { face: pick(1, 6), skin: pick(2, 8), eyes: pick(3, 5), hair: pick(4, 8), hairColour: pick(5, 7), brows: pick(6, 3), beard: pick(7, 9) < 5 ? 0 : pick(8, 5), headwear: pick(9, 3) === 0 ? 1 : 0, helmet: pick(10, 8), paint: ['', '', ''], visor: pick(11, 5), gloves: 0, number: 11 + k };
}
/** Racing number on car i. The player and guests choose theirs; nobody else may share it. */
export function numberOf(c: Career, i: number): number {
  if (i === me(c) || c.guests?.[i]) return lookOf(c, i).number;
  const own = driverLook(c.seats[i]).number, taken = [c.look.number, ...Object.values(c.guests ?? {}).map((g) => g.look.number)];
  return taken.includes(own) ? own + 40 : own;
}""")
open(S,'w',encoding='utf8',newline='').write(s)

# places that name or colour a team
for p in ['src/career/season.ts']:
    s=open(p,encoding='utf8',newline='').read()
    lines=s.split('\n')
    for n,l in enumerate(lines):
        if n<8: continue
        t='tier' if 'moves up to' in l else 'c.tier'
        lines[n]=re.sub(r'\bteams\[([^\]]+)\]',lambda m:f'teamName({t}, {m[1]})',l)
    s='\n'.join(lines); s=s.replace('order, pay, power,','order, pay, power, teamName,')
    open(p,'w',encoding='utf8',newline='').write(s)
sub(S,[("' joins ' : ' stays with ') + teams[team]","' joins ' : ' stays with ') + teamName(c.tier, team)")])
sub('src/career/hub/util.ts',[("export const team = (i: number) => `<span class=\"h-team\" style=\"--paint:${S.colors[i]}\">${S.teams[i]}</span>`;","export const team = (i: number, tier: number) => `<span class=\"h-team\" style=\"--paint:${S.teamPaint(tier, i)}\">${S.teamName(tier, i)}</span>`;"),
 ('flag(id === S.me(c) ? codeOf(c.nation) : S.nations[c.seats[id]])','flag(id === S.me(c) ? codeOf(c.nation) : c.guests?.[id] ? codeOf(c.guests[id].nation) : S.nations[c.seats[id]])')])
sub('src/career/hub/create.ts',[('${team(i)}','${team(i, c.tier)}'),('S.teams[c.team]','S.teamName(c.tier, c.team)')])
sub('src/career/hub/driver.ts',[('team(a.team)','team(a.team, a.tier)'),('S.teams[c.team]','S.teamName(c.tier, c.team)')])
sub('src/career/hub/paddock.ts',[('team(i)','team(i, c.tier)'),('team(i >> 1)','team(i >> 1, c.tier)')])
sub('src/career/hub/results.ts',[('team(a.id >> 1)','team(a.id >> 1, r.tier)'),('${team(i)}','${team(i, tier)}'),('S.teams[at]','S.teamName(tier, at)')])
sub('src/career/hub/rnd.ts',[('team(i)','team(i, c.tier)'),('S.teams[c.team]','S.teamName(c.tier, c.team)')])
sub('src/career/hub/weekend.ts',[('team(id === 8 ? S.suitor(c) : c.team)','team(id === 8 ? S.suitor(c) : c.team, c.tier)')])
sub('src/career/hub/standings.ts',[('team(group ? i : i >> 1)','team(group ? i : i >> 1, c.tier)')])
sub('src/career/race/hud.ts',[('colors[r.id >> 1]','teamPaint(c.tier, r.id >> 1)'),('teams[c.team]','teamName(c.tier, c.team)'),(' teams, tracks',' teamName, teamPaint, tracks')])
P='src/career/paddock.ts'
sub(P,[("import { colors } from './state';","import { colors } from './state';\nimport { wheelAxis, wheelPivot } from './kartDash';"),
("      ? '1.'\n      : '(1.-smoothstep(.048,.31,point.z))*smoothstep(.37,.455,point.y)';","      ? 'smoothstep(.35,.416,point.y)*(1.-smoothstep(.085,.14,point.z))'\n      : '(1.-smoothstep(.065,.28,point.z))*smoothstep(.37,.455,point.y)';"),
("""    shader.vertexShader =
      'uniform float wheelAngle;\\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
""","""    shader.uniforms.wheelHub = { value: wheelPivot };
    shader.uniforms.wheelAxis = { value: wheelAxis };
    shader.vertexShader =
      'uniform float wheelAngle; uniform vec3 wheelHub, wheelAxis;\\n' +
      shader.vertexShader.replace(
        '#include <beginnormal_vertex>',
        `#include <beginnormal_vertex>
"""),
("""   vec3 axis=normalize(vec3(0.,.53,.85));
   vec3 v=point-vec3(0.,.492,-.06);
""","""   vec3 axis=wheelAxis;
   objectNormal=objectNormal*cos(rotation)+cross(axis,objectNormal)*sin(rotation)+axis*dot(axis,objectNormal)*(1.-cos(rotation));`,
      ).replace('#include <begin_vertex>', `#include <begin_vertex>
   vec3 v=point-wheelHub;
""")])
D='src/career/drive.ts'
sub(D,[("import { colors, venue, tracks } from './state';","import { teamPaint, venue, tracks } from './state';"),("colors[c.team]","teamPaint(c.tier, c.team)"),("view.draw(dt, camera, !!on('KeyV') || g.back);","view.draw(dt, camera, !!on('KeyV') || g.back, box.rpm, input.steer);")])
