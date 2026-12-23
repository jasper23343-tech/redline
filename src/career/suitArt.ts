import { brands, drawBrand } from './brand';
import { flag } from './hub/flags';
import { people } from './data';
import { teamOf } from './state';

type Pen = CanvasRenderingContext2D;
export type Wearer = { tier: number; team: number; name: string; number: number };
/** Plain parts that go with the printed suit. */
export type Outfit = { cloth: string; boots: string; crown: string; brim: string };

export const inkOn = (hex: string) => { const [r, g, b] = hex.slice(1).match(/../g)!.map((x) => parseInt(x, 16)); return r * 0.3 + g * 0.59 + b * 0.11 > 140 ? '#11141a' : '#fafafa'; };
const white = '#f4f4f2', black = '#121318';

/** Lettering colour of marks that have no logo file. */
const plain: Record<string, string> = { 'Red Bull': '#e8273a' };
const surname = (name: string) => { const w = name.trim().replace(/ jr\.?$/i, '').split(' '), at = w.findIndex((x, i) => i && /^(van|von|der|de|del|di|da|al)$/i.test(x)); return (at > 0 && at < w.length - 1 ? w.slice(at) : w.slice(-1)).join(' ').toUpperCase(); };

// ---------------------------------------------------------------- the sheet
/**
 * The cloth pattern: torso, two sleeves, two legs and the small parts, 2048 square.
 * Shapes are drawn once per half and mirrored: `x` runs from the zip (0) to the spine (700), `a` from the outside of a limb to its front (+) or back (-).
 */
