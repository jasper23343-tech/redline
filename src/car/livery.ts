import { fleet } from './fleet';
import * as THREE from 'three';

/**
 * Race liveries, painted in car space (x right, y up, -z forward, origin on the ground).
 *
 * The colour blocks are a 3D field evaluated in the paint shader, so they run seamlessly over
 * every panel whatever the model's UVs: a slanted "sweep" splits the car into a front and a rear
 * colour with a band and pinstripes between them, halftone dots dissolve out of the band, and the
 * sills, roof and mirror caps take their own colours. Numbers and wordmarks are decals drawn on a
 * canvas atlas and projected flat from the sides (one region per side, so text reads correctly on
 * both), the top, the front and the rear; each projection only shows on surfaces facing it.
 */

export interface Livery {
  layout?: number;
  /**
   * painted livery: public/<image>.webp (4096) and <image>-2k.webp, a full-colour picture of the car in the
   * atlas layout below (right, left, top, front, rear views). It replaces the colour field and the decals once
   * it has loaded. Made with tools/livery (work/liveries/README.md).
   */
  image?: string;
  name: string;
  /** colours, sRGB hex */
  colors: {
    /** rear / upper body */
    base: number;
    /** front of the sweep */
    primary: number;
    /** band between primary and base, halftone dots */
    band: number;
    /** pinstripe on the base side of the band */
    accent: number;
    /** pinstripe on the primary side of the band */
    pin: number;
    /** sills, lower bumpers, roof panel, mirror caps */
    lower: number;
  };
  /** sweep line: s = z + slope * (y - 1) + offset; primary where s < 0 */
  sweep: { slope: number; offset: number; band: number; pin: number; dots: boolean };
  /** tail panel in the primary colour behind t = z + slope * (y - 0.5) = line (edged in accent, band, pin) */
  tail?: { line: number; slope: number };
  /** height of the lower (sill) colour, metres */
  lowerLine: number;
  /** paint the roof panel and mirror caps in the lower colour */
  roof: boolean;
  mirrorCaps: boolean;
  /** base layer metalness under the clearcoat */
  metalness: number;
  race: { number: string; board: number; ink: number; font: string };
  /** wordmarks */
  text: { bonnet: string; door: string; sill: string; quarter: string; fender: string; rear: string; banner: string; bannerSub: string; classTag: string };
}

export const LIVERIES: Record<string, Livery> = {
  redline: {
    name: 'Redline Apex',
    colors: { base: 0xf0f0ec, primary: 0xc90a14, band: 0x0e0f12, accent: 0xffc21f, pin: 0xf0f0ec, lower: 0x0e0f12 },
    sweep: { slope: 2.3, offset: 0.92, band: 0.42, pin: 0.05, dots: true },
    tail: { line: 2.05, slope: 0.55 },
    lowerLine: 0.33,
    roof: true,
    mirrorCaps: true,
    metalness: 0.18,
    race: { number: '27', board: 0xf4f4f1, ink: 0x0e0f12, font: 'italic 700 {px}px "Barlow Semi Condensed", "Arial Narrow", sans-serif' },
    text: {
      bonnet: 'REDLINE', door: 'VANTA LUBRICANTS', sill: 'REDLINE RACING', quarter: 'NORDWERK', fender: 'KESTREL',
      rear: 'REDLINE', banner: 'REDLINE', bannerSub: 'RACING', classTag: 'PRO',
    },
  },
  nightfall: {
    name: 'Nightfall',
    colors: { base: 0x15171b, primary: 0x1d4fd6, band: 0xf2f2ee, accent: 0x39e6ff, pin: 0x15171b, lower: 0x0a0b0d },
    sweep: { slope: 1.6, offset: 0.55, band: 0.3, pin: 0.04, dots: true },
    tail: { line: 2.1, slope: 0.4 },
    lowerLine: 0.3,
    roof: false,
    mirrorCaps: true,
    metalness: 0.4,
    race: { number: '9', board: 0x15171b, ink: 0xf2f2ee, font: 'italic 700 {px}px "Barlow Semi Condensed", "Arial Narrow", sans-serif' },
    text: {
      bonnet: 'NIGHTFALL', door: 'HALCYON', sill: 'NIGHTFALL MOTORSPORT', quarter: 'MERIDIAN', fender: 'KESTREL',
      rear: 'NIGHTFALL', banner: 'NIGHTFALL', bannerSub: '', classTag: 'PRO-AM',
    },
  },
};

/** a team livery on the redline layout: colours, number and wordmarks differ (all names fictional); game/Teams.ts uses it too */
export function team(name: string, colors: Livery['colors'], number: string, words: { brand: string; door: string; quarter: string },
  o: Partial<Pick<Livery, 'sweep' | 'roof' | 'metalness' | 'lowerLine'>> = {}): Livery {
  const base = LIVERIES_BASE;
  return {
    ...base, ...o, name, colors,
    race: { ...base.race, number },
    text: {
      bonnet: words.brand, door: words.door, sill: words.brand + ' RACING', quarter: words.quarter, fender: words.brand,
      rear: words.brand, banner: words.brand, bannerSub: 'RACING', classTag: 'PRO',
    },
  };
}
const LIVERIES_BASE = LIVERIES.redline;

