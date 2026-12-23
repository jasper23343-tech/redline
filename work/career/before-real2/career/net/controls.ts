/** Keyboard, mouse and gamepad for the online menus. Buttons carry data-o; data-step rows change with left and right. */
export function controls(root: HTMLElement, act: (id: string, by?: number) => void, back: () => void, signal: AbortSignal) {
  const active = () => document.activeElement as HTMLElement | null;
  const letter = (el: HTMLInputElement, by: number) => { const at = el.value ? el.value.toUpperCase().charCodeAt(0) - 65 : by > 0 ? -1 : 26; el.value = String.fromCharCode(65 + ((at + by + 26) % 26)); };
  const cells = () => [...root.querySelectorAll<HTMLInputElement>('[data-cell]')];
  function move(dx: number, dy: number) {
    const list = [...root.querySelectorAll<HTMLElement>('button:enabled,input:enabled,[tabindex="0"]')].filter((el) => el.getClientRects().length), from = active();
    if (!from || !list.includes(from)) return list[0]?.focus();
    const a = from.getBoundingClientRect(), x = a.left + a.width / 2, y = a.top + a.height / 2;
    let best: HTMLElement | undefined, least = Infinity;
    for (const el of list) {
      if (el === from) continue;
      const b = el.getBoundingClientRect(), nx = Math.max(b.left, Math.min(x, b.right)), ny = Math.max(b.top, Math.min(y, b.bottom));
      const along = dx ? (b.left + b.width / 2 - x) * dx : (b.top + b.height / 2 - y) * dy, side = dx ? Math.abs(ny - y) : Math.abs(nx - x);
      if (along > 3 && along + side * 3 < least) { least = along + side * 3; best = el; }
    }
    if (best) { best.focus({ preventScroll: true }); best.scrollIntoView({ block: 'nearest' }); }
    else from.closest('.o-scroll')?.scrollBy(0, dy * 90);
  }
  function press(key: string, pad = false): boolean {
    const el = active(), cell = el instanceof HTMLInputElement && el.dataset.cell !== undefined ? el : null;
    if (key === 'Escape') { back(); return true; }
    if (key === 'Enter') {
      if (cell && !pad) { act('join'); return true; }
      if (cell) { cells()[Number(cell.dataset.cell) + 1]?.focus() ?? (cell.dataset.cell === '3' && root.querySelector<HTMLElement>('[data-o="join"]')?.focus()); return true; }
      if (el && root.contains(el) && el.matches('button')) el.click(); else root.querySelector<HTMLElement>('.o-primary:enabled,button:enabled')?.focus();
      return true;
    }
    const dx = key === 'ArrowRight' ? 1 : key === 'ArrowLeft' ? -1 : 0, dy = key === 'ArrowDown' ? 1 : key === 'ArrowUp' ? -1 : 0;
    if (!dx && !dy) return false;
    // up and down turn a letter on a gamepad; the last cell leads on to the button
    if (cell && dy && (pad || cell.value)) { letter(cell, dy); return true; }
    if (cell && dx) { const next = cells()[Number(cell.dataset.cell) + dx]; if (next) next.focus(); else if (dx > 0) root.querySelector<HTMLElement>('[data-o="join"]')?.focus(); return true; }
    if (dx && el?.dataset.step !== undefined) { act(el.dataset.o!, dx); return true; }
    if (dy && el?.matches('.o-scroll') && (dy < 0 ? el.scrollTop > 0 : el.scrollTop + el.clientHeight < el.scrollHeight - 1)) { el.scrollBy(0, dy * 90); return true; }
    move(dx, dy);
    return true;
  }
  root.addEventListener('click', (e) => {
    const el = (e.target as Element).closest<HTMLElement>('[data-o]');
    if (!el || (el as HTMLButtonElement).type === 'submit') return;
    act(el.dataset.o!, Number((e.target as HTMLElement).closest<HTMLElement>('[data-by]')?.dataset.by ?? 1));
  }, { signal });
  root.addEventListener('focusin', (e) => { if ((e.target as HTMLElement).dataset?.cell !== undefined) (e.target as HTMLInputElement).select(); }, { signal });
  root.addEventListener('input', (e) => {
    const el = e.target as HTMLInputElement;
    if (el.dataset.cell === undefined) return;
    el.value = el.value.toUpperCase().replace(/[^A-Z]/g, '');
    if (el.value) (cells()[Number(el.dataset.cell) + 1] ?? root.querySelector<HTMLElement>('[data-o="join"]'))?.focus();
  }, { signal });
  root.addEventListener('paste', (e) => {
    const text = (e.clipboardData?.getData('text') ?? '').toUpperCase().replace(/[^A-Z]/g, '');
    if (text.length !== 4 || !cells().length) return;
    e.preventDefault();
    cells().forEach((el, i) => (el.value = text[i]));
    root.querySelector<HTMLElement>('[data-o="join"]')?.focus();
  }, { signal });
  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.key === 'Backspace' && active()?.dataset.cell && !(active() as HTMLInputElement).value) { cells()[Number(active()!.dataset.cell) - 1]?.focus(); return; }
    if ((e.repeat && e.key === 'Enter') || press(e.key)) e.preventDefault();
  }, { signal });
  const keys: Record<number, string> = { 0: 'Enter', 1: 'Escape', 12: 'ArrowUp', 13: 'ArrowDown', 14: 'ArrowLeft', 15: 'ArrowRight' };
  let held: boolean[] | undefined;
  const poll = setInterval(() => {
    const pad = navigator.getGamepads?.().find(Boolean);
    if (!pad) return;
    const now = pad.buttons.map((b) => b.pressed);
    // the left stick works like the pad
    const [x = 0, y = 0] = pad.axes;
    now[14] ||= x < -0.6; now[15] ||= x > 0.6; now[12] ||= y < -0.6; now[13] ||= y > 0.6;
    if (held) now.forEach((down, i) => { if (down && !held![i] && keys[i]) press(keys[i], true); });
    held = now;
  }, 50);
  signal.addEventListener('abort', () => clearInterval(poll));
}
