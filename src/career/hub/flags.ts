// Small drawn flags for the drivers' countries. Anything not listed shows its country code instead.
const names = new Intl.DisplayNames(['en'], { type: 'region' });
const h = (...c: string[]) => c.map((x, i) => `<path fill="${x}" d="M0 ${(i * 20) / c.length}h30v${20 / c.length}H0z"/>`).join('');
const v = (...c: string[]) => c.map((x, i) => `<path fill="${x}" d="M${(i * 30) / c.length} 0h${30 / c.length}v20H${(i * 30) / c.length}z"/>`).join('');
const disc = (bg: string, c: string, x = 15, r = 6) => `<path fill="${bg}" d="M0 0h30v20H0z"/><circle fill="${c}" cx="${x}" cy="10" r="${r}"/>`;
const cross = (bg: string, a: string, b = a) => `<path fill="${bg}" d="M0 0h30v20H0z"/><path fill="${a}" d="M8 0h5v20H8zM0 7.5h30v5H0z"/><path fill="${b}" d="M9.3 0h2.4v20H9.3zM0 8.8h30v2.4H0z"/>`;
const star = (x: number, y: number, r: number, c: string) => `<path fill="${c}" d="M${Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5 - Math.PI / 2, q = i % 2 ? r * 0.4 : r; return (x + q * Math.cos(a)).toFixed(1) + ' ' + (y + q * Math.sin(a)).toFixed(1); }).join('L')}z"/>`;
const art: Record<string, string> = {
  KR: disc('#fff', '#cd2e3a', 15, 5) + '<path fill="#0047a0" d="M10 10a5 5 0 0 0 10 0z"/>', JP: disc('#fff', '#bc002d'), CR: h('#002b7f', '#fff', '#ce1126', '#ce1126', '#fff', '#002b7f'),
  AR: h('#74acdf', '#fff', '#74acdf') + '<circle fill="#f6b40e" cx="15" cy="10" r="2"/>', DE: h('#111', '#d00', '#ffce00'), LB: h('#ed1c24', '#fff', '#fff', '#ed1c24') + '<path fill="#00a651" d="M15 5.5l4 8h-8z"/>',
  PT: '<path fill="#060" d="M0 0h12v20H0z"/><path fill="#f00" d="M12 0h18v20H12z"/><circle fill="#ff0" cx="12" cy="10" r="3.6"/>', IN: h('#ff9933', '#fff', '#138808') + '<circle fill="#000080" cx="15" cy="10" r="2"/>',
  IT: v('#009246', '#fff', '#ce2b37'), FR: v('#002395', '#fff', '#ed2939'), IE: v('#169b62', '#fff', '#ff883e'), MX: v('#006847', '#fff', '#ce1126') + '<circle fill="#8a5a2b" cx="15" cy="10" r="2"/>',
  NL: h('#ae1c28', '#fff', '#21468b'), AT: h('#ed2939', '#fff', '#ed2939'), PL: h('#fff', '#dc143c'), UA: h('#0057b7', '#ffd700'), CO: h('#fcd116', '#fcd116', '#003893', '#ce1126'),
  GH: h('#ce1126', '#fcd116', '#006b3f') + star(15, 10, 3.2, '#111'), SN: v('#00853f', '#fdef42', '#e31b23') + star(15, 10, 3, '#00853f'), NG: v('#008751', '#fff', '#008751'),
  BD: disc('#006a4e', '#f42a41', 13.5), TR: disc('#e30a17', '#fff', 11, 5) + '<circle fill="#e30a17" cx="12.4" cy="10" r="4"/>' + star(17.6, 10, 2.4, '#fff'), HK: disc('#de2910', '#fff', 15, 4),
  BR: '<path fill="#009b3a" d="M0 0h30v20H0z"/><path fill="#fedf00" d="M15 2l12 8-12 8L3 10z"/><circle fill="#002776" cx="15" cy="10" r="4.2"/>',
  DK: cross('#c60c30', '#fff'), SE: cross('#006aa7', '#fecc00'), NO: cross('#ba0c2f', '#fff', '#00205b'), FI: cross('#fff', '#003580'),
  CZ: h('#fff', '#d7141a') + '<path fill="#11457e" d="M0 0l15 10L0 20z"/>', ES: h('#aa151b', '#f1bf00', '#f1bf00', '#aa151b'), BE: v('#111', '#fae042', '#ed2939'), CH: '<path fill="#d52b1e" d="M0 0h30v20H0z"/><path fill="#fff" d="M13 4h4v12h-4zM9 8h12v4H9z"/>',
  US: h('#b22234', '#fff', '#b22234', '#fff', '#b22234', '#fff', '#b22234') + '<path fill="#3c3b6e" d="M0 0h13v11H0z"/>', CA: v('#d52b1e', '#fff', '#fff', '#d52b1e') + '<path fill="#d52b1e" d="M15 5l4 6-3 0 0 4h-2v-4h-3z"/>',
  GB: '<path fill="#012169" d="M0 0h30v20H0z"/><path stroke="#fff" stroke-width="4" d="M0 0l30 20M30 0L0 20"/><path stroke="#c8102e" stroke-width="1.6" d="M0 0l30 20M30 0L0 20"/><path fill="#fff" d="M12 0h6v20h-6zM0 7h30v6H0z"/><path fill="#c8102e" d="M13.2 0h3.6v20h-3.6zM0 8.2h30v3.6H0z"/>',
  AU: '<path fill="#012169" d="M0 0h30v20H0z"/><path stroke="#fff" stroke-width="2.4" d="M0 0l15 10M15 0L0 10M7.5 0v10M0 5h15"/><path stroke="#c8102e" stroke-width="1.2" d="M7.5 0v10M0 5h15"/>' + star(7.5, 15.5, 2.4, '#fff') + star(23, 4, 1.6, '#fff') + star(23, 16, 1.6, '#fff') + star(19, 9.5, 1.6, '#fff') + star(27, 8, 1.6, '#fff'),
  CN: '<path fill="#de2910" d="M0 0h30v20H0z"/>' + star(6, 6, 3.4, '#ffde00') + star(12, 3, 1.2, '#ffde00') + star(14, 6, 1.2, '#ffde00') + star(12, 9, 1.2, '#ffde00'),
  BH: '<path fill="#fff" d="M0 0h30v20H0z"/><path fill="#ce1126" d="M8 0h22v20H8l4-2-4-2 4-2-4-2 4-2-4-2 4-2-4-2 4-2z"/>', QA: '<path fill="#fff" d="M0 0h30v20H0z"/><path fill="#8a1538" d="M9 0h21v20H9l4-2-4-2 4-2-4-2 4-2-4-2 4-2-4-2 4-2z"/>',
  SA: '<path fill="#006c35" d="M0 0h30v20H0z"/><path fill="#fff" d="M7 7h16v3H7zM8 13h14v1H8z"/>', AE: h('#00732f', '#fff', '#111') + '<path fill="#f00" d="M0 0h8v20H0z"/>', HU: h('#ce2939', '#fff', '#477050'), MC: h('#ce1126', '#fff'),
  AZ: h('#00b5e2', '#ef3340', '#509e2f') + '<circle fill="#fff" cx="14.4" cy="10" r="2.6"/><circle fill="#ef3340" cx="15.4" cy="10" r="2.1"/>', SG: h('#ed2939', '#fff') + '<circle fill="#fff" cx="6.5" cy="5" r="3"/><circle fill="#ed2939" cx="7.8" cy="5" r="2.6"/>',
};
export const flag = (code: string) =>
  art[code]
    ? `<svg class="h-flag" viewBox="0 0 30 20" role="img" aria-label="${names.of(code) ?? code}">${art[code]}</svg>`
    : `<span class="h-flag h-code">${code}</span>`;
