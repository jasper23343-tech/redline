exec(open('work/career/base.py',encoding='utf8').read().split("kt=open(")[0])
import re
sub('src/career/state.ts',[("\n/** How a driver looks.","""
/** The team colour for bars, dots and flags on the dark menus: near-black paint gives way to the second colour, dark paint is lifted. */
const tints = new Map<string, string>();
export function teamTint(tier: number, i: number) {
  const paint = teamPaint(tier, i), old = tints.get(paint);
  if (old) return old;
  const rgb = (hex: string) => hex.slice(1).match(/../g)!.map((s) => parseInt(s, 16));
  const light = (c: number[]) => c.reduce((a, x, k) => a + (x / 255) ** 2.2 * [0.2126, 0.7152, 0.0722][k], 0);
  let c = rgb(paint);
  if (light(c) < 0.04) c = rgb(teamOf(tier, i)?.trim ?? paint);
  while (light(c) < 0.11) c = c.map((x) => Math.min(255, Math.round(x * 1.08 + 5)));
  const tint = '#' + c.map((x) => x.toString(16).padStart(2, '0')).join('');
  tints.set(paint, tint);
  return tint;
}

/** How a driver looks.""")])
for f in ['src/career/race/hud.ts','src/career/hub/util.ts','src/career/hub/market.ts','src/career/net/index.ts','src/career/index.ts','src/career/drive.ts']:
  s=open(f,encoding='utf8',newline='').read(); n=s.count('teamPaint'); s=s.replace('teamPaint','teamTint'); open(f,'w',encoding='utf8',newline='').write(s); print(f,n)
