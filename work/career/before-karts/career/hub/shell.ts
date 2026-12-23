import * as S from '../state';
import { btn, fmt } from './util';
export const tabs = ['Weekend', 'Calendar', 'Standings', 'R&D', 'Driver', 'Paddock', 'Settings'];
export function header(c: S.Career, tab: number, creating: boolean) {
  if (creating) return `<header class="h-top-bar"><div class="h-brand"><b>Road to F1</b></div></header>`;
  const lv = S.levelOf(c), from = 125 * (lv - 1) ** 2, to = 125 * lv ** 2;
  return `<header class="h-top-bar"><nav><kbd>Q</kbd>${tabs.map((n, i) => btn('tab:' + i, n, i === tab ? 'h-current' : '')).join('')}<kbd>E</kbd></nav>
  <div class="h-money"><span title="Driver level"><small>Level</small><b>${lv}</b><i class="h-meter"><i style="width:${((c.xp - from) / (to - from)) * 100}%"></i></i></span><span><small>RP</small><b>${fmt(c.rp)}</b></span><span><small>Credits</small><b>${fmt(c.cash)}</b></span></div></header>`;
}
const selector = 'button:enabled,input:enabled,select:enabled,a,[tabindex="0"]';
export function navigation(
  root: HTMLElement,
  action: (a: string) => void,
  switchTab: (delta: number) => void,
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
    const a = active.getBoundingClientRect();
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
      const score = forward + side * 2;
      if (score < min) {
        best = el;
        min = score;
      }
    }
    if (best) {
      best.focus({ preventScroll: true });
      best.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    } else active.closest('.h-body,.h-stack,.h-badges,section')?.scrollBy(0, dir * 90);
    return true;
  }
  root.addEventListener('pointerdown', () => root.querySelector('.h-hub')?.classList.remove('h-pad'), { signal });
  signal.addEventListener('abort', () => root.querySelector('.h-hub')?.classList.remove('h-pad'));
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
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