// one per car in cars.ts (the redline car keeps 'redline')
Object.assign(LIVERIES, {
  kestrel: team('Kestrel Works', { base: 0xd8dce0, primary: 0x14171c, band: 0xe0301e, accent: 0xe0301e, pin: 0xd8dce0, lower: 0x14171c },
    '91', { brand: 'KESTREL', door: 'HALCYON OIL', quarter: 'MERIDIAN' }, { metalness: 0.55 }),
  granite: team('Granite Motorsport', { base: 0x2b2f33, primary: 0x00a19b, band: 0xe8e8e4, accent: 0x00a19b, pin: 0xe8e8e4, lower: 0x111315 },
    '4', { brand: 'GRANITE', door: 'VANTA LUBRICANTS', quarter: 'NORDWERK' }, { metalness: 0.5, roof: false }),
  taurox: team('Taurox Squadra', { base: 0x9ac61b, primary: 0x101214, band: 0xf2f2ee, accent: 0xf2c500, pin: 0x101214, lower: 0x101214 },
    '63', { brand: 'TAUROX', door: 'MERIDIAN FUELS', quarter: 'KESTREL' }, { metalness: 0.3 }),
  vortex: team('Vortex Racing', { base: 0xff7a00, primary: 0x1a2a4a, band: 0xf2f2ee, accent: 0x34c0ff, pin: 0x1a2a4a, lower: 0x1a2a4a },
    '59', { brand: 'VORTEX', door: 'HALCYON', quarter: 'VANTA' }, { metalness: 0.2 }),
  sidewinder: team('Sidewinder Racing', { base: 0xf2c500, primary: 0x15171b, band: 0xf2f2ee, accent: 0xc90a14, pin: 0x15171b, lower: 0x15171b },
    '3', { brand: 'SIDEWINDER', door: 'MERIDIAN FUELS', quarter: 'NORDWERK' }, { metalness: 0.25 }),
  nordwerk: team('Nordwerk Team', { base: 0x1f4fa8, primary: 0xf2f2ee, band: 0x0e0f12, accent: 0xd6232f, pin: 0x5bb2ea, lower: 0x0e0f12 },
    '98', { brand: 'NORDWERK', door: 'VANTA LUBRICANTS', quarter: 'KESTREL' }, { metalness: 0.45 }),
  fiamma: team('Fiamma Corse', { base: 0xc8102e, primary: 0x15171b, band: 0xf2c500, accent: 0xf2f2ee, pin: 0x15171b, lower: 0x15171b },
    '51', { brand: 'FIAMMA', door: 'HALCYON OIL', quarter: 'MERIDIAN' }, { metalness: 0.3 }),
} satisfies Record<string, Livery>);

export const DEFAULT_LIVERY = 'redline';

// ------------------------------------------------------------------ atlas layout (shared with the shader)

/** half length, height and half width of the projected volume, metres */
const L = 2.3, HY = 1.3, HX = 1.15;
const A = 2048;
/** the projected volume, for tools/livery */
export const LIVERY_VOLUME = { L, HY, HX } as const;
// rows: right side [0, 512), left side [512, 1024), top [1024, 1792), front | rear [1792, 2048)
type Region = 'right' | 'left' | 'top' | 'front' | 'rear';
const REGION: Record<Region, { x0: number; y0: number; w: number; h: number }> = {
  right: { x0: 0, y0: 0, w: A, h: 512 },
  left: { x0: 0, y0: 512, w: A, h: 512 },
  top: { x0: 0, y0: 1024, w: A, h: 768 },
  front: { x0: 0, y0: 1792, w: A / 2, h: 256 },
  rear: { x0: A / 2, y0: 1792, w: A / 2, h: 256 },
};

/**
 * Car point -> atlas pixel and the pixels per metre along the image axes for each region.
 * Image axes are chosen so text drawn upright reads correctly to someone looking at that face:
 * right side: image right = front; left side: image right = rear; top (seen from the right-hand
 * side): image right = front, image down = +x; front view: image right = -x; rear view: image right = +x.
 */
function toAtlas(r: Region, a: number, b: number): [number, number] {
  const R = REGION[r];
  switch (r) {
    case 'right': return [R.x0 + (L - a) / (2 * L) * R.w, R.y0 + (1 - b / HY) * R.h];          // a = z, b = y
    case 'left': return [R.x0 + (L + a) / (2 * L) * R.w, R.y0 + (1 - b / HY) * R.h];           // a = z, b = y
    case 'top': return [R.x0 + (L - a) / (2 * L) * R.w, R.y0 + (b + HX) / (2 * HX) * R.h];      // a = z, b = x
    case 'front': return [R.x0 + (HX - a) / (2 * HX) * R.w, R.y0 + (1 - b / HY) * R.h];        // a = x, b = y
    case 'rear': return [R.x0 + (a + HX) / (2 * HX) * R.w, R.y0 + (1 - b / HY) * R.h];         // a = x, b = y
  }
}
function pxPerM(r: Region): [number, number] {
  const R = REGION[r];
  if (r === 'right' || r === 'left') return [R.w / (2 * L), R.h / HY];
  if (r === 'top') return [R.w / (2 * L), R.h / (2 * HX)];
  return [R.w / (2 * HX), R.h / HY];
}

const hex = (c: number) => '#' + c.toString(16).padStart(6, '0');

/** draws into a decal frame: origin at the decal centre, units = centimetres, +x image right, +y image down */
function decal(g: CanvasRenderingContext2D, r: Region, a: number, b: number, rot: number, fn: (g: CanvasRenderingContext2D) => void) {
  const [px, py] = toAtlas(r, a, b);
  const [sx, sy] = pxPerM(r);
  g.save();
  g.beginPath();
  const R = REGION[r];
  g.rect(R.x0 + 2, R.y0 + 2, R.w - 4, R.h - 4);
  g.clip();
  g.translate(px, py);
  g.scale(sx / 100, sy / 100);
  g.rotate(rot);
  fn(g);
  g.restore();
}

function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
  g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r);
  g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y);
  g.closePath();
}

/** text fitted to a box (cm), centred */
function fitText(g: CanvasRenderingContext2D, text: string, font: string, h: number, maxW: number, fill: string, skew = 0) {
  if (!text) return;
  g.save();
  g.font = font.replace('{px}', String(h));
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const w = g.measureText(text).width;
  if (w > maxW) g.scale(maxW / w, 1);
  if (skew) g.transform(1, 0, skew, 1, 0, 0);
  g.fillStyle = fill;
  g.fillText(text, 0, h * 0.04);
  g.restore();
}

const WORD = 'normal 800 {px}px "Inter Variable", "Inter", "Arial Black", sans-serif';
const WORD_IT = 'italic 700 {px}px "Barlow Semi Condensed", "Arial Narrow", sans-serif';

