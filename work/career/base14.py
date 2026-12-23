exec(open('work/career/base.py',encoding='utf8').read().split("kt=open(")[0])
import re
p='src/career/sim.ts'; s=open(p,encoding='utf8',newline='').read(); crlf='\r\n' in s; s=s.replace('\r\n','\n')
a=s.index("      const entry = L - rd.pitIn"); b=s.index("        r.lane = 1;\n        if (r === this.you) this.notice('Pitting")
s=s[:a]+"""      // braking to the limiter, then to the box: too late for that and the call stands for the next lap
      const slowing = this.braking(r.v, 22.2), box = this.boxAt(r.id), ahead = d > L / 2 ? L - d : -d;
      const stop = slowing + Math.min(r.v, 22.2) ** 2 / 16 + 5;
      if (r.s > 0 && ahead > 0 && ahead < slowing + Math.max(rd.pitIn + 12, 42 - box) && ahead + box > stop) {
"""+s[b:]
s=s.replace("if (r.lane === 1 && inLane) want = Math.min(want, Math.sqrt(","if (r.lane === 1 && togo < 60) want = Math.min(want, Math.sqrt(",1)
s=s.replace("  boxAt(id: number) {","""  /** metres to slow from one speed to another at the pace cars brake for the pits */
  private braking(from: number, to: number) {
    let m = 0;
    for (let v = from; v > to; v -= 2) m += (2 * v) / (limit(this.car.brake, v) * 0.7);
    return m;
  }
  boxAt(id: number) {""",1)
open(p,'w',encoding='utf8',newline='').write(s.replace('\n','\r\n') if crlf else s)
