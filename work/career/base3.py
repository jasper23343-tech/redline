exec(open('work/career/base.py',encoding='utf8').read().split("kt=open(")[0])
G='src/career/hub/stage.ts'
sub(G,[
("import { colors } from '../state';\nimport { dressKart, shells } from '../kartKit';\nimport { teamPaint } from '../state';","import { lookOf, nameOf, numberOf, teamPaint, type Career, type Look } from '../state';\nimport { dressKart, shells } from '../kartKit';"),
("""/** What stands behind the menus. `shift` moves it sideways, as a share of the width. */
""","""/** Somebody standing in the menus. */
export type Person = { look: Look; tier: number; team: number; name: string; number: number; pose?: Pose };
export const personOf = (c: Career, id: number, pose?: Pose): Person => ({ look: lookOf(c, id), tier: c.tier, team: id >> 1, name: nameOf(c, id), number: numberOf(c, id), pose });
/**
 * What stands behind the menus. `shift` moves it sideways, as a share of the width.
 * `frame` is how close the camera is: head to toe, waist up, or the face for the editor.
 */
"""),
("shift?: number; driver?: boolean }","shift?: number; driver?: Person }"),
("{ kind: 'driver'; team: number; shift?: number; other?: number; pose?: Pose }","{ kind: 'driver'; people: Person[]; shift?: number; frame?: 'full' | 'waist' | 'face' }"),
("{ kind: 'podium'; order: number[]; shift?: number }","{ kind: 'podium'; people: Person[]; shift?: number }"),
("async function person(team: number, pose: Pose) {\n  const f = await figure(team, pose);","async function person(who: Person, pose = who.pose ?? 'Stand') {\n  const f = await figure(who, pose);"),
("async function podium(order: number[])","async function podium(order: Person[])"),
("order.slice(0, 3).map((team, i) => person(team, ","order.slice(0, 3).map((who, i) => person(who, "),
("if (next.driver && next.tier) {","if (next.driver) {"),
("person(next.team, 'Stand')","person(next.driver, 'Stand')"),
("person(next.team, next.pose ?? 'Stand')","person(next.people[0])"),
("next.other === undefined ?","next.people.length < 2 ?"),
("if (next.other !== undefined) {","if (next.people[1]) {"),
("person(next.other, 'Stand')","person(next.people[1])"),
("podium(next.order)","podium(next.people)"),
("colors[next.team]","next.kind === 'car' ? teamPaint(next.tier, next.team) : teamPaint(next.people[0].tier, next.people[0].team)"),
])
F='src/career/hub/figure.ts'
sub(F,[
("export type Pose = 'Stand' | 'Fist' | 'Trophy';","/** Arms: folded. Hips: hands on hips. Chin: hand to the chin. A pose missing from the file falls back to Stand. */\nexport type Pose = 'Stand' | 'Arms' | 'Hips' | 'Chin' | 'Fist' | 'Trophy';"),
("import { colors, teams } from '../state';","import { teamName, teamPaint } from '../state';\nimport type { Person } from './stage';"),
("function print(team: number)","function print(tier: number, team: number)"),
("teams[team].toUpperCase()","teamName(tier, team).toUpperCase()"),
("function suit(team: number) {","function suit(tier: number, team: number) {\n  const paint = teamPaint(tier, team);"),
("color: colors[team]","color: paint"),("new T.Color(colors[team])","new T.Color(paint)"),("print(team)","print(tier, team)"),
("export async function figure(team: number, pose: Pose = 'Stand'): Promise<T.Group> {\n  const src = await load(), out = new T.Group();\n  const body = src.getObjectByName('Pose' + pose)!.clone()","export async function figure({ tier, team }: Person, pose: Pose = 'Stand'): Promise<T.Group> {\n  const src = await load(), out = new T.Group();\n  const body = (src.getObjectByName('Pose' + pose) ?? src.getObjectByName('PoseStand')!).clone()"),
("suit(team)","suit(tier, team)"),
])
sub('src/career/index.ts',[
("import { stage, type Spec } from './hub/stage';","import { personOf, stage, type Spec } from './hub/stage';"),
("import { create, identity } from './hub/create';","import { create, identity } from './hub/create';\nimport { changeLook } from './hub/look';"),
("({ kind: 'car', tier: c.tier, team, shift, driver })","({ kind: 'car', tier: c.tier, team, shift, driver: driver ? you() : undefined })"),
("  function backdrop(view: string): Spec {\n","  function backdrop(view: string): Spec {\n    const you = (pose?: Pose) => personOf(c, S.me(c), pose);\n"),
("{ kind: 'driver', team: c.team, shift: 0.16 }","{ kind: 'driver', people: [you('Arms')], shift: 0.16 }"),
("order: c.history[report].results.slice(0, 3).map((a) => a.id >> 1)","people: c.history[report].results.slice(0, 3).map((a) => personOf(c, a.id))"),
("{ kind: 'driver', team: c.team, shift: -0.27, pose: c.inbox[0].bad ? 'Stand' : 'Fist' }","{ kind: 'driver', people: [you(c.inbox[0].bad ? 'Stand' : 'Fist')], shift: -0.27 }"),
("{ kind: 'driver', team: at, shift: -0.14 }","{ kind: 'driver', people: [{ ...you('Arms'), tier: S.nextTier(c), team: at }], shift: -0.14 }"),
("{ kind: 'driver', team: c.team, other: c.rival.id >> 1, shift: 0 }","{ kind: 'driver', people: [you(), personOf(c, c.rival.id)], shift: 0 }"),
("S.colors[c.team]","S.teamPaint(c.tier, c.team)"),
("  async function launch(","""  /** Leave the menus for a full-screen part of the game, then come back. */
  async function away(run: () => Promise<void>) {
    listener.abort();
    studio.dispose();
    root.replaceChildren();
    panel = '';
    try { await run(); } catch (error) { console.error(error); message = 'Online racing stopped unexpectedly. Your career is safe.'; } finally { mount(); }
  }
  async function launch("""),
("      case 'erase':","""      case 'online':
        save();
        void away(async () => (await import('./net')).online(root, c, routes));
        return;
      case 'look':
        if (!changeLook(c, code.slice(5))) return;
        break;
      case 'erase':"""),
])
s=open('src/career/index.ts').read()
sub('src/career/index.ts',[("import { personOf, stage, type Spec } from './hub/stage';","import { personOf, stage, type Spec } from './hub/stage';\nimport type { Pose } from './hub/figure';")])