function paintAtlas(g: CanvasRenderingContext2D, l: Livery) {
  const c = l.colors;
  const ink = hex(l.race.ink), board = hex(l.race.board);
  g.clearRect(0, 0, A, A);

  const numberBoard = (w: number, h: number, size: number) => (gg: CanvasRenderingContext2D) => {
    roundRect(gg, -w / 2, -h / 2, w, h, 4);
    gg.fillStyle = board; gg.fill();
    gg.lineWidth = 1.2; gg.strokeStyle = ink; gg.stroke();
    fitText(gg, l.race.number, l.race.font, size, w * 0.86, ink);
  };

  if (l.layout && l.layout>=9) {
    const g59=l.layout===9, getspeed=l.layout===10, afc=l.layout===11, vette=l.layout===12, kcmg=l.layout===13;
    const white='#fff', dark='#101217', red='#d61a24', yellow='#ffd200';
    const sls=l.layout===14;
    const words=getspeed||vette?dark:kcmg?'#1557d4':sls?'#1d4fa8':white;
    const plate=(gg:CanvasRenderingContext2D)=>{
      roundRect(gg,-19,-15,38,30,3);
      gg.fillStyle=getspeed?yellow:white;gg.fill();
      gg.lineWidth=1.2;gg.strokeStyle=dark;gg.stroke();
      fitText(gg,l.race.number,l.race.font,25,33,dark);
    };
    for (const side of ['right','left'] as Region[]) {
      decal(g,side,-.43,.62,0,plate);
      decal(g,side,.22,.57,0,gg=>{
        if(afc){
          gg.fillStyle=yellow;gg.beginPath();gg.arc(0,0,14,Math.PI,0);gg.lineTo(14,6);gg.lineTo(-14,6);gg.fill();
          fitText(gg,'Shell',WORD,8,24,red);
        } else if(kcmg){
          fitText(gg,'EVISU',WORD,17,66,red);
        } else {
          fitText(gg,l.text.door,g59||vette||sls?WORD:WORD_IT,g59||sls?17:13,76,g59?white:sls?red:words);
        }
      });
      decal(g,side,-.08,.26,0,gg=>fitText(gg,l.text.sill,WORD_IT,7,96,getspeed||vette?white:afc?yellow:white));
      decal(g,side,1.5,.8,0,gg=>fitText(gg,l.text.quarter,WORD_IT,7,42,g59?'#ff7a1a':words));
      decal(g,side,-1.9,.42,0,gg=>{
        gg.fillStyle=yellow;gg.fillRect(-13,-3.5,26,7);
        fitText(gg,'PIRELLI',WORD_IT,6,24,'#d01324');
      });
    }
    decal(g,'top',-1.7,0,Math.PI/2,gg=>fitText(gg,l.text.bonnet,WORD,16,80,g59?'#ff7a1a':getspeed||vette?dark:afc?yellow:kcmg?'#1557d4':red));
    decal(g,'top',-1.3,.55,Math.PI/2,plate);
    decal(g,'rear',0,.6,0,gg=>fitText(gg,l.text.sill,WORD_IT,8,70,words));
    return;
  }

  if (l.layout && l.layout>=5) {
    const bathurst=l.layout===5, classic=l.layout===6, grasser=l.layout===7, rookie=l.layout===8;
    const white='#fff',dark='#101217',yellow='#ffd628';
    const panel=(ctx:CanvasRenderingContext2D,w:number,h:number,bg:string,label:string,fg:string)=>{
      ctx.fillStyle=bg;ctx.fillRect(-w/2,-h/2,w,h);
      fitText(ctx,label,WORD,h*.88,w*.91,fg);
    };
    const plate=(ctx:CanvasRenderingContext2D)=>{
      panel(ctx,36,29,rookie?yellow:white,l.race.number,dark);
      ctx.translate(0,-19);
      panel(ctx,36,9,bathurst||rookie?dark:white,bathurst?'Meguiar’s':rookie?'SUPER GT':'BLANCPAIN',bathurst?yellow:rookie?'#ff2534':dark);
      ctx.translate(0,38);
      panel(ctx,36,9,rookie?white:dark,rookie?'PONOS':'PRO',rookie?'#ff5812':white);
    };
    for(const side of ['left','right'] as Region[]) {
      decal(g,side,classic?-.51:grasser?-.33:-.43,grasser?.536:.615,0,plate);
      if(bathurst||classic) {
        decal(g,side,classic?.63:-.11,classic?.48:.315,0,gg=>{
          fitText(gg,'Mobil',WORD,14,49,white);
          gg.translate(32,0);panel(gg,13,13,white,'1',dark);
        });
        decal(g,side,1.81,.56,0,gg=>panel(gg,25,7,yellow,'PIRELLI','#e00'));
        if(bathurst) decal(g,side,.92,.91,0,gg=>{
          gg.fillStyle=white;gg.beginPath();gg.arc(0,0,7,0,Math.PI*2);gg.fill();
          fitText(gg,'6',WORD,11,10,'#21731b');
        });
      } else if(grasser) {
        decal(g,side,.166,.56,0,gg=>{
          fitText(gg,'ORANGE1',WORD,12,54,dark);
          gg.translate(0,10);fitText(gg,'ELECTRIC MOTORS',WORD,4,48,dark);
        });
        decal(g,side,1.63,.74,0,gg=>fitText(gg,'brose',WORD,11,41,white));
        decal(g,side,-1.91,.4,0,gg=>fitText(gg,'brose',WORD,9,32,white));
        decal(g,side,-1.93,.55,0,gg=>panel(gg,24,6,yellow,'PIRELLI','#d11'));
        decal(g,side,.16,.27,0,gg=>fitText(gg,'GRASSER RACING TEAM',WORD_IT,7,91,white));
      } else {
        decal(g,side,.195,.623,0,gg=>{
          gg.translate(-12,0);fitText(gg,'ENEOS',WORD,15,53,white);
          gg.translate(40,-2);fitText(gg,'X',WORD_IT,26,22,white);
          gg.translate(0,16);fitText(gg,'PRIME',WORD_IT,8,24,white);
        });
        decal(g,side,-1.89,.39,0,gg=>{
          fitText(gg,'BRIDGESTONE',WORD_IT,6,34,dark);
          gg.translate(0,7);fitText(gg,'AISIN',WORD_IT,6,26,white);
        });
      }
    }
    if(grasser||rookie){
      decal(g,'top',-1.58,0,-Math.PI/2,gg=>fitText(gg,l.text.bonnet,WORD,grasser?11:19,79,grasser?dark:white));
      decal(g,'top',-1.41,.62,Math.PI/2,plate);
    }
    if(grasser) decal(g,'top',.05,0,Math.PI/2,gg=>{
      gg.fillStyle=white;gg.beginPath();gg.arc(0,0,30,0,Math.PI*2);gg.fill();
      fitText(gg,'O1',WORD_IT,42,47,'#f60');
    });
    decal(g,'rear',0,.57,0,gg=>fitText(gg,rookie?'ENEOS':l.text.sill,WORD_IT,8,58,white));
    return;
  }
  if (l.layout) {
    const ford=l.layout===1, grello=l.layout===2, wrt=l.layout===3, audi=l.layout===4;
    const white='#fff', dark='#09101c', red='#ed1532';
    for (const side of ['right','left'] as Region[]) {
      decal(g,side,-.43,.61,0,numberBoard(38,42,27));
      decal(g,side,-.43,.77,0,gg=>fitText(gg,grello?'ADAC':'GT WORLD',WORD,5,31,dark));
      decal(g,side,-.43,.45,0,gg=>fitText(gg,grello?'24h':'ROWE',WORD,5,25,red));
      decal(g,side,.23,.56,0,gg=>{
        fitText(gg,l.text.door,ford||grello?WORD:WORD_IT,grello?26:15,81,grello?dark:white);
        if (ford||audi) {
          gg.translate(0,11);
          fitText(gg,ford?'Allianz Trade':'R A C I N G',WORD,6,66,white);
        }
      });
      decal(g,side,-.10,.25,0,gg=>{
        if(audi){gg.fillStyle=red;gg.fillRect(-22,-5,44,10);}
        fitText(gg,l.text.sill,WORD_IT,8,99,grello?dark:white);
      });
      decal(g,side,-1.92,.41,0,gg=>{
        gg.fillStyle='#ffd520';gg.fillRect(-13,-3.5,26,7);
        fitText(gg,l.text.fender,WORD_IT,6,24,'#d01324');
      });
      decal(g,side,1.54,.82,0,gg=>fitText(gg,l.text.quarter,WORD_IT,7,44,grello?dark:white));
    }
    decal(g,'top',-1.72,0,Math.PI/2,gg=>fitText(gg,l.text.bonnet,WORD,18,84,grello||wrt?dark:audi?red:white));
    if(grello) decal(g,'top',-1.28,0,Math.PI/2,gg=>{
      gg.fillStyle='#ffcd00';gg.beginPath();gg.arc(0,-6,10,0,Math.PI*2);gg.fill();
      gg.translate(0,5);fitText(gg,'Red Bull',WORD,13,60,white);fitText(gg,'Red Bull',WORD,12,58,red);
    });
    if(audi) decal(g,'top',.14,0,Math.PI/2,gg=>{
      gg.strokeStyle=white;gg.lineWidth=1.4;
      for(let i=0;i<4;i++){gg.beginPath();gg.arc((i-1.5)*13,0,9,0,2*Math.PI);gg.stroke();}
    });
    decal(g,'rear',0,.61,0,gg=>fitText(gg,l.text.rear,WORD_IT,8,78,grello?dark:white));
    return;
  }

  for (const side of ['right', 'left'] as Region[]) {
    // door number board, class tag and a wordmark under it
    decal(g, side, -0.32, 0.64, 0, numberBoard(40, 27, 29));
    decal(g, side, -0.32, 0.47, 0, (gg) => fitText(gg, l.text.door, WORD, 5.2, 46, hex(c.band)));
    decal(g, side, side === 'right' ? -0.07 : -0.57, 0.8, 0, (gg) => {
      roundRect(gg, -6, -3, 12, 6, 1); gg.fillStyle = hex(c.accent); gg.fill();
      fitText(gg, l.text.classTag, WORD, 3.8, 10.5, hex(c.band));
    });
    // sill: white on the lower colour
    decal(g, side, -0.1, 0.255, 0, (gg) => fitText(gg, l.text.sill, WORD_IT, 7.5, 110, hex(c.base)));
    // front fender, between the wheel arch and the door
    decal(g, side, -0.68, 0.52, 0, (gg) => fitText(gg, l.text.fender, WORD, 4.6, 18, hex(c.base)));
    // rear quarter, on the haunch over the rear wheel
    decal(g, side, 1.6, 0.8, 0, (gg) => fitText(gg, l.text.quarter, WORD, 6, 34, hex(c.band)));
    // small number on the nose corner
    decal(g, side, -1.9, 0.6, 0, (gg) => fitText(gg, l.race.number, l.race.font, 11, 20, hex(c.base)));
  }

  // roof: number board readable from the car's right-hand side
  decal(g, 'top', 0.22, 0, 0, numberBoard(70, 52, 50));
  // bonnet wordmark, readable from the driver's seat and the bonnet camera
  decal(g, 'top', -1.72, 0, Math.PI / 2, (gg) => fitText(gg, l.text.bonnet, WORD_IT, 22, 110, hex(c.base)));
  // engine cover: small number readable from behind
  decal(g, 'top', 1.55, 0, Math.PI / 2, (gg) => fitText(gg, l.race.number, l.race.font, 20, 30, hex(c.band)));
  // front: number under the bonnet line; rear: wordmark over the diffuser
  decal(g, 'front', 0.0, 0.5, 0, (gg) => fitText(gg, l.race.number, l.race.font, 12, 20, hex(c.base)));
  decal(g, 'rear', 0.0, 0.6, 0, (gg) => fitText(gg, l.text.rear, WORD_IT, 6.5, 50, hex(l.tail ? c.base : c.band)));
}

