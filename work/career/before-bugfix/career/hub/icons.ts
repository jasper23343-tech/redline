/** Line and solid icons for the statistics page and the top bar. All drawn on a 72 x 72 sheet. */
const squares = (x: number, y: number, cols: number, rows: number, s: number) => {
  let d = '';
  for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) if ((r + k) % 2 === 0) d += `M${x + k * s} ${y + r * s}h${s}v${s}h-${s}z`;
  return d;
};
const flag = `<path d="M0 0h4v58H0z"/><path fill="none" stroke="url(#h-metal)" stroke-width="2" d="M5 3h34v23H5z"/><path d="${squares(6, 4, 4, 3, 8)}"/>`;
const wheel = (x: number, y: number) => `<rect x="${x}" y="${y}" width="7" height="13" rx="1.5"/>`;
const art = {
  driverTitle: '<path fill-rule="evenodd" d="M8 3h56l-4 17-46 3zM36 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9z"/><path d="M16 27l41-3-2 7-36 5zM20 40l33-5-2 7-28 5zM24 51l25-5-2 5-21 4z"/><path d="M28 58l16-3 5 14H22z"/>',
  teamTitle: '<path d="M8 3h56v7H8zM17 13h38l-3 9H20z"/><path d="M22 25h12v10H24zM38 25h12l-2 10H38zM25 38h9v9h-8zM38 38h9l-1 9h-8zM27 50h18l5 19H22z"/>',
  pole: `<g transform="translate(9 6)"><path d="M0 0h4.5v62H0z"/><path fill="none" stroke="url(#h-metal)" stroke-width="2" d="M6 5h48v32H6z"/><path d="${squares(6, 5, 6, 4, 8)}"/></g>`,
  star: '<path d="M36 5l7.9 21.6 23 .9-18 14.300 6.200 22.200L36 51.200 16.900 64l6.200-22.200-18-14.300 23-.9z"/>',
  wins: `<g transform="translate(4 9) rotate(-24 20 29)">${flag}</g><g transform="translate(68 9) scale(-1 1) rotate(-24 20 29)">${flag}</g>`,
  podium: '<path d="M3 30h20v31H3zM26 14h20v47H26zM49 40h20v21H49zM3 64h66v4H3z"/><g fill="#26262b" font-family="Saira Variable" font-weight="800" font-size="15" text-anchor="middle"><text x="13" y="46">2</text><text x="36" y="31">1</text><text x="59" y="56">3</text></g>',
  finish: '<path fill="none" stroke="url(#h-metal)" stroke-width="4" d="M6 3v63h63M8 13c18 0 21 10 25 25s10 22 27 22"/><path fill="none" stroke="url(#h-metal)" stroke-width="3" stroke-dasharray="7 4" d="M8 38h60"/>',
  grid: `<path d="M3 5h66v20h-6V11H9v14H3z"/><path d="M33 17h6l2 14 4 5v17l-4 4v9H31v-9l-4-4V36l4-5z"/><path d="M21 21h30v3.500H21z"/>${wheel(17, 27)}${wheel(48, 27)}${wheel(16, 49)}${wheel(49, 49)}`,
  road: '<path fill="none" stroke="url(#h-metal)" stroke-width="5" stroke-dasharray="10 5" d="M3 22h20c12 0 12 16 0 16H15c-14 0-14 20 0 20h32"/><path fill-rule="evenodd" d="M54 14a15 15 0 0 0-15 15c0 11 15 29 15 29s15-18 15-29a15 15 0 0 0-15-15zm0 9a6 6 0 1 1 0 12 6 6 0 0 1 0-12z"/>',
  watch: '<path d="M29 2h14v7H29zM58 11l6 6-5 5-6-6z"/><circle cx="36" cy="40" r="27" fill="none" stroke="url(#h-metal)" stroke-width="5"/><path d="M36 21a19 19 0 1 0 19 19H36z"/>',
  loop: '<path fill="none" stroke="url(#h-metal)" stroke-width="6" d="M24 61A26 26 0 1 1 61 36"/><path d="M48 34h24L60 51z"/>',
  pen: '<path d="M55 5l12 12-6 6L49 11zM46 14l12 12-37 37L9 51zM7 55l10 10L3 69z"/>',
} as const;
export type Icon = keyof typeof art;
export const icon = (name: Icon) =>
  `<svg class="h-icon" viewBox="0 0 72 72" aria-hidden="true"><defs><linearGradient id="h-metal" gradientUnits="userSpaceOnUse" x1="10" y1="0" x2="50" y2="72"><stop stop-color="#a5a6ac"/><stop offset="1" stop-color="#595a61"/></linearGradient></defs><g fill="url(#h-metal)">${art[name]}</g></svg>`;
const small = (body: string) => `<svg class="h-mini" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">${body}</svg>`;
export const hex = small('<path d="M7 2.500h10L22.500 12 17 21.500H7L1.500 12z"/><path d="M12 7.500v9M7.500 12h9"/>');
export const coin = small('<circle cx="12" cy="12" r="9.500"/><path d="M15.500 9a4.200 4.200 0 1 0 0 6"/>');
export const globe = small('<circle cx="12" cy="12" r="9.500"/><path d="M2.500 12h19M12 2.500c-7 6-7 13 0 19M12 2.500c7 6 7 13 0 19"/>');
export const chevrons = (n: number) =>
  `<svg class="h-ups" viewBox="0 0 16 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">${[17, 11.500, 6].slice(0, n).map((y) => `<path d="M2 ${y}l6-5 6 5"/>`).join('')}</svg>`;
/** The arrow trio above the big outlined titles. */
export const arrows = '<svg class="h-arrows" viewBox="0 0 176 52" aria-hidden="true"><path fill="none" stroke="#ffffff80" stroke-width="2" d="M2 8h14l15 18-15 18H2l0-8 8-10-8-10zM70 1h20l19 25-19 25H70V40l10-14-10-14zM146 8h14l15 18-15 18h-14l0-8 8-10-8-10z"/><path fill="#fff" d="M6 12h9l11 14-11 14H6l0-3 9-11-9-11zM74 6h14l15 20-15 20H74v-4l12-16-12-16z"/><path stroke="#fff" stroke-width="3" d="M44 26h19"/><path stroke="#ffffff90" stroke-width="3" stroke-dasharray="4 2" d="M116 26h22"/></svg>';
