exec(open('work/career/base.py',encoding='utf8').read().split("kt=open(")[0])
S='src/career/state.ts'
sub(S,[
("  const near = [list[at - 1], list[at + 1], me(c) + 1].filter((id) => id !== undefined && id !== c.rival.id && id !== me(c));",
 "  const others = [...list].sort((a, b) => Math.abs(list.indexOf(a) - at) - Math.abs(list.indexOf(b) - at));\n  const near = [list[at - 1], list[at + 1], me(c) + 1, ...others].filter((id) => id !== undefined && id !== c.rival?.id && id !== me(c));"),
("c.trust >= 30 && c.licence < 10 && c.stats[me(c)] > 0;","c.trust >= 30 && c.licence < 10 && c.drop < count(c) - 1 && c.stats[me(c)] > 0;"),
("  const keen = list.filter((i) => (i === c.team ? c.trust >= 35 && c.deal.review !== 3 : interest(c, i) >= OFFER));",
 "  // a team you are talking to stays at the table; your own lets you go below the rating it asks for\n  const keen = list.filter((i) => !!c.talks[i] || (own(c, i) ? c.trust >= 35 && c.deal.review !== 3 && holdsSeat(c) : interest(c, i) >= OFFER));"),
("i < size && i !== c.team && !keen.includes(i)","i < size && !own(c, i) && !keen.includes(i)"),
("  const tier = nextTier(c), moved = team !== c.team || tier !== c.tier;","  const tier = nextTier(c), moved = !own(c, team), karting = !c.tier && tier > 0;\n  // unfinished upgrades are paid back\n  for (const j of c.jobs) c.rp += techCost(c, techById.get(j.id)!);"),
("    c.fame[c.team] = clamp(c.trust - 8);\n    c.trust = clamp(44 + c.rep * 0.22);","    if (!karting) c.fame[c.team] = clamp(c.trust - 8);\n    c.trust = Math.round(clamp(44 + c.rep * 0.22));"),
("  if (!t || c.grid || techState","  if (!t || c.grid || seasonEnd(c) || techState"),
("  if (!job || c.grid || c.cash < rushCost","  if (!job || c.grid || seasonEnd(c) || c.cash < rushCost"),
("    points: score,\n    hits,","    points: score,\n    sprint: c.sprintGot ?? 0,\n    hits,"),
("  c.sprintNote = '';\n  c.active = false;\n  c.grid = 0;","  c.sprintNote = '';\n  c.sprintGot = 0;\n  c.active = false;\n  c.grid = 0;"),
("  sprintNote: string;","  sprintNote: string;\n  /** points from this weekend's sprint, added to the race report */\n  sprintGot?: number;"),
("  c.rp += 20 + won * 6;","  c.sprintGot = won;\n  c.rp += 20 + won * 6;"),
("  archive: { year: number; tier: number; team: number; place: number; points: number }[];","  archive: { year: number; tier: number; team: number; place: number; points: number; teamTitle?: boolean }[];"),
("    c.archive.push({ year: c.season, tier: c.tier, team: c.team, place: place(c), points: c.stats[player] });",
 "    const sums = teams.map((_, i) => (c.stats[i * 2] ?? 0) + (c.stats[i * 2 + 1] ?? 0));\n    c.archive.push({ year: c.season, tier: c.tier, team: c.team, place: place(c), points: c.stats[player], teamTitle: sums[c.team] > 0 && sums[c.team] === Math.max(...sums) });"),
])
t=open(S,encoding='utf8',newline='').read()
import re
print(re.findall(r"import \{[^}]*\} from './season';",t)[:1]); print(re.findall(r".*points: number;.*",t))
sub('src/career/season.ts',[
("  pay, power, teamName,"," pay, power, teamName,") if False else ("export const interest = (c: Career, team: number) => Math.round(team === c.team ? c.trust : c.fame[team]);",
 "/** Whether this is the team you already drive for. Leaving karts, every formula team is a new one. */\nexport const own = (c: Career, team: number) => team === c.team && !(!c.tier && nextTier(c) > 0);\nexport const interest = (c: Career, team: number) => Math.round(own(c, team) ? c.trust : c.fame[team]);"),
("  programmesFor, rating,","  nextTier, programmesFor, rating,"),
("  const lift = clamp(0.8 + keen / 200 + (c.met.includes(team) ? 0.12 : 0) + (talk?.ok && talk.ask === 0 ? 0.25 : 0), 0.8, 1.8);",
 "  const lift = clamp((0.8 + keen / 200 + (c.met.includes(team) ? 0.12 : 0)) * (talk?.ok && talk.ask === 0 ? 1.25 : 1), 0.8, 1.8);"),
("  if (!ok && team !== c.team)","  if (!ok && !own(c, team))"),
("c.cash < facilityCost(c, dept) || c.active) return;","c.cash < facilityCost(c, dept) || c.active || seasonEnd(c)) return;"),
])
sub('src/career/record.ts',[
("  const teamTitles = c.archive.filter((a) => {","  const teamTitles = c.archive.filter((a) => {\n    if (a.teamTitle !== undefined) return a.teamTitle;"),
("h.reduce((a, r) => a + r.points, 0)","h.reduce((a, r) => a + scored(r), 0)"),
("r.tier + ':' + r.team)","(r.tier ? 'formula' : 'kart') + r.team)"),
("a.team === c.team && a.tier === c.tier).length;","a.team === c.team && !a.tier === !c.tier).length;"),
("export function statistics(","/** Everything a weekend added to the championship. */\nexport const scored = (r: Report) => r.points + (r.sprint ?? 0);\n\nexport function statistics("),
("export function market(","export const holdsSeat = (c: Career) => {\n  const p = performance(c);\n  return p.current >= p.retain;\n};\n\nexport function market("),
])
sub('src/career/hub/standings.ts',[
("import { flag, placeOf } from './flags';","import { scored } from '../record';\nimport { flag, placeOf } from './flags';"),
("<td>${r.points}</td></tr>`;","<td>${scored(r)}</td></tr>`;"),
("<b>${r.points} pts</b>","<b>${scored(r)} pts</b>"),
])
sub('src/career/hub/calendar.ts',[("import { flag,","import { scored } from '../record';\nimport { flag,"),("</b>${r.points} pts`","</b>${scored(r)} pts`")])
sub('src/career/hub/results.ts',[
("btn('sign:' + at, at === c.team && !up ?","btn('sign:' + at, S.own(c, at) ?"),
("    at === c.team ? '<b>Your team</b>' : '',","    S.own(c, at) ? '<b>Your team</b>' : '',"),
])
sub('src/career/hub/create.ts',[
("const t = S.terms(c, i, 0);","const t = S.terms({ ...c, team: i }, i, 0);"),
("""replace(/[^\\p{L}\\p{M}\\d ._’-]/gu, '').trim();
  if (name.length < 2)""","""replace(/[^\\p{L}\\p{M}\\d ._’-]/gu, '').replace(/\\s+/g, ' ').trim();
  if ((name.match(/[\\p{L}\\d]/gu) ?? []).length < 2)"""),
("value=\"${esc(c.name)}\"></label>","value=\"${esc(c.name)}\"></label>${btn('suggest', 'Suggest a name', 'h-item')}"),
])
sub('src/career/hub/paddock.ts',[("course(last?.track ?? S.venue(c), routes)","course(last && last.season === c.season && last.tier === c.tier ? last.track : S.venue(c), routes)")])
R='src/career/hub/rnd.ts'
sub(R,[
("const reason = c.grid ?","const over = S.seasonEnd(c);\n  const reason = over && state !== 'done' ? 'The season is over. Sign a contract to carry on developing.' : c.grid ?"),
("!!c.grid || state !== 'ready')","!!c.grid || over || state !== 'ready')"),
("!!c.grid || c.cash < S.rushCost(c, j))","!!c.grid || over || c.cash < S.rushCost(c, j))"),
("full || c.active || c.cash","full || c.active || S.seasonEnd(c) || c.cash"),
("Changing teams means starting again at your new one.</p>","Changing teams means starting again at your new one.${S.seasonEnd(c) ? ' Building opens again once you have signed for next season.' : ''}</p>"),
])
sub('src/career/hub/weekend.ts',[("(action === 'practice' && (grid || (!left && !!practice)))","(action === 'practice' && (grid || !left))")])
sub('src/career/hub/settings.ts',[('<a href="https://sketchfab.com/3d-models/f48f8e66bba6492eadc000d2585b6a32" target="_blank" rel="noopener">Kart by scailman (CC BY)</a> &nbsp; ','')])
I='src/career/index.ts'
sub(I,[
("      if (Array.isArray(d?.c?.history) && S.calendars[d.c.tier]) return d;",
 "      if (!Array.isArray(d?.c?.history) || !S.calendars[d.c.tier]) return null;\n      if (S.upgrade(d.c)) d.checkpoint = undefined;\n      // every list and record of a new career has to be there, or a page would fail later\n      const whole = Object.entries(draft()).every(([k, v]) => { const x = (d.c as unknown as Record<string, unknown>)[k]; return v === null || typeof v !== 'object' || (!!x && typeof x === 'object' && Array.isArray(x) === Array.isArray(v)); });\n      if (whole && (d.c.rival.id === undefined || d.c.rival.id >= S.count(d.c))) S.pickRival(d.c);\n      if (whole) return d;"),
("    localStorage.setItem(key + '.damaged', raw);","    try { localStorage.setItem(key + '.damaged', raw); } catch { /* storage is full */ }"),
("""  } else if (raw) {
    try { localStorage.setItem(key + '.backup', raw); } catch { /* storage is full: play on without a copy */ }
  }""","  }\n  const good = !notice && !!raw;"),
("""  function save() {
    if (step) return;
    try {
      localStorage.setItem(key, JSON.stringify({ c, checkpoint, seen }));
    } catch (error) {
      console.error(error);
      alert(""","""  let warned = false;
  function save() {
    if (step) return;
    try {
      localStorage.setItem(key, JSON.stringify({ c, checkpoint, seen }));
      warned = false;
    } catch (error) {
      console.error(error);
      if (!warned) alert("""),
("""before leaving.');
    }
  }
  if (data && S.upgrade(c)) {
    checkpoint = undefined;
    save();
  }""","""before leaving.');
      warned = true;
    }
  }"""),
("  // a reload during an online race","  // the page opened, so this save is worth keeping as the spare\n  if (good) try { localStorage.setItem(key + '.backup', raw!); } catch { /* storage is full: play on without a copy */ }\n  // a reload during an online race"),
("""        if (code) action(code);
""","""        // the second half of a double click lands on whatever took the button's place
        if (code && !(e.detail > 1 && once.has(code.split(':')[0]))) action(code);
"""),
("  function mount() {","  const once = new Set(['ask', 'sign', 'build', 'decide', 'next', 'next-post', 'page', 'rush', 'research', 'skip', 'run', 'open', 'online', 'meet', 'pick', 'erase']);\n  function mount() {"),
("      case 'team':\n        c.team = i;","      case 'suggest': {\n        const box = root.querySelector<HTMLInputElement>('[name=driver]')!, [first, last] = [0, 1].map(() => S.drivers[Math.floor(Math.random() * S.drivers.length)].split(' ').pop()!);\n        const names = ['Alex', 'Sam', 'Robin', 'Kai', 'Noa', 'Charlie', 'Jules', 'Nico', 'Remy', 'Sasha'];\n        box.value = names[Math.floor(Math.random() * names.length)] + ' ' + (first === c.name.split(' ').pop() ? last : first);\n        box.setCustomValidity('');\n        return;\n      }\n      case 'team':\n        c.team = i;"),
("""      area.querySelector<HTMLElement>('button:enabled,.h-body[tabindex],input:enabled');
    target?.focus""","""      area.querySelector<HTMLElement>('button:enabled,[tabindex="0"],input:enabled') ??
      view.querySelector<HTMLElement>('.h-subs .h-current,nav .h-current');
    target?.focus"""),
])
sub('src/career/hub/shell.ts',[
("    const a = active.getBoundingClientRect();\n","    // step from a scrolling list to what is in it\n    const inner = !horizontal && dir > 0 && choices.find((el) => el !== active && active.contains(el));\n    if (inner) {\n      inner.focus({ preventScroll: true });\n      inner.scrollIntoView({ block: 'nearest' });\n      return true;\n    }\n    const a = active.getBoundingClientRect(), box = active.closest('table,nav,.h-band');\n"),
("      if (forward < 2) continue;\n      const score = forward + side * 2;","      if (forward < 2) continue;\n      // what lies straight ahead comes first, then what is in the same table or bar\n      const level = horizontal ? b.top < a.bottom - 2 && b.bottom > a.top + 2 : b.left < a.right - 2 && b.right > a.left + 2;\n      const score = forward + side * (level ? 1 : 2) + (level ? 0 : 60) - (box?.contains(el) && level ? 400 : 0);"),
])
sub('src/career/career.css',[
(".h-duel .h-flag {","  .h-duel .h-name {\n  min-width: 0;\n  overflow: hidden;\n}\n.h-duel .h-name > span {\n  min-width: 0;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n.h-duel .h-flag {".lstrip()),
("  grid-template-columns: 1fr auto auto 1fr;","  grid-template-columns: minmax(0, 1fr) auto auto minmax(0, 1fr);"),
("@media (max-width: 1150px) {\n","@media (max-width: 1150px) {\n  .h-headline-big h1 {\n    font-size: 3.1em;\n  }\n  .h-results .h-table :is(th, td) {\n    padding-inline: 0.3em;\n  }\n  .h-results .h-table table {\n    font-size: 0.88em;\n  }\n"),
])
