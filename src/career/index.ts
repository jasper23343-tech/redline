import './drive.css';
import './career.css';
import * as S from './state';
import { ticket } from './net/client';
import type { Checkpoint } from './drive';
import { playSession, type SessionKind, type Routes } from './session';
import { personOf, stage, type Spec } from './hub/stage';
import type { Pose } from './hub/figure';
import { header, marks, navigation, prompts, subTabs, tabs } from './hub/shell';
import { btn, ink } from './hub/util';
import { chimes } from './hub/chime';
import { weekend, dialog, recommended } from './hub/weekend';
import { calendar } from './hub/calendar';
import { allRaces, constructors, drivers, seasonResults } from './hub/standings';
import { factory, upgrades } from './hub/rnd';
import { contract } from './hub/contract';
import { recognition } from './hub/recognition';
import { statistics } from './hub/statistics';
import { accolades, career as record, rivals } from './hub/driver';
import { firstSort, market, resort, shown, type Sort } from './hub/market';
import { interest, news } from './hub/paddock';
import { settings, configure, preset } from './hub/settings';
import { create, identity } from './hub/create';
import { changeLook, look, lookFrame, lookPerson } from './hub/look';
import { moment, podium, results, season } from './hub/results';

const key = 'apex.career.1';
function draft() {
  const c = S.start('', 'United States', 0, 1);
  preset(c, 1);
  return c;
}
export async function career() {
  document.title = 'Apex Circuit | Road to F1';
  const root = document.getElementById('app')!;
  root.className = 'career';
  root.textContent = 'Opening career…';
  const routes: Routes = await (await fetch('./career/routes.json')).json();
  type Save = { c: S.Career; checkpoint?: Checkpoint; seen?: Record<string, string> };
  const read = (name: string): Save | null => {
    const raw = localStorage.getItem(name);
    if (!raw) return null;
    try {
      const d = JSON.parse(raw) as Save;
      if (!Array.isArray(d?.c?.history) || !S.calendars[d.c.tier]) return null;
      if (S.upgrade(d.c)) d.checkpoint = undefined;
      // every list and record of a new career has to be there, or a page would fail later
      const whole = Object.entries(draft()).every(([k, v]) => { const x = (d.c as unknown as Record<string, unknown>)[k]; return v === null || typeof v !== 'object' || (!!x && typeof x === 'object' && Array.isArray(x) === Array.isArray(v)); });
      if (whole && (d.c.rival.id === undefined || d.c.rival.id >= S.count(d.c))) S.pickRival(d.c);
      if (whole) return d;
    } catch (error) {
      console.error(error);
    }
    return null;
  };
  // the last save that opened is kept; a damaged one is set aside instead of locking the player out
  let data = read(key), notice = '';
  const raw = localStorage.getItem(key);
  if (!data && raw) {
    try { localStorage.setItem(key + '.damaged', raw); } catch { /* storage is full */ }
    data = read(key + '.backup');
    notice = data ? 'Your save was damaged, so an earlier copy was opened.' : 'Your save was damaged and could not be opened. A copy was kept.';
  }
  const good = !notice && !!raw;
  let c = data?.c ?? draft(),
    checkpoint = data?.checkpoint,
    seen = data?.seen ?? {};
  let step = data ? 0 : 1,
    tab = 0,
    report = -1,
    onPodium = false,
    sub = 0,
    part = 0,
    picked = -1,
    sort = firstSort(),
    chosen = -1,
    panel = '',
    selected = 'a1',
    message = notice,
    complete = '';
  let listener: AbortController, studio: ReturnType<typeof stage>, watch: ResizeObserver;
  let warned = false;
  function save() {
    if (step) return;
    try {
      localStorage.setItem(key, JSON.stringify({ c, checkpoint, seen }));
      warned = false;
    } catch (error) {
      console.error(error);
      if (!warned) alert('Save failed. Free up browser storage before leaving.');
      warned = true;
    }
  }

  /** What the 3D scene behind the current page shows. */
  function backdrop(view: string): Spec {
    const you = (pose?: Pose) => personOf(c, S.me(c), pose);
    const car = (shift: number, driver = true, team = c.team): Spec => ({ kind: 'car', tier: c.tier, team, shift, driver: driver ? you() : undefined });
    if (view === 'create') return step === 1 ? { kind: 'driver', people: [you('Arms')], shift: 0.16 } : car(0.17);
    if (view === 'podium') return { kind: 'podium', shift: 0.12, people: c.history[report].results.slice(0, 3).map((a) => personOf(c, a.id)) };
    if (view === 'moment') return { kind: 'driver', people: [you(c.inbox[0].bad ? 'Stand' : 'Fist')], shift: -0.2 };
    if (view === 'season') {
      const list = S.offers(c), at = list.includes(chosen) ? chosen : list[0];
      return { kind: 'driver', people: [{ ...you('Arms'), tier: S.nextTier(c), team: at }], shift: -0.14 };
    }
    const beside = (id: number, pose: Pose): Spec => ({ kind: 'driver', people: [personOf(c, id, pose)], frame: 'full' });
    switch (view) {
      case 'home': return car(0);
      case 'contract': return beside(S.me(c), 'Arms');
      case 'recognition': return { kind: 'driver', people: [you('Arms'), personOf(c, S.me(c) + 1, 'Arms')], frame: 'waist' };
      case 'statistics': return { kind: 'driver', people: [you('Chin')], frame: 'waist' };
      case 'rivals': return beside(part ? S.me(c) + 1 : c.rival.id, 'Arms');
      case 'look': return { kind: 'driver', people: [lookPerson(you())], frame: lookFrame() };
      case 'market': return beside(shown(c, picked, sort), 'Hips');
      case 'drivers': return beside(S.order(c)[0], 'Hips');
      case 'rounds': return beside(S.me(c), 'Stand');
      default: return { kind: 'none' };
    }
  }
  const names = [['home'], ['calendar'], ['contract', 'recognition', 'statistics', 'rivals', 'accolades', 'look'], ['rnd', 'factory'], ['news', 'market', 'interest'], ['drivers', 'constructors', 'rounds', 'history'], ['settings']];
  const pages: Record<string, () => string> = {
    home: () => weekend(c, routes, message, complete), calendar: () => calendar(c, routes),
    contract: () => contract(c, part, message), recognition: () => recognition(c), statistics: () => statistics(c), rivals: () => rivals(c, part), accolades: () => accolades(c), look: () => look(c),
    rnd: () => upgrades(c, selected, message), factory: () => factory(c),
    news: () => news(c, routes), market: () => market(c, picked, sort), interest: () => interest(c, message),
    drivers: () => drivers(c), constructors: () => constructors(c), rounds: () => seasonResults(c), history: () => record(c, allRaces(c)),
    settings: () => settings(c),
    create: () => create(c, step), podium: () => podium(c, c.history[report]), results: () => results(c, c.history[report]), moment: () => moment(c, c.inbox[0]), season: () => season(c, chosen),
  };
  /** Fit the 3D stage to the space the page leaves for it. */
  function fit() {
    const slot = root.querySelector('.h-slot'), host = root.querySelector<HTMLElement>('.h-stage'), hub = root.querySelector('.h-hub');
    if (!host || !hub) return;
    const a = hub.getBoundingClientRect(), b = (slot ?? hub).getBoundingClientRect();
    Object.assign(host.style, { left: b.left - a.left + 'px', top: b.top - a.top + 'px', width: b.width + 'px', height: b.height + 'px' });
  }
  function show(focus = '', slide = false) {
    root.dataset.tier = String(c.tier);
    const hub = root.querySelector<HTMLElement>('.h-hub')!;
    hub.style.setProperty('--team', S.teamTint(c.tier, c.team));
    hub.style.setProperty('--ink', ink(S.teamTint(c.tier, c.team)));
    const over = S.seasonEnd(c) && tab === 0;
    const event = step ? 'create' : report >= 0 ? (onPodium ? 'podium' : 'results') : c.inbox.length && tab === 0 ? 'moment' : over ? 'season' : '';
    const name = event || names[tab][sub];
    hub.dataset.view = event || String(tab);
    hub.dataset.page = name;
    if (!event) {
      const mark = marks(c)[tab + ':' + sub];
      if (mark && seen[tab + ':' + sub] !== mark) {
        seen[tab + ':' + sub] = mark;
        save();
      }
    }
    const view = hub.querySelector<HTMLElement>('.h-view')!;
    const offsets = [...view.querySelectorAll('main,.h-body,section')].map((el) => el.scrollTop);
    const back = name === 'recognition' ? 'Return to contract' : report >= 0 || step > 1 ? 'Back' : step || !tab ? 'Exit to game' : 'Return to overview';
    view.innerHTML = `<div class="h-page" ${panel ? 'inert' : ''}>${header(c, tab, sub, step, seen)}<main class="${slide ? 'h-slide' : ''}">${pages[name]()}</main>${prompts(back)}</div>${panel ? `<div class="h-modal"><section role="dialog" aria-modal="true" aria-label="Weekend options">${dialog(c, panel)}${btn('back', 'Back', 'h-item h-back')}</section></div>` : ''}`;
    watch.disconnect();
    fit();
    for (const el of view.querySelectorAll('.h-slot,main')) watch.observe(el);
    void studio.show(backdrop(name));
    complete = '';
    if (!slide) view.querySelectorAll('main,.h-body,section').forEach((el, i) => (el.scrollTop = offsets[i] ?? 0));
    const area = view.querySelector('.h-modal') ?? view.querySelector('main')!;
    const target =
      (focus ? area.querySelector<HTMLElement>(`[data-do="${focus}"]:not(:disabled)`) : null) ??
      area.querySelector<HTMLElement>('[name=driver],.h-primary:enabled') ??
      area.querySelector<HTMLElement>('.h-live.h-selected') ??
      area.querySelector<HTMLElement>('button:enabled,[tabindex="0"],input:enabled') ??
      view.querySelector<HTMLElement>('.h-subs .h-current,nav .h-current');
    target?.focus({ preventScroll: true });
    if (focus || (target && target.closest('.h-body,section')?.scrollTop))
      target?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    for (const on of view.querySelectorAll<HTMLElement>('.h-top-bar .h-current')) {
      const line = on.closest<HTMLElement>('nav,.h-subs')!, a = on.getBoundingClientRect(), b = line.getBoundingClientRect();
      line.scrollLeft += a.left - b.left + (a.width - b.width) / 2;
    }
    if (slide) {
      root.scrollTop = 0;
      // open long tables at the player's own row
      view.querySelectorAll<HTMLElement>('.h-body tr.h-you').forEach((r) => {
        const box = r.closest<HTMLElement>('.h-body')!;
        box.scrollTop = r.offsetTop + r.offsetHeight * 3 - box.clientHeight;
      });
    }
  }
  /** Leave the menus for a full-screen part of the game, then come back. */
  async function away(run: () => Promise<void>) {
    listener.abort();
    watch.disconnect();
    studio.dispose();
    root.replaceChildren();
    panel = '';
    try { await run(); } catch (error) { console.error(error); message = 'Online racing stopped unexpectedly. Your career is safe.'; } finally { mount(); }
  }
  async function launch(kind: SessionKind) {
    listener.abort();
    watch.disconnect();
    studio.dispose();
    root.replaceChildren();
    panel = '';
    message = '';
    try {
      const end = await playSession(root, c, routes, kind, checkpoint, (paused) => {
        checkpoint = paused;
        save();
      });
      message = end.text;
      if (!end.left) {
        checkpoint = undefined;
        if (end.kind === 'race' && end.report !== undefined) {
          report = end.report;
          onPodium = true;
          tab = 0;
        }
        else {
          complete = end.kind.split(':')[0];
          if (end.kind === 'quali' || end.kind === 'sprint') c.tyre = recommended(c);
        }
      }
      save();
    } catch (error) {
      console.error(error);
      const online = await fetch('./career/routes.json', { cache: 'no-store' }).then((r) => r.ok, () => false);
      message = online ? 'Could not start the session. Your save is safe. Reload the page and try again.' : 'The game server is not running. Your save is safe. Start it again, then reload this page.';
    } finally {
      mount();
    }
  }
  function action(code: string) {
    const [op, arg] = code.split(':'),
      i = Number(arg);
    let focus = '',
      slide = false;
    switch (op) {
      case 'tab':
        tab = i;
        sub = part = 0;
        message = '';
        report = -1;
        onPodium = false;
        slide = true;
        break;
      case 'sub':
        sub = i;
        part = 0;
        message = '';
        report = -1;
        onPodium = false;
        slide = true;
        break;
      case 'part':
        part = i;
        message = '';
        show(code);
        return;
      case 'driver':
        picked = i;
        show(code);
        return;
      case 'order':
        sort = resort(sort, arg as Sort['key']);
        show(code);
        return;
      case 'page':
        onPodium = !onPodium;
        slide = true;
        break;
      case 'next-post':
        c.inbox.shift();
        slide = true;
        break;
      case 'pick':
        if (c.visit && c.visit.pick < 0 && !c.grid) c.visit.pick = i;
        break;
      case 'meet':
        message = S.meet(c, i);
        break;
      case 'build':
        S.build(c, i);
        focus = code;
        break;
      case 'offer':
        chosen = i;
        focus = code;
        break;
      case 'ask':
        S.negotiate(c, i, Number(code.split(':')[2]));
        break;
      case 'report':
        report = i;
        slide = true;
        break;
      case 'return':
      case 'back':
        if (panel) {
          focus = 'open:' + panel;
          panel = '';
        } else if (onPodium) {
          onPodium = false;
          slide = true;
        } else if (report >= 0) {
          report = -1;
          slide = true;
        } else if (step > 1) {
          step--;
          slide = true;
        } else if (names[tab][sub] === 'recognition' && !step) {
          sub = part = 0;
          slide = true;
        } else if (tab) {
          tab = sub = part = 0;
          message = '';
          slide = true;
        } else {
          location.assign('./');
          return;
        }
        break;
      case 'next':
        if (step === 1 && !identity(root, c)) return;
        if (step === 3) {
          S.sign(c);
          S.pickRival(c);
          S.visit(c);
          step = 0;
        } else step++;
        slide = true;
        break;
      case 'suggest': {
        const box = root.querySelector<HTMLInputElement>('[name=driver]')!, [first, last] = [0, 1].map(() => S.drivers[Math.floor(Math.random() * S.invented)].split(' ').pop()!);
        const names = ['Alex', 'Sam', 'Robin', 'Kai', 'Noa', 'Charlie', 'Jules', 'Nico', 'Remy', 'Sasha'];
        box.value = names[Math.floor(Math.random() * names.length)] + ' ' + (first === c.name.split(' ').pop() ? last : first);
        box.setCustomValidity('');
        return;
      }
      case 'team':
        c.team = i;
        S.sign(c);
        focus = code;
        break;
      case 'preset':
        preset(c, i);
        focus = code;
        break;
      case 'open':
        if (c.active) {
          void launch(arg as SessionKind);
          return;
        }
        panel = arg;
        if ((arg === 'race' || arg === 'sprint') && c.decision < 0) c.tyre = recommended(c);
        break;
      case 'decide':
        S.decide(c, i);
        break;
      case 'tyre':
        c.tyre = i;
        focus = code;
        break;
      case 'skip':
        c.tyre = recommended(c);
        c.grid = S.count(c);
        panel = '';
        complete = 'quali';
        message = 'Qualifying skipped. Starting last.';
        break;
      case 'run':
        if (c.decision >= 0 && (!arg.startsWith('practice') || S.sessionsLeft(c))) void launch(code.slice(4) as SessionKind);
        return;
      case 'node':
        selected = arg;
        focus = code;
        break;
      case 'research':
        S.research(c, arg);
        message = '';
        focus = 'node:' + arg;
        break;
      case 'rush':
        message = S.rush(c, arg);
        focus = 'node:' + arg;
        break;
      case 'repair':
        if (!c.grid && c.wear && S.repairCost(c) <= c.cash) {
          c.cash -= S.repairCost(c);
          c.wear = 0;
        }
        break;
      case 'sign':
        S.contract(c, i);
        chosen = -1;
        message = '';
        slide = true;
        break;
      case 'online':
        save();
        void away(async () => (await import('./net')).online(root, c, routes));
        return;
      case 'look':
        if (!changeLook(c, code.slice(5))) return;
        focus = code;
        break;
      case 'erase':
        if (!confirm('Erase your entire local career?')) return;
        for (const end of ['', '.backup', '.damaged']) localStorage.removeItem(key + end);
        checkpoint = undefined;
        c = draft();
        step = 1;
        tab = 0;
        selected = 'a1';
        seen = {};
        picked = -1;
        message = '';
        slide = true;
        break;
      default:
        return;
    }
    save();
    show(focus, slide);
  }
  let last = { at: -1e9, x: 0, y: 0 };
  const once = new Set(['ask', 'sign', 'build', 'decide', 'next', 'next-post', 'page', 'rush', 'research', 'skip', 'run', 'open', 'online', 'meet', 'pick', 'erase']);
  function mount() {
    root.innerHTML = '<div class="h-hub"><div class="h-stage"></div><div class="h-view"></div></div>';
    studio = stage(root.querySelector('.h-stage')!);
    watch = new ResizeObserver(fit);
    listener = new AbortController();
    const { signal } = listener;
    chimes(root, signal);
    root.addEventListener(
      'click',
      (e) => {
        const code = (e.target as Element).closest<HTMLElement>('[data-do]')?.dataset.do;
        // the second half of a double click lands on whatever took the button's place
        const again = e.detail > 0 && e.timeStamp - last.at < 400 && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 8;
        if (e.detail > 0) last = { at: e.timeStamp, x: e.clientX, y: e.clientY };
        if (code && !(again && once.has(code.split(':')[0]))) action(code);
      },
      { signal },
    );
    root.addEventListener(
      'input',
      (e) => {
        const el = e.target as HTMLInputElement | HTMLSelectElement;
        if (el.name === 'driver') {
          el.setCustomValidity('');
          return;
        }
        configure(c, el);
        save();
      },
      { signal },
    );
    root.addEventListener(
      'change',
      (e) => {
        const el = e.target as HTMLInputElement;
        if (el.name === 'ai') el.value = String(c.ai);
      },
      { signal },
    );
    navigation(
      root,
      action,
      (d) => {
        if (!step && !panel) action('tab:' + ((tab + d + tabs.length) % tabs.length));
      },
      (d) => {
        const n = subTabs[tab].length;
        if (!step && !panel && n) action('sub:' + ((sub + d + n) % n));
      },
      signal,
    );
    show('', true);
  }
  mount();
  // the page opened, so this save is worth keeping as the spare
  if (good) try { localStorage.setItem(key + '.backup', raw!); } catch { /* storage is full: play on without a copy */ }
  // a reload during an online race goes straight back to the car
  if (!step && ticket()) action('online');
}