function sheet(p: Pen, who: Wearer) {
  const team = teamOf(who.tier, who.team), last = surname(who.name);
  const part = (x: number, y: number, w: number, h: number, draw: () => void) => { p.save(); p.beginPath(); p.rect(x, y, w, h); p.clip(); draw(); p.restore(); };
  const half = (x: number, s: number, draw: () => void) => { p.save(); p.translate(x, 0); p.scale(s, 1); draw(); p.restore(); };
  const stamp = (name: string, x: number, y: number, w: number, h: number, ink?: string, turn = 0, wide = 1) => {
    p.save(); p.translate(x, y); p.scale(wide, 1); p.rotate(turn); drawBrand(p, name, 0, 0, w, h, ink ?? (brands[name]?.file ? undefined : plain[name])); p.restore();
  };
  const k = {
    p, who, team, last,
    /** height above the floor to rows of the sheet: torso and legs */
    Y: (m: number) => (1.54 - m) * 1400,
    L: (m: number) => 940 + (1.04 - m) * 687.5,
    box: (c: string, x: number, y: number, w: number, h: number) => { p.fillStyle = c; p.fillRect(x, y, w, h); },
    poly: (c: string, ...v: number[]) => { p.fillStyle = c; p.beginPath(); for (let i = 0; i < v.length; i += 2) p.lineTo(v[i], v[i + 1]); p.fill(); },
    line: (c: string, w: number, ...v: number[]) => { p.strokeStyle = c; p.lineWidth = w; p.lineJoin = 'round'; p.beginPath(); for (let i = 0; i < v.length; i += 2) p.lineTo(v[i], v[i + 1]); p.stroke(); },
    /** `s` is 1 on the driver's left */
    torso: (draw: (s: number) => void) => part(0, 0, 1440, 900, () => { for (const s of [1, -1]) half(700, s, () => part(0, 0, 740, 900, () => draw(s))); }),
    arms: (draw: (s: number) => void) => [1, -1].forEach((s) => { const x = s > 0 ? 0 : 640; part(x - 25, 930, 640, 830, () => half(x + 295, -s, () => { p.translate(0, 940); draw(s); })); }),
    legs: (draw: (s: number) => void) => [1, -1].forEach((s) => { const x = s > 0 ? 1280 : 1664; part(x - 12, 930, 364, 690, () => half(x + 170, -s, () => draw(s))); }),
    /** a logo on the front, `x` from the zip towards the driver's left */
    chest: (name: string, x: number, m: number, w: number, h: number, ink?: string) => {
      // the sleeve seam runs 190 out from the zip, so side marks stay inside it
      const wide = Math.min(w, h * (brands[name]?.aspect ?? 4)), most = Math.min(wide, 158), side = Math.abs(x) > 60 ? Math.sign(x) * Math.min(Math.abs(x), 188 - most / 2) : x;
      stamp(name, 700 + side, (1.54 - m) * 1400, side === x ? w : most, h, ink);
    },
    back: (name: string, m: number, w: number, h: number, ink?: string) => { part(0, 0, 1440, 900, () => { for (const x of [0, 1400]) stamp(name, x, (1.54 - m) * 1400, w, h, ink); }); },
    name: (s: string, m: number, size: number, c: string, most: number, face?: string) => { part(0, 0, 1440, 900, () => { for (const x of [0, 1400]) k.text(s, x, (1.54 - m) * 1400, size, c, most, face); }); },
    /** down the outside of both sleeves, one under the other */
    stack: (names: string[], y: number, ink?: string, step = 58, a = 34, w = 150) => [1, -1].forEach((s) => names.forEach((n, i) => stamp(n, (s > 0 ? 295 : 935) - s * a, 940 + y + i * step, w, step * 0.62, ink, 0, 1.3))),
    /** along both forearms */
    fore: (name: string, ink?: string, a = 0, y = 600, w = 230, h = 44) => [1, -1].forEach((s) => stamp(name, (s > 0 ? 295 : 935) - s * a, 940 + y, w, h, ink, -s * Math.PI / 2, 1.7)),
    /** along the outside of the leg; `only` picks one side */
    thigh: (name: string, m: number, w: number, h: number, ink?: string, a = 0, only = 0) => [1, -1].forEach((s) => { if (!only || only === s) stamp(name, (s > 0 ? 1450 : 1834) - s * a, 940 + (1.04 - m) * 687.5, w, h, ink, -s * Math.PI / 2, 1.1); }),
    text: (s: string, x: number, y: number, size: number, c: string, most: number, face = '800', align: CanvasTextAlign = 'center') => {
      p.fillStyle = c; p.textAlign = align; p.textBaseline = 'middle'; p.font = `${face} ${size}px "Saira Variable", Arial`; p.fillText(s, x, y, most);
    },
    /** flag and name above the belt on the driver's left */
    tag: (c: string, number = false, x = 800) => {
      const nation = people.find((q) => q.driver.name === who.name)?.driver.nation;
      if (nation) banner(p, nation, x - 74, 645, 36, 24);
      k.text(last, x - (nation ? 28 : 74), 658, 30, c, 150, '700', 'left');
      if (number) k.text(String(who.number), 1200 - x, 652, 60, c, 110, 'italic 900');
    },
    /** belt, collar, throat flap, shoulder loops and cuffs */
    small: (belt: string, collar: string, flap: string, loops: string, cuffs: string, on?: string, ink?: string) => {
      k.box(belt, 1462, 0, 586, 66); k.box('rgba(0,0,0,.22)', 1462, 3, 586, 3); k.box('rgba(0,0,0,.22)', 1462, 56, 586, 3);
      k.box(collar, 1462, 66, 586, 80); k.box(flap, 1462, 146, 280, 112); k.box(loops, 1752, 146, 112, 112); k.box(cuffs, 1864, 146, 184, 112);
      if (on) { stamp(on, 1600, 200, 170, 50, ink); for (const x of [1500, 1960]) stamp(on, x, 104, 100, 34, ink); }
    },
    /** outline on the shoulder loops */
    loop: (c: string) => { p.strokeStyle = c; p.lineWidth = 9; p.strokeRect(1772, 162, 76, 76); },
    /** below the belt the torso piece carries on with whatever the legs show */
    hips: () => {
      for (const [from, wide, to, over] of [[1717, 29, 0, 140], [1746, 88, 140, 210], [1834, 148, 350, 350], [1302, 148, 700, 350], [1450, 88, 1050, 210], [1538, 29, 1260, 140]]) p.drawImage(p.canvas, from, 962, wide, 90, to, 748, over, 184);
      // small mips must not mix the sleeves with what lies above them
      p.drawImage(p.canvas, 0, 942, 1256, 3, 0, 932, 1256, 11);
    },
    seams: () => {
      k.box('rgba(0,0,0,.3)', 697, 60, 6, 740); k.box('rgba(255,255,255,.1)', 686, 60, 2, 740); k.box('rgba(255,255,255,.1)', 712, 60, 2, 740);
      k.torso(() => { k.box('rgba(0,0,0,.16)', 0, 632, 700, 2.5); k.line('rgba(0,0,0,.16)', 2.5, 292, 0, 300, 330, 268, 632); });
      k.arms(() => { k.box('rgba(0,0,0,.14)', -320, 428, 640, 2.5); k.box('rgba(0,0,0,.2)', -320, 772, 640, 3); });
    },
  };
  return k;
}
type Kit = ReturnType<typeof sheet>;
/** A drawn flag from the menus, on cloth. */
function banner(p: Pen, code: string, x: number, y: number, w: number, h: number) {
  const art = flag(code);
  if (!art.startsWith('<svg')) return;
  p.save(); p.beginPath(); p.rect(x, y, w, h); p.clip(); p.translate(x, y); p.scale(w / 30, h / 20);
  for (const [, kind, text] of art.matchAll(/<(path|circle) ([^>]*)>/g)) {
    const of = (n: string) => new RegExp(`(?:^| )${n}="([^"]*)"`).exec(text)?.[1], shape = new Path2D(of('d'));
    if (kind === 'circle') shape.arc(+of('cx')!, +of('cy')!, +of('r')!, 0, 7);
    const fill = of('fill'), stroke = of('stroke');
    if (fill) { p.fillStyle = fill; p.fill(shape); }
    if (stroke) { p.strokeStyle = stroke; p.lineWidth = +of('stroke-width')!; p.stroke(shape); }
  }
  p.restore();
}
/** Three parallel bars. */
const bars = (k: Kit, c: string, x: number, y: number, w: number, h: number, lean = 0) => { for (let i = 0; i < 3; i++) k.poly(c, x + i * w * 1.7, y, x + w + i * w * 1.7, y, x + w + i * w * 1.7 + lean, y + h, x + i * w * 1.7 + lean, y + h); };

