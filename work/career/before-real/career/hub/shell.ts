import * as S from '../state';
import { btn, esc, fmt } from './util';
import { coin, hex } from './icons';
export const tabs = ['Overview', 'Calendar', 'Driver details', 'R&D', 'Paddock', 'Standings', 'Settings'];
export const subTabs: string[][] = [
  [], [], ['Contract', 'Recognition', 'Statistics', 'Rivals', 'Accolades', 'Customisation'], ['Upgrades', 'Factory'],
  ['News', 'Driver market', 'Teams'], ['Drivers', 'Teams', 'Season results', 'Career history'], [],
];
const steps = ['Driver licence', 'Team', 'Race settings'];
/** Pages with something the player has not opened yet, as "tab:sub", with a mark that changes when there is more. */
export function marks(c: S.Career): Record<string, string> {
  const ready = c.grid ? 0 : S.techFor(c).filter((t) => S.techState(c, t) === 'ready').length;
  return {
    '2:4': c.badges.length ? String(c.badges.length) : '',
    '2:5': 'open',
    '3:0': ready ? c.season + '.' + c.round : '',
    '4:0': c.history.length ? c.history.length + '.' + c.wire.length : '',
    '4:1': c.moves.length ? 's' + c.season : '',
  };
}
const hint = (cls: string, keys: string[], pad: string[]) =>
  `<span class="h-hint ${cls}" aria-hidden="true">${keys.map((k) => `<kbd class="h-key">${k}</kbd>`).join('')}${pad.map((k) => `<kbd class="h-shoulder">${k}</kbd>`).join('')}</span>`;
export function header(c: S.Career, tab: number, sub: number, step: number, seen: Record<string, string>) {
  if (step)
    return `<header class="h-top-bar"><nav><span class="h-tab h-current">New career</span></nav><div class="h-subs"><div class="h-band">${steps.map((n, i) => `<span class="h-tab ${i === step - 1 ? 'h-current' : ''}">${n}</span>`).join('')}</div></div></header>`;
  const now = marks(c), fresh = (k: string) => !!now[k] && now[k] !== seen[k];
  const gem = (on: boolean) => (on ? '<i class="h-gem" title="New"></i>' : '');
  const lv = S.levelOf(c), from = 125 * (lv - 1) ** 2, to = 125 * lv ** 2, xp = ((c.xp - from) / (to - from)) * 100;
  const list = subTabs[tab];
  return `<header class="h-top-bar"><nav>${tabs
    .map((n, i) => `<span>${btn('tab:' + i, n, i === tab ? 'h-tab h-current' : 'h-tab')}${gem(i !== tab && Object.keys(now).some((k) => k.startsWith(i + ':') && fresh(k)))}</span>`)
    .join('')}${hint('', ['Q', 'E'], ['LB', 'RB'])}</nav>${
    list.length ? `<div class="h-subs"><div class="h-band">${list.map((n, i) => `<span>${btn('sub:' + i, n, i === sub ? 'h-tab h-current' : 'h-tab')}${gem(i !== sub && fresh(tab + ':' + i))}</span>`).join('')}</div>${hint('h-low', ['Z', 'C'], ['LT', 'RT'])}</div>` : ''
  }<div class="h-money"><b>${esc(c.name)}</b><div><span class="h-level" title="Driver level ${lv}, ${Math.round(xp)}% to the next"><i style="--xp:${xp}%"></i><em>${lv}</em></span><span title="Resource points">${hex}${fmt(c.rp)}</span><span title="Credits">${coin}${fmt(c.cash)}</span></div></div></header>`;
}
/** The bar of button prompts at the bottom right. */
export const prompts = (back: string) =>
  `<footer><div><span><kbd class="h-key h-round-key">↵</kbd><kbd class="h-round-key h-shoulder h-a">A</kbd>Select</span>${btn('return', `<kbd class="h-key h-round-key h-b">Esc</kbd><kbd class="h-round-key h-shoulder h-b">B</kbd>${back}`)}</div></footer>`;