const list =
  'AD AE AF AG AL AM AO AR AT AU AZ BA BB BD BE BF BG BH BI BJ BN BO BR BS BT BW BY BZ CA CD CF CG CH CI CL CM CN CO CR CU CV CY CZ DE DJ DK DM DO DZ EC EE EG ER ES ET FI FJ FM FR GA GB GD GE GH GM GN GQ GR GT GW GY HN HR HT HU ID IE IL IN IQ IR IS IT JM JO JP KE KG KH KI KM KN KP KR KW KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MG MH MK ML MM MN MR MT MU MV MW MX MY MZ NA NE NG NI NL NO NP NR NZ OM PA PE PG PH PK PL PS PT PW PY QA RO RS RU RW SA SB SC SD SE SG SI SK SL SM SN SO SR SS ST SV SY SZ TD TG TH TJ TL TM TN TO TR TT TV TW TZ UA UG US UY UZ VA VC VE VN VU WS YE ZA ZM ZW HK PR'.split(
    ' ',
  );
export const countries = list.map((x) => names.of(x)!).sort();
const codes = new Map(list.map((x) => [names.of(x)!, x]));
export const codeOf = (country: string) => codes.get(country) ?? '??';
/** Where each circuit is. */
export const placeOf = (id: string) => (id.startsWith('k') ? { k1: 'IT', k2: 'BE', k3: 'SE', k4: 'IT' }[id]! : id.slice(0, 2).toUpperCase());