export interface LiveryAtlas { texture: THREE.CanvasTexture; banner: THREE.CanvasTexture }

/** draws the decal atlas and the windscreen banner; redraws once the web fonts are in */
export function liveryAtlas(l: Livery): LiveryAtlas | null {
  if (typeof document === 'undefined') return null;
  const cv = document.createElement('canvas');
  cv.width = cv.height = A;
  const g = cv.getContext('2d');
  const bc = document.createElement('canvas');
  bc.width = 1024; bc.height = 128;
  const bg = bc.getContext('2d');
  if (!g || !bg) return null;
  const tex = new THREE.CanvasTexture(cv);
  tex.flipY = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  const btex = new THREE.CanvasTexture(bc);
  btex.flipY = false;
  btex.colorSpace = THREE.SRGBColorSpace;
  btex.anisotropy = 8;
  const draw = () => {
    paintAtlas(g, l);
    paintBanner(bg, l);
    tex.needsUpdate = true;
    btex.needsUpdate = true;
  };
  draw();
  const fonts = (document as Document & { fonts?: FontFaceSet }).fonts;
  if (fonts) {
    Promise.all([
      fonts.load('italic 700 64px "Barlow Semi Condensed"'),
      fonts.load('normal 800 64px "Inter Variable"'),
    ]).then(draw, () => {});
  }
  return { texture: tex, banner: btex };
}