// ---------------------------------------------------------------- Formula 1, from the 2026 team portraits
type Design = Outfit & { draw: (k: Kit) => void };
const f1: Record<string, Design> = {
  FERRARI: { cloth: '#d9141f', boots: '#c4121c', crown: '#d3121e', brim: '#d3121e', draw: (k) => {
    const { box, poly, line, Y, L } = k, red = '#d9141f';
    box(red, 0, 0, 2048, 2048);
    k.torso(() => {
      poly(white, 96, 0, 740, 0, 740, Y(1.425), 520, Y(1.415), 352, Y(1.37), 190, Y(1.45));
      line(white, 5, 84, 0, 178, Y(1.437), 340, Y(1.355));
      poly(white, 330, Y(1.33), 420, Y(1.33), 450, 760, 330, 760);
      line(white, 6, 310, Y(1.35), 296, 760); line(white, 6, 440, Y(1.35), 482, 760);
    });
    k.arms(() => { box(white, -320, 728, 640, 26); line(white, 6, 120, 0, 150, 300, 110, 728); poly(white, -170, 0, 90, 0, 50, 44, -130, 44); });
    k.legs(() => { box(white, -52, 900, 64, 760); for (const a of [-68, 28]) line(white, 5, a, 900, a, 1700); });
    k.small(red, white, white, white, red, 'IBM', '#1f4fa0'); k.loop(black);
    const disc = (x: number, m: number, r: number) => { k.p.fillStyle = white; k.p.beginPath(); k.p.arc(700 + x, Y(m), r, 0, 7); k.p.fill(); k.p.fillStyle = '#1b52c4'; k.p.beginPath(); k.p.arc(700 + x, Y(m), r * 0.93, 0, 7); k.p.fill(); k.chest('HP', x, m, r * 1.3, r * 1.3, white); };
    disc(-146, 1.402, 40); k.p.fillStyle = '#ffd21f'; k.p.fillRect(816, 160, 64, 78); k.chest('Scuderia Ferrari', 148, 1.398, 56, 68, black);
    k.chest('Shell', -170, 1.318, 104, 84); k.chest('UniCredit', 165, 1.335, 170, 48, white); k.chest('CEVA Logistics', 165, 1.272, 160, 44, white);
    disc(0, 1.185, 104);
    k.stack(['UniCredit', 'IBM', 'Bitdefender', 'CEVA Logistics', 'Ray-Ban'], 120, white); k.fore('Richard Mille', white, 60);
    k.back('HP', 1.36, 150, 130, white); k.back('Ferrari', 1.22, 300, 70, white); k.tag(white);
    k.thigh('Shell', 0.42, 80, 60, undefined, 70);
  } },
  McLAREN: { cloth: '#ff8a14', boots: '#15161a', crown: '#ff8000', brim: '#15161a', draw: (k) => {
    const { box, poly, line, Y } = k, papaya = '#ff8a14';
    box(papaya, 0, 0, 2048, 2048);
    k.torso(() => { poly(black, 0, 0, 740, 0, 740, Y(1.395), 520, Y(1.385), 330, Y(1.35), 236, Y(1.43), 60, Y(1.425), 0, Y(1.40)); poly('#1d5a66', 352, Y(1.31), 420, Y(1.31), 470, 760, 380, 760); poly(black, 416, Y(1.31), 560, Y(1.24), 740, 760, 462, 760); });
    k.arms(() => { poly('#1d5a66', -300, 420, -170, 520, -120, 812, -320, 812); poly('#1d5a66', 320, 420, 200, 560, 150, 812, 320, 812); box('#1d5a66', -320, 752, 640, 70); });
    k.legs(() => { box(black, -180, 900, 128, 760); poly(black, 180, 1000, 130, 1180, 112, 1640, 180, 1640); line('rgba(0,0,0,.3)', 3, -50, 900, -50, 1700); });
    k.small(papaya, black, black, black, '#1d5a66', 'Monster Energy', white); k.loop(papaya);
    k.chest('McLaren', 150, 1.42, 150, 26, papaya); k.chest('Android', -150, 1.42, 130, 30, white);
    box(black, 512, Y(1.375), 112, 76); k.chest('Mastercard', -132, 1.348, 100, 60); box('#0f8ad1', 764, Y(1.375), 124, 76); k.chest('Cisco', 126, 1.348, 104, 56, white);
    box('#241c4d', 512, Y(1.313), 112, 70); k.chest('DP World', -132, 1.288, 92, 56, white); k.chest('Google Gemini', 154, 1.294, 160, 52, black);
    box('#0f7cc2', 484, Y(1.258), 432, 68); k.chest('Dell Technologies', 0, 1.234, 390, 46, white);
    k.chest('OKX', 0, 1.15, 250, 120, black);
    [1, -1].forEach((s) => ['Google Chrome', 'Airwallex', 'Dropbox', 'Dell', 'Cisco'].forEach((n, i) => { const x = (s > 0 ? 295 : 935) - s * 34; box(i % 2 ? '#0f8ad1' : black, x - 100, 1040 + i * 62, 200, 54); }));
    k.stack(['Google Chrome', 'Airwallex', 'Dropbox', 'Dell', 'Cisco'], 127, white, 62); k.fore('OKX', black, 20, 610, 120, 90);
    k.back('Mastercard', 1.37, 190, 90); k.back('McLaren', 1.27, 380, 44, black); k.back('Google Gemini', 1.2, 170, 44, black); k.tag(black);
    k.thigh('McLaren', 0.7, 230, 30, black, 20, 1);
  } },
  MERCEDES: { cloth: '#15171b', boots: '#2b37a6', crown: '#101216', brim: '#101216', draw: (k) => {
    const { box, line, poly, p, Y } = k, teal = '#00b8ac', silver = '#c9ced2';
    box('#15171b', 0, 0, 2048, 2048);
    k.torso(() => { line(teal, 9, 128, 0, 176, Y(1.45), 268, Y(1.41), 300, Y(1.33), 296, Y(1.3)); bars(k, white, 400, 0, 20, 190, 40); });
    k.arms(() => { bars(k, white, -52, 0, 22, 76); line(teal, 7, -320, 470, 0, 510, 320, 470); poly('#33373d', -320, 478, 0, 518, 320, 478, 320, 790, -320, 790); });
    k.legs(() => {
      // hexagons that close up towards the knee
      for (let i = 0, y = 965; y < 1330; i++, y += 15.6) for (let j = -3; j < 4; j++) {
        const f = (y - 965) / 365, a = j * 18 + (i & 1 ? 9 : 0) - 6, r = 4 + 6.6 * Math.min(1, f * 1.5);
        if (Math.abs(a + 6) > 60 || ((i * 7 + j * 13) & 7) > 1 + f * 12) continue;
        p.beginPath(); for (let c = 0; c < 6; c++) p.lineTo(a + r * Math.sin(c * 1.0472), y + r * Math.cos(c * 1.0472)); p.closePath();
        p.strokeStyle = p.fillStyle = teal; p.lineWidth = 2.4; if (f > 0.25) p.fill(); else p.stroke();
      }
      poly(teal, -62, 1310, 52, 1310, 52, 1350, -5, 1386, -62, 1350);
      bars(k, white, -46, 1408, 18, 220);
    });
    k.small('#15171b', '#15171b', '#15171b', '#e9ebec', '#33373d', 'TeamViewer', white); bars(k, '#15171b', 1770, 146, 14, 112);
    k.chest('Mercedes star', -172, 1.405, 64, 64, silver); k.chest('Petronas', 172, 1.398, 74, 82, teal);
    k.chest('UBS', -165, 1.336, 90, 34, white); k.chest('INEOS', 165, 1.336, 130, 30, white); k.chest('CrowdStrike', -165, 1.293, 140, 30, white); k.chest('Snapdragon', 165, 1.293, 140, 30, white);
    k.text('PETRONAS', 700, Y(1.225), 74, white, 400, '800'); box(teal, 530, Y(1.186), 340, 5); k.chest('Microsoft', 0, 1.135, 290, 56, white);
    bars(k, white, 800, Y(1.077) - 14, 11, 26, 0);
    k.stack(['Petronas'], 130, teal, 110); k.stack(['CrowdStrike', 'IWC Schaffhausen', 'TeamViewer', 'Snapdragon'], 226, white);
    k.back('Mercedes star', 1.375, 110, 110, silver); k.name('PETRONAS', 1.27, 74, white, 400);
    k.back('INEOS', 1.18, 220, 50, white); k.back('Microsoft', 1.12, 240, 44, white); k.tag(white, false, 560);
  } },
  'RED BULL': { cloth: '#171f3a', boots: '#141a30', crown: '#17203f', brim: '#17203f', draw: (k) => {
    const { box, poly, Y } = k, navy = '#171f3a', royal = '#1c41b4';
    box(navy, 0, 0, 2048, 2048);
    k.torso(() => poly(royal, 350, Y(1.31), 500, Y(1.31), 610, 760, 318, 760));
    k.arms(() => { poly('#ffc906', -130, 690, 40, 640, 120, 700, 120, 772, -130, 772); });
    k.legs(() => box(royal, -110, 900, 124, 760));
    k.small(navy, navy, navy, navy, navy, 'Red Bull');
    k.chest('TAG Heuer', -166, 1.408, 84, 62); k.chest('Visa', 166, 1.418, 110, 38, white); k.chest('Mobil 1', -166, 1.346, 130, 36, white); k.chest('Ford', 166, 1.36, 130, 54); k.chest('1Password', 166, 1.31, 130, 30, white); k.chest('AT&T', -166, 1.302, 120, 36, white);
    k.chest('Oracle', 0, 1.255, 420, 60, white); k.chest('Red Bull', 0, 1.158, 380, 172);
    k.stack(['Visa', 'AT&T', 'ROKT', 'Ford', 'Mobil 1'], 110, white, 62); k.fore('Red Bull', undefined, 0, 700, 130, 80);
    k.back('Red Bull', 1.35, 360, 160); k.back('Oracle', 1.215, 400, 56, white); k.back('Ford', 1.13, 150, 60); k.tag(white);
    k.thigh('Oracle', 0.7, 190, 30, white, -44, 1); k.thigh('Red Bull', 0.5, 60, 40, undefined, 78, 1);
  } },
  'ASTON MARTIN': { cloth: '#056a5c', boots: '#15191b', crown: '#04574c', brim: '#04574c', draw: (k) => {
    const { box, poly, line, Y } = k, green = '#056a5c', lime = '#c8f528';
    box(green, 0, 0, 2048, 2048);
    k.torso(() => { poly(black, 352, Y(1.34), 440, Y(1.3), 578, 760, 270, 760, 300, Y(1.1)); line(lime, 8, 356, Y(1.42), 350, Y(1.32), 300, Y(1.1), 266, 760); line(lime, 6, 442, Y(1.3), 582, 760); line(lime, 6, 250, 0, 330, Y(1.42), 356, Y(1.38)); });
    k.arms(() => { line(lime, 7, -90, 0, 10, 26, 110, 0); });
    k.legs(() => { poly(black, -96, 900, 34, 900, 20, 1240, -24, 1640, -96, 1640); line(lime, 7, 36, 900, 22, 1240, -22, 1640); line(lime, 6, -98, 900, -98, 1640); });
    k.small(green, black, black, green, green, 'aramco', white); k.loop(lime);
    k.chest('Aston Martin', 162, 1.408, 180, 60, white); k.chest('Maaden', -166, 1.4, 130, 44, white);
    k.chest('Cognizant', -166, 1.352, 140, 32, white); k.chest('Honda', 166, 1.352, 130, 36, white); k.chest('BOSS', -166, 1.31, 100, 36, white); k.chest('Valvoline', 166, 1.31, 150, 34, white);
    k.chest('aramco', 0, 1.225, 430, 92, white); k.chest('JCB', -166, 1.155, 90, 36, white);
    k.stack(['ServiceNow', 'Coinbase', 'Cognizant', 'Valvoline', 'Pirelli'], 120, white); k.fore('aramco', white, 20);
    k.back('aramco', 1.36, 400, 84, white); k.back('Honda', 1.255, 210, 54, white); k.back('Aston Martin', 1.165, 320, 70, white); k.tag(white);
    k.thigh('ASTON MARTIN', 0.6, 320, 44, white, 76);
  } },
  ALPINE: { cloth: '#f07fb9', boots: '#1b2140', crown: '#f07fb9', brim: '#1b2140', draw: (k) => {
    const { box, poly, line, Y } = k, pink = '#f589c2', navy = '#1a2140', blue = '#1f8fe6';
    box(navy, 0, 0, 2048, 2048);
    k.torso((s) => { poly(pink, 0, 0, 740, 0, 740, Y(1.18), 420, Y(1.2), 330, Y(1.17), s > 0 ? 170 : 330, Y(1.068), 0, Y(1.068)); });
    k.arms(() => { line(white, 7, -100, 0, 0, 40, 100, 0); });
    k.legs(() => { for (let i = 0; i < 6; i++) poly(i < 2 ? blue : pink, 60, 1250 + i * 34, -90, 1300 + i * 34, -90, 1322 + i * 34, 60, 1272 + i * 34); poly(pink, 60, 1452, -90, 1502, -90, 1660, 60, 1660); });
    k.small(navy, navy, navy, pink, navy, 'BWT', pink); k.loop(navy);
    k.chest('MSC Cruises', -160, 1.372, 120, 46, navy); k.chest('Alpine', 160, 1.42, 170, 44, navy); k.chest('BWT', 160, 1.375, 100, 36, navy); k.chest('H. Moser & Cie.', 160, 1.335, 160, 32, navy); k.chest('Mercado Libre', -160, 1.325, 130, 32, navy);
    k.chest('BWT', 0, 1.262, 420, 130, navy); k.chest('Eni', 0, 1.145, 260, 130, navy);
    k.stack(['BWT'], 118, pink, 80); k.stack(['MSC Cruises', 'Delphi', 'Avature', 'Pirelli'], 190, white, 62); k.fore('BWT', pink, 20, 610, 180, 70);
    k.back('BWT', 1.36, 380, 130, navy); k.back('Alpine', 1.24, 280, 60, navy); k.tag(white, false, 640);
    k.thigh('BWT', 0.76, 120, 40, pink, 30, 1);
  } },
  WILLIAMS: { cloth: '#f1f3f7', boots: '#e9ebef', crown: '#0f2a78', brim: '#1c7fe6', draw: (k) => {
    const { box, poly, Y } = k, body = '#f1f3f7', blue = '#1d78e2', navy = '#12235c';
    box(body, 0, 0, 2048, 2048);
    k.torso(() => { poly(blue, 300, Y(1.31), 420, Y(1.27), 458, 760, 302, 760, 286, Y(1.15)); });
    k.arms(() => { poly(navy, -110, 500, 90, 540, 90, 756, -110, 756); });
    k.legs(() => box(blue, -46, 900, 66, 760));
    k.small(body, body, body, body, body, 'Gulf'); k.loop(blue);
    k.chest('Komatsu', -166, 1.41, 140, 34, '#1a2f8a'); k.chest('Williams', 166, 1.41, 150, 48, navy); k.chest('Kraken', -166, 1.362, 120, 32, navy); k.chest('Duracell', 166, 1.362, 130, 32, navy); k.chest('Keeper', -166, 1.32, 110, 30, navy); k.chest('Myprotein', 166, 1.32, 130, 30, navy);
    k.chest('Barclays', 0, 1.252, 330, 64, '#18a7e4'); k.chest('Atlassian', 0, 1.155, 400, 62, '#1868db');
    k.stack(['Kraken', 'Keeper', 'Duracell', 'Myprotein', 'Pirelli'], 110, navy, 62); k.fore('Komatsu', white, -10, 640, 180, 48);
    k.back('Atlassian', 1.36, 400, 62, '#1868db'); k.back('Barclays', 1.265, 320, 60, '#18a7e4'); k.back('Williams', 1.165, 260, 80, navy); k.tag(navy);
    
  } },
  'RACING BULLS': { cloth: '#f3f4f6', boots: '#eceef0', crown: '#f3f4f6', brim: '#1746b4', draw: (k) => {
    const { box, poly, line, Y } = k, body = '#f3f4f6', blue = '#1c4fbd', navy = '#142556', green = '#35c14a';
    box(body, 0, 0, 2048, 2048);
    k.torso(() => {
      poly(blue, 120, 0, 740, 0, 740, Y(1.40), 440, Y(1.36), 320, Y(1.33), 250, Y(1.44)); line(green, 6, 108, 0, 242, Y(1.427), 306, Y(1.32));
      poly(blue, 306, Y(1.33), 372, Y(1.33), 352, Y(1.16), 366, 760, 300, 760, 288, Y(1.16)); poly(navy, 372, Y(1.33), 410, Y(1.33), 392, Y(1.16), 404, 760, 366, 760, 352, Y(1.16)); line(green, 6, 414, Y(1.33), 396, Y(1.16), 408, 900);
    });
    k.arms(() => { poly(blue, -320, 0, 320, 0, 320, 250, 130, 330, -40, 520, -320, 400); line(green, 6, 320, 258, 134, 340, -40, 534, -320, 412); poly('#ffc62a', -320, 690, 0, 640, 320, 700, 320, 772, -320, 772); });
    k.legs(() => { poly(blue, 70, 1250, -80, 1290, -80, 1340, -20, 1400, -30, 1660, 20, 1660, 20, 1380, 70, 1330); poly(navy, -80, 1340, -20, 1400, -30, 1660, -56, 1660, -46, 1410, -80, 1368); line(green, 5, -84, 1378, -52, 1414, -62, 1660); });
    k.small(body, body, body, blue, '#ffc62a', 'Visa', '#1a3fae'); k.loop(white);
    k.chest('Ford', -166, 1.4, 100, 46, '#1a3fae'); k.chest('Visa', 166, 1.4, 110, 38, blue); k.chest('TUDOR', -166, 1.35, 90, 40, navy); k.chest('HUGO', 166, 1.345, 120, 34, '#d3202f'); k.chest('Mobil 1', -166, 1.302, 120, 34, '#1a3fae'); k.chest('ThreatLocker', 166, 1.302, 140, 30, navy);
    k.chest('Visa', 0, 1.248, 250, 84, '#1a3fae'); k.chest('Cash App', 0, 1.18, 230, 44, black); k.chest('Red Bull', 0, 1.112, 230, 96);
    k.stack(['Cash App', 'Pirelli', 'Mobil 1', 'ThreatLocker'], 110, white); k.fore('Red Bull', undefined, 0, 690, 130, 90);
    k.back('Visa', 1.33, 250, 84, '#1a3fae'); k.back('Red Bull', 1.235, 270, 120); k.back('Cash App', 1.15, 230, 48, black); k.tag(navy, false, 780);
    k.thigh('HUGO', 0.74, 200, 50, '#c81e2e', 62, 1);
  } },
  HAAS: { cloth: '#1d1e23', boots: '#17181c', crown: '#17181c', brim: '#d9202c', draw: (k) => {
    const { box, poly, line, Y } = k, dark = '#1d1e23', red = '#e0242f';
    box(dark, 0, 0, 2048, 2048);
    k.torso(() => { poly(white, 310, Y(1.27), 440, Y(1.3), 548, 760, 246, 760, 300, Y(1.14)); line(red, 8, 306, Y(1.28), 296, Y(1.14), 240, 760); line(red, 6, 444, Y(1.3), 556, 760); poly(red, 130, 0, 330, 0, 330, 60, 170, 60); });
    k.arms(() => { box(white, -320, 0, 640, 772); poly(red, 320, 330, 210, 420, 150, 772, 320, 772); poly(red, -320, 330, -230, 420, -180, 772, -320, 772); line(dark, 6, 206, 420, 146, 772); });
    k.legs(() => { poly(white, -84, 900, 44, 900, 44, 1340, 66, 1380, 66, 1660, -84, 1660); line(red, 7, 48, 900, 48, 1340, 70, 1380, 70, 1660); line(red, 6, -88, 900, -88, 1660); poly(red, 66, 1440, -50, 1500, -50, 1560, 66, 1500); });
    k.small(dark, white, white, red, dark, 'Haas Automation', red); k.loop(white);
    k.chest('TOYOTA GAZOO Racing', 0, 1.33, 330, 80); k.chest('Castore', -160, 1.415, 110, 40, white); k.chest('FIX Network', 160, 1.415, 130, 36, white);
    box(red, 604, Y(1.252), 192, 200); k.chest('Haas', 0, 1.18, 170, 150, white);
    k.stack(['Haas', 'TOYOTA GAZOO Racing', 'CommScope', 'Zoomex', 'Orion180'], 116, '#16171b', 62); k.fore('TOYOTA GAZOO Racing', undefined, -20, 620, 200, 60);
    k.back('TOYOTA GAZOO Racing', 1.35, 340, 86); k.back('Haas', 1.235, 260, 110, white); k.back('Zoomex', 1.14, 210, 40, white); k.tag(white, true);
    for (const v of [1, -1]) { k.p.save(); k.p.translate((v > 0 ? 1450 : 1834) + v * 18, 1168); k.p.rotate(-v * Math.PI / 2); k.text('HAAS', 0, 0, 84, '#16171b', 230, 'italic 900'); k.p.restore(); }
  } },
  AUDI: { cloth: '#1a1b1f', boots: '#4a4552', crown: '#17181b', brim: '#17181b', draw: (k) => {
    const { box, poly, Y } = k, dark = '#1a1b1f', grey = '#5c6164', red = '#d6283a', silver = '#8d9195';
    box(dark, 0, 0, 2048, 2048); box(grey, 1268, 900, 780, 760);
    k.torso(() => { box(grey, 0, Y(1.068), 740, 260); poly(red, 318, Y(1.31), 408, Y(1.33), 408, Y(1.068), 300, Y(1.068), 306, Y(1.2)); bars(k, silver, 420, 0, 18, 150, 30); });
    k.arms(() => { bars(k, silver, -50, 0, 20, 70); bars(k, silver, -46, 440, 18, 330); });
    k.legs(() => { box(red, -200, 1208, 400, 58); bars(k, silver, -56, 1400, 18, 260); });
    k.small(grey, dark, dark, silver, dark, 'Gillette', silver); bars(k, dark, 1770, 146, 14, 112);
    k.chest('Revolut', -160, 1.405, 140, 38, white); k.chest('Audi', 164, 1.405, 150, 54, white); k.chest('Visit Qatar', -160, 1.35, 110, 46, white); k.chest('bp', 164, 1.35, 90, 48, white);
    k.chest('Audi', 0, 1.255, 270, 96, '#ff5563'); k.chest('Revolut', 0, 1.15, 330, 70, white);
    k.stack(['Audi', 'Revolut', 'Castrol', 'Nexo', 'NinjaOne'], 104, white, 62);
    k.back('Audi', 1.36, 300, 104, white); k.back('Revolut', 1.245, 330, 70, white); k.back('Castrol', 1.155, 200, 50, white); k.tag(white);
    [1, -1].forEach((s) => k.text(k.last.slice(0, 3), (s > 0 ? 1450 : 1834) - s * 60, 1238, 50, dark, 120, '900'));
  } },
  CADILLAC: { cloth: '#17181c', boots: '#141519', crown: '#111216', brim: '#111216', draw: (k) => {
    const { box, poly, line, Y } = k, dark = '#17181c', pale = '#ecebe6';
    box(dark, 0, 0, 2048, 2048);
    k.torso(() => { poly(pale, 392, Y(1.33), 470, Y(1.33), 440, Y(1.1), 380, Y(1.1)); });
    k.arms((s) => { if (s < 0) poly(pale, 320, 60, 60, 160, 10, 420, 40, 772, 320, 772); else poly(pale, 320, 60, 190, 160, 170, 420, 90, 772, 320, 772); for (let i = 0; i < 9 && s < 0; i++) line(dark, 5, 40 + i * 6, 330 + i * 44, 110, 338 + i * 44, 170, 326 + i * 44); });
    // the broken-up crest down the thigh
    k.legs(() => { const n = (v: number) => ((v * 7919) % 97) / 97; for (let i = 0; i < 26; i++) for (let j = 0; j < 4; j++) { const f = i / 26, w = 34 * n(i * 5 + j * 3 + 2) * (1 - f) + 3; if (n(i * 11 + j * 17 + 5) > 0.92 - f * 0.55) continue; poly(pale, -66 + j * 34 + n(i + j) * 8, 968 + i * 19, -66 + j * 34 + w, 966 + i * 19, -62 + j * 34 + w, 985 + i * 19, -62 + j * 34 + n(i + j) * 8, 987 + i * 19); } });
    k.small(dark, dark, dark, dark, dark, 'Cadillac', pale); k.loop(pale); box(pale, 1462, 66, 586, 8);
    k.chest('Cadillac', -160, 1.405, 140, 62, white); k.chest('Tommy Hilfiger', -160, 1.34, 90, 54); k.chest('IFS', 160, 1.405, 90, 44, white); k.chest('General Motors', 160, 1.345, 70, 50, white);
    k.chest('TWG AI', 0, 1.248, 400, 96, white); k.chest('Core Scientific', 0, 1.155, 240, 48, white);
    k.stack(['Claro', 'Tenneco', 'IFS', 'Core Scientific', 'Pirelli'], 110, white, 64);
    k.back('Cadillac', 1.36, 300, 120, white); k.back('TWG AI', 1.245, 340, 70, white); k.back('Claro', 1.15, 190, 48, white); k.tag(white, true);
  } },
};

