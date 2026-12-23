import './drive.css';
import './career.css';
import * as S from './state';
import type { Checkpoint } from './drive';
import { playSession, type SessionKind, type Routes } from './session';
import { stage, type Spec } from './hub/stage';
import { header, navigation, tabs } from './hub/shell';
import { btn, ink } from './hub/util';
import { weekend, dialog, recommended } from './hub/weekend';
import { calendar } from './hub/calendar';
import { standings } from './hub/standings';
import { rnd } from './hub/rnd';
import { driver } from './hub/driver';
import { paddock } from './hub/paddock';
import { settings, configure, preset } from './hub/settings';
import { create, identity } from './hub/create';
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
  type Save = { c: S.Career; checkpoint?: Checkpoint };
  const read = (name: string): Save | null => {
    const raw = localStorage.getItem(name);
    if (!raw) return null;
    try {
      const d = JSON.parse(raw) as Save;
      if (Array.isArray(d?.c?.history) && S.calendars[d.c.tier]) return d;
    } catch (error) {
      console.error(error);
    }
    return null;
  };
  // the last save that opened is kept; a damaged one is set aside instead of locking the player out
  let data = read(key), notice = '';
  const raw = localStorage.getItem(key);
  if (!data && raw) {
    localStorage.setItem(key + '.damaged', raw);
    data = read(key + '.backup');
    notice = data ? 'Your save was damaged, so an earlier copy was opened.' : 'Your save was damaged and could not be opened. A copy was kept.';
  } else if (raw) {
    try { localStorage.setItem(key + '.backup', raw); } catch { /* storage is full: play on without a copy */ }
  }
  let c = data?.c ?? draft(),
    checkpoint = data?.checkpoint;
  let step = data ? 0 : 1,
    tab = 0,
    report = -1,
    onPodium = false,
    sub = 0,
    chosen = -1,
    panel = '',
    selected = 'a1',
    message = notice,
    complete = '';
  let listener: AbortController, studio: ReturnType<typeof stage>;
  function save() {
    if (step) return;
    try {
      localStorage.setItem(key, JSON.stringify({ c, checkpoint }));
    } catch (error) {
      console.error(error);
      alert('Save failed. Free up browser storage before leaving.');
    }
  }
  if (data && S.upgrade(c)) {
    checkpoint = undefined;
    save();
  }

  /** What the 3D scene behind the current page shows. */
  function backdrop(view: string): Spec {
    const car = (shift: number, driver = true, team = c.team): Spec => ({ kind: 'car', tier: c.tier, team, shift, driver });
    if (view === 'create') return step === 1 ? { kind: 'driver', team: c.team, shift: 0.16 } : car(0.17);
    if (view === 'podium') return { kind: 'podium', shift: 0.12, order: c.history[report].results.slice(0, 3).map((a) => a.id >> 1) };
    if (view === 'moment') return { kind: 'driver', team: c.team, shift: -0.27, pose: c.inbox[0].bad ? 'Stand' : 'Fist' };
    if (view === 'season') {
      const list = S.offers(c), at = list.includes(chosen) ? chosen : list[0];
      return { kind: 'driver', team: at, shift: -0.14 };
    }
    if (view === '0') return car(0.02);
    if (view === '4' && sub === 0) return { kind: 'driver', team: c.team, other: c.rival.id >> 1, shift: 0 };
    return { kind: 'none' };
  }
  function show(focus = '', slide = false) {
    root.dataset.tier = String(c.tier);
    const hub = root.querySelector<HTMLElement>('.h-hub')!;
    hub.style.setProperty('--team', S.colors[c.team]);
    hub.style.setProperty('--ink', ink(S.colors[c.team]));
    const over = S.seasonEnd(c) && tab === 0;
    const name = step ? 'create' : report >= 0 ? (onPodium ? 'podium' : 'results') : c.inbox.length && tab === 0 ? 'moment' : over ? 'season' : String(tab);
    hub.dataset.view = name;
    void studio.show(backdrop(name));
    const pages = [
      () => weekend(c, routes, message, complete),
      () => calendar(c, routes),
      () => standings(c),
      () => rnd(c, selected, sub, message),
      () => driver(c, sub),
      () => paddock(c, sub, routes, message),
      () => settings(c),
    ];
    const events: Record<string, () => string> = { create: () => create(c, step), podium: () => podium(c, c.history[report]), results: () => results(c, c.history[report]), moment: () => moment(c, c.inbox[0]), season: () => season(c, chosen) };
    const body = (events[name] ?? pages[tab])();
    const view = hub.querySelector<HTMLElement>('.h-view')!;
    const offsets = [...view.querySelectorAll('main,.h-body,section')].map((el) => el.scrollTop);
    const strip = step ? 'New career' : over ? 'Season review' : report >= 0 ? 'Race result' : tab ? tabs[tab] : 'Race weekend';
    view.innerHTML = `<div class="h-strip" aria-hidden="true"><span>${Array(9).fill(strip).join(' &nbsp; ')}</span></div><div class="h-page" ${panel ? 'inert' : ''}>${header(c, tab, !!step)}<main class="${slide ? 'h-slide' : ''}">${body}</main><footer><span>${step ? '' : `<b>${S.series[c.tier]}</b> &nbsp; Season ${c.season}`}</span><span><kbd>Enter</kbd> Select &nbsp; <kbd>Esc</kbd> Back &nbsp; <a href="./">Exit to game</a></span></footer></div>${panel ? `<div class="h-modal"><section role="dialog" aria-modal="true" aria-label="Weekend options">${dialog(c, panel)}${btn('back', 'Back', 'h-back')}</section></div>` : ''}`;
    complete = '';
    if (!slide) view.querySelectorAll('main,.h-body,section').forEach((el, i) => (el.scrollTop = offsets[i] ?? 0));
    const area = view.querySelector('.h-modal') ?? view.querySelector('main')!;
    const target =
      (focus ? area.querySelector<HTMLElement>(`[data-do="${focus}"]:enabled`) : null) ??
      area.querySelector<HTMLElement>('[name=driver],.h-primary:enabled') ??
      area.querySelector<HTMLElement>('button:enabled,.h-body[tabindex],input:enabled');
    target?.focus({ preventScroll: true });
    if (focus || (target && target.closest('.h-body,section')?.scrollTop))
      target?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    const activeTab = view.querySelector<HTMLElement>('nav .h-current');
    if (activeTab && activeTab.parentElement) {
      const nav = activeTab.parentElement;
      nav.scrollLeft = activeTab.offsetLeft - nav.offsetLeft + (activeTab.offsetWidth - nav.clientWidth) / 2;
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
  async function launch(kind: SessionKind) {
    listener.abort();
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
        sub = 0;
        message = '';
        report = -1;
        onPodium = false;
        slide = true;
        break;
      case 'sub':
        sub = i;
        message = '';
        focus = code;
        break;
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
        } else if (tab) {
          tab = 0;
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
      case 'erase':
        if (!confirm('Erase your entire local career?')) return;
        for (const end of ['', '.backup', '.damaged']) localStorage.removeItem(key + end);
        checkpoint = undefined;
        c = draft();
        step = 1;
        tab = 0;
        selected = 'a1';
        message = '';
        slide = true;
        break;
      default:
        return;
    }
    save();
    show(focus, slide);
  }
  function mount() {
    root.innerHTML = '<div class="h-hub"><div class="h-stage"></div><div class="h-view"></div></div>';
    studio = stage(root.querySelector('.h-stage')!);
    listener = new AbortController();
    const { signal } = listener;
    root.addEventListener(
      'click',
      (e) => {
        const code = (e.target as Element).closest<HTMLElement>('[data-do]')?.dataset.do;
        if (code) action(code);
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
      signal,
    );
    show('', true);
  }
  mount();
}