/** windscreen banner: u across the car (front view, image right = -x), v down from the glass top edge */
function paintBanner(g: CanvasRenderingContext2D, l: Livery) {
  const W = 1024, H = 128;
  g.clearRect(0, 0, W, H);
  g.fillStyle = '#0b0c0e';
  g.fillRect(0, 0, W, H);
  // thin accent line along the lower edge
  g.fillStyle = hex(l.colors.primary);
  g.fillRect(0, H - 9, W, 5);
  g.save();
  g.translate(W / 2, H * 0.47);
  g.font = WORD_IT.replace('{px}', '76');
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#f4f4f2';
  const main = l.text.banner, sub = l.text.bannerSub;
  const mw = g.measureText(main).width;
  g.fillText(main, sub ? -40 : 0, 0);
  if (sub) {
    g.font = WORD.replace('{px}', '26');
    g.fillStyle = hex(l.colors.accent);
    g.textAlign = 'left';
    g.fillText(sub, mw / 2 - 26, 10);
  }
  g.restore();
}

const images = new Map<string, Promise<THREE.Texture>>();

/** a painted livery's texture (Livery.image), shared by every car that wears it; `hi`: the 4096 file */
export function liveryImage(path: string, hi: boolean): Promise<THREE.Texture> {
  const url = (import.meta.env?.BASE_URL ?? '/') + path + (hi ? '' : '-2k') + '.webp';
  let t = images.get(url);
  if (!t) {
    t = new THREE.TextureLoader().loadAsync(url).then((tex) => {
      tex.flipY = false;
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
      return tex;
    });
    t.catch(() => images.delete(url));
    images.set(url, t);
  }
  return t;
}

// ------------------------------------------------------------------ shader

export interface LiveryUniforms { [k: string]: THREE.IUniform }

export function liveryUniforms(l: Livery, atlas: LiveryAtlas | null): LiveryUniforms {
  const col = (h: number) => ({ value: new THREE.Color(h) });
  const c = l.colors;
  return {
    lvBase: col(c.base), lvPrimary: col(c.primary), lvBand: col(c.band), lvAccent: col(c.accent), lvPin: col(c.pin), lvLower: col(c.lower),
    lvSweep: { value: new THREE.Vector4(l.sweep.slope, l.sweep.offset, l.sweep.band, l.sweep.pin) },
    lvZones: { value: new THREE.Vector4(l.lowerLine, l.roof ? 1 : 0, l.mirrorCaps ? 1 : 0, l.sweep.dots ? 1 : 0) },
    lvTail: { value: new THREE.Vector4(l.tail?.line ?? 0, l.tail?.slope ?? 0, l.tail ? 1 : 0, l.layout ?? 0) },
    lvAtlas: { value: atlas?.texture ?? null },
    lvUseAtlas: { value: atlas ? 1 : 0 },
  };
}