// ---------------------------------------------------------------- the junior series and karts
/** Body, second colour, lines, then where they go. Colours are off the real 2026 suits where one was found; the rest comes from the team data. */
type Cut = { body: string; side: string; pipe: string; pipe2?: string; sleeves?: string; yoke?: string; legs?: string; boots?: string; style: 'lines' | 'panel' | 'wide'; mark?: string };
const cuts: Record<string, Cut> = {
  TRIDENT: { body: '#eef0f3', side: '#1d47ab', pipe: '#dc2434', sleeves: '#1d47ab', yoke: '#1d47ab', boots: '#1a3f9c', style: 'panel' },
  VAR: { body: '#17181c', side: '#74777b', pipe: '#ff6a21', style: 'lines', mark: '#ff6a21' },
  PREMA: { body: '#d51a2c', side: '#f4f4f0', pipe: '#0c8a4f', sleeves: '#d51a2c', boots: '#c8172a', style: 'panel' },
  DAMS: { body: '#17191d', side: '#17191d', pipe: '#53cfdc', pipe2: '#1c6bb0', style: 'lines' },
  RODIN: { body: '#17181b', side: '#f1f1ef', pipe: '#17181b', style: 'wide' },
  ART: { body: '#16171b', side: '#16171b', pipe: '#e4473f', yoke: '#e4473f', style: 'lines' },
  HITECH: { body: '#f0f1f1', side: '#17181c', pipe: '#e23434', yoke: '#e23434', style: 'panel' },
  MP: { body: '#171c2e', side: '#f1f2f2', pipe: '#ff781b', style: 'panel', mark: '#ff781b' },
  AIX: { body: '#16181b', side: '#3a4154', pipe: '#6fe04b', style: 'wide' },
  CAMPOS: { body: '#171e36', side: '#1f46b8', pipe: '#e8562c', style: 'panel' },
  INVICTA: { body: '#18191c', side: '#f7e11a', pipe: '#f7e11a', yoke: '#f7e11a', style: 'wide', mark: '#f7e11a' },
  'TONY KART': { body: '#f3f1e7', side: '#0a8a4e', pipe: '#db2635', sleeves: '#0a8a4e', yoke: '#0a8a4e', legs: '#0a8a4e', style: 'wide' },
  'BIREL ART': { body: '#f3f2ee', side: '#d5152a', pipe: '#1c1b20', sleeves: '#d5152a', yoke: '#d5152a', legs: '#f3f2ee', style: 'wide' },
  KR: { body: '#163878', side: '#f0f1f5', pipe: '#f9cb21', style: 'panel' },
  CRG: { body: '#19191d', side: '#ff681b', pipe: '#ffd422', sleeves: '#ff681b', yoke: '#19191d', style: 'panel', mark: '#ffd422' },
  SODI: { body: '#202126', side: '#ff751e', pipe: '#f5f4ef', sleeves: '#ff751e', yoke: '#202126', style: 'wide' },
};
export function cutOf(tier: number, i: number): Cut {
  const t = teamOf(tier, i), { suit } = t;
  return cuts[t.mark] ?? { body: suit.body, side: suit.sleeves === suit.body ? suit.trim : suit.sleeves, pipe: suit.trim === suit.body ? t.third : suit.trim, sleeves: suit.sleeves, style: 'panel' };
}
function club(k: Kit) {
  const { box, poly, line, Y, team, who } = k, c = cutOf(who.tier, who.team), body = c.body, arm = c.sleeves ?? body, leg = c.legs ?? body, ink = inkOn(body), pipe2 = c.pipe2 ?? c.pipe;
  const [main, ...rest] = team.sponsors, few = rest.length ? rest : [main], pick = (i: number) => few[i % few.length];
  box(body, 0, 0, 2048, 2048); box(leg, 1268, 900, 780, 760);
  k.torso(() => {
    if (c.yoke) { poly(c.yoke, 110, 0, 740, 0, 740, Y(1.41), 480, Y(1.4), 320, Y(1.36), 200, Y(1.45)); line(c.pipe === c.yoke ? ink : c.pipe, 6, 98, 0, 192, Y(1.44), 316, Y(1.345)); }
    if (c.style === 'lines') { if (c.side !== body) poly(c.side, 380, Y(1.33), 450, Y(1.33), 492, 760, 397, 760); for (const [x, q] of [[317, c.pipe], [360, pipe2]] as const) line(q, 9, x + 20, Y(1.36), x - 8, Y(1.15), x, 760); }
    if (c.style === 'panel') { poly(c.side, 322, Y(1.33), 440, Y(1.33), 534, 760, 326, 760, 304, Y(1.15)); line(c.pipe, 9, 314, Y(1.34), 296, Y(1.15), 316, 760); }
    if (c.style === 'wide') { poly(c.side, 350, Y(1.34), 520, Y(1.34), 587, 760, 184, 760, 296, Y(1.12)); line(c.pipe, 9, 342, Y(1.35), 288, Y(1.12), 170, 760); line(c.pipe, 6, 526, Y(1.34), 590, 760); }
  });
  k.arms(() => {
    if (arm !== body) { box(arm, -320, 0, 640, 830); poly(body, -320, 0, -190, 0, -150, 420, -200, 772, -320, 772); line(c.pipe, 8, -186, 0, -146, 420, -196, 772); }
    else if (c.style === 'wide') { poly(c.side, -320, 120, -190, 200, -160, 520, -200, 772, -320, 772); line(c.pipe, 8, -186, 200, -154, 520, -194, 772); }
    else line(c.pipe, 8, -170, 0, -150, 420, -180, 772);
    if (c.yoke && c.yoke !== arm) { poly(c.yoke, -190, 0, 190, 0, 90, 70, -90, 70); }
    box(c.pipe, -320, 742, 640, 12);
  });
  k.legs(() => {
    if (c.style === 'lines') { if (c.side !== body) box(c.side, -60, 900, 40, 760); line(c.pipe, 6, 14, 900, 14, 1660); line(pipe2, 6, -4, 900, -4, 1660); }
    if (c.style === 'panel') { box(c.side, -78, 900, 88, 760); line(c.pipe, 6, 14, 900, 14, 1660); }
    if (c.style === 'wide') { const q = c.side === leg ? body : c.side; poly(q, -100, 900, 70, 900, 40, 1240, -20, 1420, -100, 1500); line(c.pipe, 7, 76, 900, 46, 1244, -14, 1430, -100, 1512); }
  });
  k.small(body, c.yoke ?? body, body, c.yoke ?? body, arm, team.mark, ink); k.loop(c.pipe);
  k.box(c.yoke ?? body, 1462, 66, 586, 80);
  const mark = c.mark ?? ink;
  k.text(team.mark, 700, Y(1.268), team.mark.length < 5 ? 128 : 92, mark, 420, 'italic 900'); k.chest(main, 0, 1.17, 290, 66, ink);
  k.chest(pick(0), -160, 1.4, 130, 38, ink); k.chest(pick(1), 160, 1.4, 130, 38, ink); k.chest(pick(2), -160, 1.35, 130, 32, ink); k.chest(main, 160, 1.35, 130, 32, ink);
  const on = inkOn(arm); k.stack([team.mark, main, pick(0), pick(1), pick(2)], 120, on); k.fore(team.mark, on, 20, 600, 190, 54);
  k.name(team.mark, 1.355, 96, c.yoke && Y(1.41) > 200 ? inkOn(c.yoke) : ink, 400, 'italic 900'); k.name(k.last, 1.155, 50, ink, 340);
  k.back(main, 1.255, 280, 64, ink); k.tag(ink, true);
  const q = c.style === 'wide' && c.side !== leg ? c.side : leg; k.thigh(team.mark, 0.69, 200, 40, inkOn(q), c.style === 'wide' ? 0 : 60, 1);
}