const selector = 'button:enabled,input:enabled,select:enabled,a[href],[tabindex="0"]';
export function navigation(
  root: HTMLElement,
  action: (a: string) => void,
  switchTab: (delta: number) => void,
  switchSub: (delta: number) => void,
  signal: AbortSignal,
) {
  function press(key: string, pad = false) {
    const area = root.querySelector('.h-modal') ?? root;
    const active = document.activeElement as HTMLElement;
    if (key === 'Escape') {
      action('back');
      return true;
    }
    if (active instanceof HTMLInputElement && active.type === 'text') {
      if (key === 'Enter') {
        action('next');
        return true;
      }
      if (!pad && !['ArrowDown', 'ArrowUp'].includes(key)) return false;
    }
    if (key === 'q' || key === 'e') {
      switchTab(key === 'q' ? -1 : 1);
      return true;
    }
    if (key === 'z' || key === 'c') {
      switchSub(key === 'z' ? -1 : 1);
      return true;
    }
    if (key === 'Enter') {
      if (active instanceof HTMLSelectElement && !pad) return false;
      if (area.contains(active)) active.click();
      else area.querySelector<HTMLElement>('.h-primary:enabled,button:enabled')?.focus();
      return true;
    }
    if (!key.startsWith('Arrow')) return false;
    const horizontal = key === 'ArrowLeft' || key === 'ArrowRight',
      dir = key === 'ArrowLeft' || key === 'ArrowUp' ? -1 : 1;
    if (
      horizontal &&
      (active instanceof HTMLSelectElement || (active instanceof HTMLInputElement && active.type !== 'text'))
    ) {
      if (active instanceof HTMLSelectElement)
        active.selectedIndex = S.clamp(active.selectedIndex + dir, 0, active.length - 1);
      else if (dir > 0) active.stepUp();
      else active.stepDown();
      active.dispatchEvent(new Event('input', { bubbles: true }));
      return true;
    }
    if (
      !horizontal &&
      active.matches('.h-body[tabindex]') &&
      (dir < 0 ? active.scrollTop > 0 : active.scrollTop + active.clientHeight < active.scrollHeight - 1)
    ) {
      active.scrollBy(0, dir * 100);
      return true;
    }
    const choices = [...area.querySelectorAll<HTMLElement>(selector)];
    if (!area.contains(active)) {
      choices[0]?.focus();
      return true;
    }
    // step from a scrolling list to what is in it
    const inner = !horizontal && dir > 0 && choices.find((el) => el !== active && active.contains(el));
    if (inner) {
      inner.focus({ preventScroll: true });
      inner.scrollIntoView({ block: 'nearest' });
      return true;
    }
    const a = active.getBoundingClientRect(), box = active.closest('table,nav,.h-band');
    let best: HTMLElement | undefined,
      min = Infinity;
    for (const el of choices) {
      if (el === active || !el.getClientRects().length || el.contains(active)) continue;
      const b = el.getBoundingClientRect();
      const x = b.left + b.width / 2 - a.left - a.width / 2,
        y = b.top + b.height / 2 - a.top - a.height / 2;
      const forward = (horizontal ? x : y) * dir,
        side = Math.abs(horizontal ? y : x);
      if (forward < 2) continue;
      // what lies straight ahead comes first, then what is in the same table or bar
      const level = horizontal ? b.top < a.bottom - 2 && b.bottom > a.top + 2 : b.left < a.right - 2 && b.right > a.left + 2;
      const score = forward + side * (level ? 1 : 2) + (level ? 0 : 60) - (box?.contains(el) && level ? 400 : 0);
      if (score < min) {
        best = el;
        min = score;
      }
    }
    if (best) {
      best.focus({ preventScroll: true });
      best.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      if (best.matches('.h-live:not(.h-selected)')) action(best.dataset.do!);
    } else active.closest('.h-body,.h-stack,.h-badges,section,main')?.scrollBy(0, dir * 90);
    return true;
  }
  root.addEventListener('pointerdown', () => root.querySelector('.h-hub')?.classList.remove('h-pad'), { signal });
  signal.addEventListener('abort', () => root.querySelector('.h-hub')?.classList.remove('h-pad'));
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      root.querySelector('.h-hub')?.classList.remove('h-pad');
      if ((e.repeat && e.key === 'Enter') || press(e.key.length === 1 ? e.key.toLowerCase() : e.key))
        e.preventDefault();
    },
    { signal },
  );
  const keys: Record<number, string> = {
    0: 'Enter',
    1: 'Escape',
    4: 'q',
    5: 'e',
    6: 'z',
    7: 'c',
    12: 'ArrowUp',
    13: 'ArrowDown',
    14: 'ArrowLeft',
    15: 'ArrowRight',
  };
  let previous: boolean[] | undefined;
  const poll = setInterval(() => {
    const pad = navigator.getGamepads?.().find(Boolean);
    if (!pad) return;
    const current = pad.buttons.map((b) => b.pressed);
    current.forEach((down, i) => {
      if (down && previous && !previous[i] && keys[i]) {
        root.querySelector('.h-hub')?.classList.add('h-pad');
        press(keys[i], true);
      }
    });
    previous = current;
  }, 50);
  signal.addEventListener('abort', () => clearInterval(poll));
}