/** declarations for the fragment shader (vLvPos / vLvNrm are car-space position and normal) */
export const LIVERY_FRAG_DECL = /* glsl */ `
uniform vec3 lvBase; uniform vec3 lvPrimary; uniform vec3 lvBand; uniform vec3 lvAccent; uniform vec3 lvPin; uniform vec3 lvLower;
uniform vec4 lvSweep; uniform vec4 lvZones; uniform vec4 lvTail;
uniform sampler2D lvAtlas; uniform float lvUseAtlas;
varying vec3 vLvPos; varying vec3 vLvNrm;
float lvStep(float e, float x) { float w = max(fwidth(x), 1e-4) * 0.75; return smoothstep(e - w, e + w, x); }
vec3 lvField(vec3 p, vec3 n) {
  float ax = abs(p.x);
  // lvTail.w travels with the rest of the palette when a car is repainted.
  float layoutId = lvTail.w;
  if (layoutId > 0.5) {
    vec3 paint = lvBase;
    if (layoutId < 1.5) {
      // HRT: deep blue flanks, short slanted white bars wrapping around the bumpers.
      float u = p.z - p.y * .65;
      paint = mix(paint,lvPrimary, .63 * (1.0-lvStep(.38,p.y)));
      float dashes = lvStep(.68,fract(u * 12.0));
      float row = 1.0-lvStep(.045,abs(p.y-.70-.10*p.z));
      float ends = max(lvStep(.88,u),1.0-lvStep(-1.55,u));
      paint = mix(paint,lvBand,row*ends*dashes);
      paint = mix(paint,lvPrimary,lvStep(1.28,p.z)*lvStep(.42,ax-.4*(p.z-1.28)));
    } else if (layoutId < 2.5) {
      // Manthey: scalloped green arrows on fluorescent yellow with dark bonnet inset.
      float v = p.z - 1.75*abs(p.y-.49) - 1.25*max(.0,.83-ax);
      float stripe = 1.0-lvStep(.068,abs(fract(v*2.15)-.5));
      paint = mix(paint,lvPrimary,max(stripe*lvStep(.60,ax),lvStep(.90,v)));
      paint = mix(paint,lvPrimary,1.0-lvStep(.043,abs(ax-.48+.32*abs(p.z+1.2))));
      float hood = max(abs(p.z+1.21)-.39, ax-.40-.21*(p.z+1.21));
      paint = mix(paint,vec3(.008,.023,.055),1.0-lvStep(0.,hood));
    } else if (layoutId < 3.5) {
      // Spa: WRT tricolour over the front arches, red haunch and stepped blue flanks.
      float u = p.z - .83*p.y;
      float arch = ax + .64*(p.z+1.64);
      if (u < -1.33) {
        paint = mix(paint,lvPrimary,lvStep(.58,arch));
        paint = mix(paint,vec3(.006,.04,.56),lvStep(.93,arch));
        paint = mix(paint,vec3(.01,.43,1.),lvStep(1.16,arch));
      }
      paint = mix(paint,lvPrimary,lvStep(-.19,u)*lvStep(.66,p.y));
      float line = abs(p.y-.51-.08*p.z);
      paint = mix(paint,vec3(.008,.033,.31),lvStep(-.7,u)*(1.0-lvStep(.14,line)));
      paint = mix(paint,lvLower,1.0-lvStep(.31+.08*p.z,p.y));
    } else if (layoutId < 4.5) {
      // Saintéloc: carbon centre, blue shoulders and tapering black rear quarter.
      paint = mix(paint,lvPrimary,1.0-lvStep(.45+.12*(p.z+1.3),ax));
      paint = mix(paint,lvPrimary,lvStep(1.14,p.y));
      paint = mix(paint,lvPrimary,lvStep(.47,p.z-.92*p.y));
      paint = mix(paint,lvPrimary,1.0-lvStep(.16+.17*p.z,p.y));
      paint = mix(paint,lvBand,1.0-lvStep(.024,abs(p.y-.31-.064*p.z)));
    } else if (layoutId < 5.5) {
      // Bathurst: green nose and shoulder dissolve into the dark carbon doors.
      float side = lvStep(-.89,p.z+.37*p.y)*lvStep(.63,ax);
      float edge = p.y-.65-.085*p.z;
      vec2 cell = vec2(p.z+p.y,p.z-p.y)*14.0;
      float noise = fract(sin(dot(floor(cell),vec2(7.1,19.3)))*947.3);
      float tile = max(abs(fract(cell.x)-.5),abs(fract(cell.y)-.5));
      float fade = mix(lvStep(0.,edge),lvStep(.0,edge+.43*(noise-.5)),1.-lvStep(.44,tile));
      paint = mix(lvBase,lvPrimary,side*(1.-fade));
      paint = mix(paint,lvPrimary,1.-lvStep(.23,ax));
      paint = mix(paint,lvBand,1.-lvStep(.017,abs(p.z+.37*p.y+.89)));
      paint = mix(paint,lvPrimary,lvStep(1.14,p.y));
    } else if (layoutId < 6.5) {
      // 2016: green waist stripe splitting into a pair of wedges over white.
      vec3 lime=vec3(.31,.64,.028);
      float diag = p.z - 1.58*p.y;
      float stripe = abs(p.y-.845-.022*p.z);
      paint = mix(paint,lime,lvStep(-.94,p.z)*(1.-lvStep(.07,stripe)));
      paint = mix(paint,lvPrimary,lvStep(-.94,p.z)*(1.-lvStep(.044,stripe)));
      paint = mix(paint,lime,lvStep(-.64,diag)*(1.-lvStep(1.56,diag)));
      paint = mix(paint,lvPrimary,lvStep(-.37,diag)*(1.-lvStep(1.39,diag)));
      paint = mix(paint,lvBase,lvStep(1.67,p.z));
      paint = mix(paint,lvPrimary,1.-lvStep(.19,ax));
    } else if (layoutId < 7.5) {
      // Grasser: orange roof, narrowing nose panel and black scissor around the intake.
      float hood = max(ax - .68 - .33*(p.z+1.28),p.z+.87);
      float rear = p.z + .87*p.y;
      paint=mix(paint,lvLower,1.-lvStep(.026,hood));
      paint=mix(paint,lvPrimary,1.-lvStep(0.,hood));
      paint=mix(paint,lvLower,lvStep(-1.25,p.z)*(1.-lvStep(.58,ax))*(1.-lvStep(1.74,p.z)));
      paint=mix(paint,lvPrimary,lvStep(1.10,p.y));
      paint=mix(paint,lvLower,lvStep(.93,rear)*(1.-lvStep(1.62,rear))*lvStep(.65,ax));
      paint=mix(paint,lvPrimary,lvStep(.94,rear)*(1.-lvStep(1.55,rear))*lvStep(.67,p.y));
      paint=mix(paint,lvLower,1.-lvStep(.28,p.y));
    } else if (layoutId < 8.5) {
      // Rookie Racing: ENEOS orange, gold arc, red hood and broken rear speed stripes.
      float curve = .41 + .34*pow(abs(p.z-.13),1.65);
      float arc = abs(p.y-curve);
      float flank = lvStep(.64,ax);
      float bars = fract(11.*(p.y+.2*p.z));
      float rake = p.z-.68*p.y;
      paint=mix(paint,vec3(.72,.008,.018), (1.-lvStep(-.82,p.z))*(1.-lvStep(.62,ax)));
      paint=mix(paint,lvPrimary,flank*(1.-lvStep(curve-.06,p.y))*lvStep(.28,p.z));
      paint=mix(paint,vec3(.68,.36,.04),flank*(1.-lvStep(.028,arc)));
      paint=mix(paint,vec3(.75,.012,.016),flank*(1.-lvStep(.022,abs(p.y-curve+.06))));
      paint=mix(paint,lvPrimary,lvStep(.91,rake));
      float streak = lvStep(.25,bars)*(1.-lvStep(.73,bars))*lvStep(.17,rake)*lvStep(.7,ax);
      paint=mix(paint,mix(lvBase,lvBand,step(.72,fract(3.7*rake))),streak);
      paint=mix(paint,lvPrimary,lvStep(1.015,p.y));
    } else if (layoutId < 9.5) {
      // Garage 59: light-blue splash over the nose and doors, navy rear, ragged orange flame along the edge.
      float u = p.z - .55*p.y + .16*sin(p.y*21.+p.z*6.) + .08*sin(p.z*29.-p.y*13.);
      paint = mix(paint,lvPrimary,1.-lvStep(-.12,u));
      vec2 cell = vec2(p.z*15.+p.y*6.,p.y*15.-p.x*4.);
      float spot = fract(sin(dot(floor(cell),vec2(12.9,78.2)))*43758.5);
      float splat = (1.-lvStep(.12+.2*spot,length(fract(cell)-.5)))*(1.-lvStep(-.3,u));
      paint = mix(paint,vec3(.45,.78,.95),splat*step(.78,spot));
      paint = mix(paint,vec3(.004,.03,.16),splat*(1.-step(.16,spot)));
      vec3 orange = vec3(1.,.13,.005);
      paint = mix(paint,orange,lvStep(-.12,u)*(1.-lvStep(.1+.07*sin(p.y*37.+p.z*11.),u)));
      paint = mix(paint,orange,lvStep(.45,ax)*(1.-lvStep(.02,abs(p.y-.66-.05*p.z)))*lvStep(.3,p.z));
    } else if (layoutId < 10.5) {
      // GetSpeed: AMG green, dark grey rear quarter and roof edged in lime.
      float r = p.z + .9*(p.y-.6);
      float dark = max(lvStep(.25,r)*lvStep(.42,p.y),lvStep(1.08,p.y)*lvStep(-.5,p.z));
      paint = mix(paint,lvPrimary,dark);
      paint = mix(paint,vec3(.62,.92,.08),(1.-lvStep(.022,abs(r-.25)))*lvStep(.42,p.y)*(1.-lvStep(1.08,p.y)));
      paint = mix(paint,lvPrimary,1.-lvStep(.27,p.y));
    } else if (layoutId < 11.5) {
      // AF Corse: Ferrari red, yellow pinstripe along the sill and twin stripes over the bonnet.
      vec3 gold = vec3(1.,.78,0.);
      paint = mix(paint,gold,(1.-lvStep(.017,abs(p.y-.31-.025*p.z)))*lvStep(.5,ax));
      float bonnet = (1.-lvStep(-.85,p.z))*lvStep(.62,p.y);
      paint = mix(paint,gold,bonnet*(1.-lvStep(.016,abs(ax-.3-.07*(p.z+1.6)))));
      paint = mix(paint,lvPrimary,1.-lvStep(.22,p.y));
    } else if (layoutId < 12.5) {
      // Corvette Racing: yellow body, black lower panels rising to a black tail.
      float rise = p.y - .3 - .22*max(p.z-.35,0.);
      paint = mix(paint,lvPrimary,1.-lvStep(0.,rise));
      paint = mix(paint,vec3(.36,.37,.39),(1.-lvStep(.02,abs(rise-.06)))*lvStep(-.9,p.z));
      paint = mix(paint,lvPrimary,lvStep(2.02,p.z));
      paint = mix(paint,lvPrimary,(1.-lvStep(-2.02,p.z))*(1.-lvStep(.42,p.y)));
    } else if (layoutId < 13.5) {
      // KCMG: white upper body, wavy blue lower body with light streaks, red rear haunch.
      float wave = p.y - .58 + .09*p.z - .05*sin(p.z*5.5);
      float blue = 1.-lvStep(0.,wave);
      paint = mix(paint,lvPrimary,blue);
      paint = mix(paint,vec3(.1,.45,1.),blue*lvStep(.86,fract(2.6*(p.z+1.6*p.y)+.15*sin(p.y*17.))));
      paint = mix(paint,vec3(.72,.012,.02),lvStep(.72,p.z-.55*p.y)*(1.-lvStep(0.,-wave))*lvStep(.55,ax)*(1.-lvStep(1.05,p.y)));
      paint = mix(paint,vec3(.72,.012,.02),1.-lvStep(.025,abs(wave)));
    } else {
      // Black Falcon: white, red swoosh rising from the front bumper and running back along the sill, yellow roof.
      float line = .33 + .2*clamp(-p.z-1.05,0.,1.) - .04*p.z;
      float w = .075 - .012*p.z;
      paint = mix(paint,lvPrimary,(1.-lvStep(w,abs(p.y-line)))*lvStep(-2.3,p.z)*(1.-lvStep(1.9,p.z)));
      paint = mix(paint,vec3(1.,.8,0.),(1.-lvStep(.012,abs(p.y-line-w-.03)))*(1.-lvStep(1.4,p.z)));
      paint = mix(paint,vec3(1.,.8,0.),lvStep(1.14,p.y)*lvStep(-.3,p.z)*(1.-lvStep(.6,p.z)));
      paint = mix(paint,vec3(.07),1.-lvStep(.23,p.y));
    }
    return mix(lvLower,paint,lvStep(.19,p.y));
  }
  float s = p.z + lvSweep.x * (p.y - 1.0) + lvSweep.y;
  float pin = lvSweep.w, band = lvSweep.z;
  vec3 c = lvPrimary;
  c = mix(c, lvPin, lvStep(0.0, s));
  c = mix(c, lvBand, lvStep(pin, s));
  c = mix(c, lvAccent, lvStep(pin + band, s));
  float e = pin * 2.0 + band;
  c = mix(c, lvBase, lvStep(e, s));
  if (lvZones.w > 0.5) {
    // halftone dots dissolving out of the band (projected on the dominant axis)
    float d = s - e - 0.03;
    float amt = clamp(1.0 - d / 1.15, 0.0, 1.0) * step(0.0, d);
    vec2 q = (abs(n.x) > 0.55 ? p.zy : p.zx) * 32.0;
    q.x += 0.5 * mod(floor(q.y), 2.0);
    float f = length(fract(q) - 0.5);
    float r = 0.5 * pow(amt, 0.7);
    float dotm = (1.0 - lvStep(r, f)) * step(0.015, amt);
    c = mix(c, lvBand, dotm);
  }
  // tail panel: accent, band and pin edging, then the primary colour to the back
  if (lvTail.z > 0.5) {
    float t = p.z + lvTail.y * (p.y - 0.5) - lvTail.x;
    c = mix(c, lvAccent, lvStep(-0.066, t));
    c = mix(c, lvBand, lvStep(-0.052, t));
    c = mix(c, lvPin, lvStep(-0.014, t));
    c = mix(c, lvPrimary, lvStep(0.0, t));
  }
  // sills and lower bumpers
  c = mix(lvLower, c, lvStep(lvZones.x, p.y));
  // roof panel (header to the rear screen)
  if (lvZones.y > 0.5) {
    float roof = lvStep(1.125, p.y) * lvStep(-0.37, p.z) * (1.0 - lvStep(0.66, p.z)) * (1.0 - lvStep(0.7, ax));
    c = mix(c, lvLower, roof);
  }
  // mirror caps
  if (lvZones.z > 0.5) {
    float cap = lvStep(0.93, ax) * lvStep(0.74, p.y) * (1.0 - lvStep(1.02, p.y)) * lvStep(-0.98, p.z) * (1.0 - lvStep(-0.45, p.z));
    c = mix(c, lvLower, cap);
  }
  return c;
}
vec3 lvDecals(vec3 c, vec3 p, vec3 n) {
  const float L = ${L.toFixed(3)}, HY = ${HY.toFixed(3)}, HX = ${HX.toFixed(3)};
  float side = p.x > 0.0 ? 0.0 : 0.25;
  float zs = p.x > 0.0 ? (L - p.z) : (L + p.z);
  vec4 ds = texture2D(lvAtlas, vec2(zs / (2.0 * L), side + (1.0 - p.y / HY) * 0.25));
  vec4 dt = texture2D(lvAtlas, vec2((L - p.z) / (2.0 * L), 0.5 + (p.x + HX) / (2.0 * HX) * 0.375));
  vec4 df = texture2D(lvAtlas, vec2((HX - p.x) / (2.0 * HX) * 0.5, 0.875 + (1.0 - p.y / HY) * 0.125));
  vec4 dr = texture2D(lvAtlas, vec2(0.5 + (p.x + HX) / (2.0 * HX) * 0.5, 0.875 + (1.0 - p.y / HY) * 0.125));
  c = mix(c, ds.rgb, ds.a * smoothstep(0.42, 0.62, abs(n.x)));
  c = mix(c, dt.rgb, dt.a * smoothstep(0.5, 0.7, n.y));
  c = mix(c, df.rgb, df.a * smoothstep(0.5, 0.7, -n.z));
  c = mix(c, dr.rgb, dr.a * smoothstep(0.5, 0.7, n.z));
  return c;
}
// painted livery: the five views of the image, blended by how squarely the surface faces each one
vec3 lvImage(vec3 p, vec3 n) {
  const float L = ${L.toFixed(3)}, HY = ${HY.toFixed(3)}, HX = ${HX.toFixed(3)}, E = 0.0015;
  float vy = clamp(1.0 - p.y / HY, E, 1.0 - E);
  float zx = clamp((L - p.z) / (2.0 * L), E, 1.0 - E);
  float xt = clamp((p.x + HX) / (2.0 * HX), E, 1.0 - E);
  vec2 us = p.x > 0.0 ? vec2(zx, vy * 0.25) : vec2(1.0 - zx, 0.25 + vy * 0.25);
  vec3 cs = texture2D(lvAtlas, us).rgb;
  vec3 ct = texture2D(lvAtlas, vec2(zx, 0.5 + xt * 0.375)).rgb;
  vec3 cf = texture2D(lvAtlas, vec2((1.0 - xt) * 0.5, 0.875 + vy * 0.125)).rgb;
  vec3 cr = texture2D(lvAtlas, vec2(0.5 + xt * 0.5, 0.875 + vy * 0.125)).rgb;
  vec3 w = vec3(abs(n.x), max(n.y, 0.0), max(-n.z, 0.0));
  float wr = max(n.z, 0.0);
  w = w * w; w = w * w * w; wr = wr * wr; wr = wr * wr * wr;
  w.x += 1e-4;
  return (cs * w.x + ct * w.y + cf * w.z + cr * wr) / (w.x + w.y + w.z + wr);
}
`;