// ---------------------------------------------------------------- in use
const special = (tier: number, i: number) => (tier === 4 ? f1[teamOf(tier, i).mark] : undefined);
/** Plain colours that go with the suit. */
export function outfit(tier: number, i: number): Outfit {
  const c = special(tier, i); if (c) return c;
  const cut = cutOf(tier, i), side = cut.side === cut.body ? cut.pipe : cut.side;
  return { cloth: cut.body, boots: cut.boots ?? '#17191e', crown: cut.yoke ?? cut.body, brim: side };
}
export function paintSuit(p: Pen, who: Wearer) {
  const k = sheet(p, who);
  (special(who.tier, who.team)?.draw ?? club)(k);
  k.hips();
  k.seams();
}
/** Everything a suit, cap or helmet of this team may show, to load before drawing. */
export function suitBrands(tier: number, i: number): string[] {
  const t = teamOf(tier, i);
  return [...t.sponsors, t.mark, 'Scuderia Ferrari', 'Racing Bulls', 'Visa', 'Audi', 'Haas', 'Cadillac', 'Alpine', 'Williams', 'McLaren', 'Mercedes star', 'Petronas', 'Android', 'Cisco', 'Dell', 'Gemini', 'Chrome', 'Aston Martin'];
}
/** Front of a team cap, 1024 by 512: 42 dots to the centimetre, the brim meets it near y 390. */
export function paintCap(p: Pen, tier: number, i: number) {
  const { crown, brim } = outfit(tier, i), t = teamOf(tier, i), ink = inkOn(crown), own: Record<string, [string, number, string?]> = {
    FERRARI: ['Scuderia Ferrari', 1.3, '#ffd21f'], MERCEDES: ['Mercedes star', 1.4, '#e8ebed'], 'RED BULL': ['Red Bull', 1.5], 'RACING BULLS': ['Racing Bulls', 1.3, '#1746b4'], AUDI: ['Audi', 1.2, white], McLAREN: ['McLaren', 0.9, black], 'ASTON MARTIN': ['Aston Martin', 1.2, white],
  };
  p.fillStyle = crown; p.fillRect(0, 0, 1024, 512);
  if (crown !== brim) { p.fillStyle = brim; p.fillRect(0, 398, 1024, 114); }
  const [name, size, tint] = (tier === 4 && own[t.mark]) || [t.mark, 1, ink];
  drawBrand(p, name, 512, 262, 300, 110 * size, tint);
  for (const x of [212, 812]) drawBrand(p, t.sponsors[0], x, 300, 120, 54, ink);
}
