p='src/career/scene/trackside.ts';s=open(p,encoding='utf8',newline='').read(); nl='\r\n' if '\r\n' in s else '\n'; s=s.replace('\r\n','\n')
i=s.index("    const up = a.y > b.y ? i : j,"); j=s.index("    j += 60; i += 20;")
s=s[:i]+"""    const up = a.y > b.y ? i : j, down = up === i ? j : i, { box } = kit.frame(rd.path[up].clone(), rd.yaw[up]);
    const W = rd.wall[0][up] + rd.wall[1][up] + 2, c = Math.cos(rd.yaw[up]), q = Math.sin(rd.yaw[up]), o = rd.path[up];
    // the piers stand behind the barriers of the road below
    const blocked = (x: number) => [-0.5, -0.25, 0, 0.25, 0.5].some((e) => {
      const px = o.x + c * x - q * e * W, pz = o.z + q * x + c * e * W;
      for (let k = -40; k <= 40; k++) {
        const m = wrap(down + k, n), dx = px - rd.path[m].x, dz = pz - rd.path[m].z, y = rd.yaw[m], along = dx * Math.cos(y) + dz * Math.sin(y), t = -dx * Math.sin(y) + dz * Math.cos(y);
        if (Math.abs(along) < rd.step && Math.abs(t) < rd.wall[t < 0 ? 0 : 1][m] + 2.4) return true;
      }
      return false;
    });
    const pier = (side: number) => { let x = 12; while (x < 70 && blocked(side * x)) x += 2; return x; };
    const back = pier(-1), front = pier(1);
    box((front - back) / 2, -1.05, 0, front + back + 6, 1.5, W, 0x8d8f8e);
    for (const x of [-back, front]) box(x, -5, 0, 3, 8, W, 0x9b9d9b);
"""+s[j:]
s=s.replace("pits(rd, h.k, kit, signs, art, people, flags, entries, accent, random);","pits(rd, h.k, kit, signs, art, people, flags, entries, accent, random, (x, z) => land.near.clear(x, z, 6) > 0.35);")
open(p,'w',encoding='utf8',newline='').write(s.replace('\n',nl))
p='src/career/scene/trackside/pits.ts';s=open(p,encoding='utf8').read()
s=s.replace("accent: number, random: () => number) {","accent: number, random: () => number, open: (x: number, z: number) => boolean) {",1)
s=s.replace("    box(0, 0.06, 3, 104, 0.12, 7.6, 0x8a8d8e);\n","""    // some kart tracks fold back right behind the paddock: nothing is put on that part
    const fits = (x: number, z0: number, z1: number) => [-4.4, 0, 4.4].every((e) => [z0, (z0 + z1) / 2, z1].every((z) => { const c = Math.cos(a), q = Math.sin(a); return open(p.x + c * (x + e) - q * z, p.z + q * (x + e) + c * z); }));
""")
s=s.replace("      for (const q of [-4.1, 4.1]) for (const z of [0.2, 5.6])","      if (!fits(x, 0.6, 6.8)) continue;\n      box(x, 0.06, 3, 9, 0.12, 7.6, 0x8a8d8e);\n      for (const q of [-4.1, 4.1]) for (const z of [0.2, 5.6])")
i=s.index("    box(0, 2.1, 9.5, 90, 4.2"); j=s.index("    return;\n  }\n  for (let i = -6")
s=s[:i]+"""    for (let i = 0; i < 10; i++) {
      const x = (i - 4.5) * 9;
      if (!fits(x, 6.6, 12.4)) continue;
      box(x, 2.1, 9.5, 9, 4.2, 4.6, 0xb7bab8); box(x, 4.35, 9.2, 9, 0.24, 6.2, 0x3b4147); box(x, 2.3, 7.16, 8.8, 1.3, 0.05, 0, GLASS);
      box(x, 4.0, 7.1, 9, 0.7, 0.1, 0x23272c); signs.on(p, a, x, 4.0, 7.03, RIGHT, 5.6, 0.68, art.board(i));
    }
"""+s[j:]
open(p,'w',encoding='utf8',newline='').write(s)