/** replaces the base colour (after <color_fragment>) */
export const LIVERY_FRAG_COLOR = /* glsl */ `
{
  vec3 lvN = normalize(vLvNrm);
  vec3 lvC;
  if (lvUseAtlas > 1.5) lvC = lvImage(vLvPos, lvN);
  else {
    lvC = lvField(vLvPos, lvN);
    if (lvUseAtlas > 0.5) lvC = lvDecals(lvC, vLvPos, lvN);
  }
  diffuseColor.rgb = lvC;
}
`;

// ------------------------------------------------------------------ windscreen banner

export interface BannerShape {
  /** glass top edge: y = top - curve * x^2 */
  top: number;
  curve: number;
  /** banner depth below the top edge, in y */
  height: number;
  /** half width covered by the banner art */
  halfWidth: number;
  /** windscreen region in z */
  z0: number;
  z1: number;
}

export const BANNER_FRAG_DECL = /* glsl */ `
uniform sampler2D bnTex; uniform vec4 bnShape; uniform vec2 bnZ; uniform float bnInside;
varying vec3 vLvPos; varying vec3 vLvNrm;
`;

/** after <color_fragment>: opaque banner band along the windscreen's top edge */
export const BANNER_FRAG_COLOR = /* glsl */ `
{
  vec3 p = vLvPos;
  float inWs = step(bnZ.x, p.z) * step(p.z, bnZ.y) * step(abs(p.x), bnShape.w + 0.1) * step(0.8, p.y) * step(abs(normalize(vLvNrm).x), 0.6);
  float v = (bnShape.x - bnShape.y * p.x * p.x - p.y) / bnShape.z;
  float edge = fwidth(v) * 0.75;
  float a = inWs * (1.0 - smoothstep(1.0 - edge, 1.0 + edge, v)) * step(-0.5, v);
  vec4 b = texture2D(bnTex, vec2((bnShape.w - p.x) / (2.0 * bnShape.w), clamp(v, 0.0, 1.0)));
  // from inside the cabin the strip shows its dark vinyl backing, not mirrored letters
  b.rgb = mix(b.rgb, vec3(0.012), bnInside);
  diffuseColor.rgb = mix(diffuseColor.rgb, b.rgb, a);
  diffuseColor.a = mix(diffuseColor.a, 1.0, a);
}
`;

for (const f of fleet) {
  LIVERIES[f.id] = team(f.name, {base:f.paint,primary:f.primary,band:f.accent,accent:f.accent,pin:0xf7f7f4,lower:0x101216},
    f.number, {brand:f.name.split(' ')[0].toUpperCase(), door:'APEX CIRCUIT', quarter:'RACEWORKS'});
}

for(const [i,id] of ['solis','valen','arden','audi24h','gtr24h','mustang24h','bentley24h',
  'mp65024h','sls24h','huracan24h','porsche24h','bmw24h'].entries()){
  const accent=[0xff6217,0x046b58,0x3f53c3,0xfe5757,0xcaf42b,0x12c5ff,0xead2a1,0xff8133,
    0x1cdfb5,0xb878ff,0xe6468a,0x79aaff][i];
  LIVERIES[id]=team('Apex Club '+id,{base:i<3?accent:0x152234,primary:i<3?0x12181f:accent,
    band:0xe9edf2,accent,pin:0x111520,lower:0x111520},String(71+i),
    {brand:'APEX',door:i<3?id.toUpperCase():'CLUB 24H',quarter:'CIRCUIT'},
    {sweep:{slope:i%2?1.4:-1.65,offset:(i%3-1)*.55,band:.26,pin:.036,dots:false},metalness:.54});
}
