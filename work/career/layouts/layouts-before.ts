/*
 * Course data. Kart courses are drawn as rounded polygons, [x, z, corner radius] in metres, so straights are
 * straight and hairpins are real arcs. Grand Prix outlines come from public/career/routes.json.
 * Elevation is [fraction of the lap, metres above the start line], closed smoothly.
 */
export type Corner = [x: number, z: number, radius: number];
export type Course = {
  corners?: Corner[];
  /** half width of the racing surface */
  width?: number;
  /** distance from the edge of the road to the barrier on open ground */
  runoff?: number;
  /** 0 grass only, 1 gravel traps at the outside of corners, 2 painted asphalt runoff */
  trap?: 0 | 1 | 2;
  climb: [number, number][];
};

export const courses: Record<string, Course> = {
  // --- karting: 8 m wide, tight, all different
  k1: {
    corners: [
      [128, 0, 12], [131, 50, 8], [62, 44, 8.5], [60, 90, 8], [132, 97, 9], [138, 142, 12], [20, 152, 11],
      [-8, 104, 14], [-62, 113, 10], [-72, 152, 8], [-120, 147, 9.5], [-140, 62, 15], [-98, 42, 8], [-126, 0, 8.5],
    ],
    climb: [[0, 0], [0.13, 1.5], [0.27, 5], [0.42, 7.5], [0.55, 5.5], [0.7, 1], [0.83, -1.5], [0.93, -1]],
  },
  k2: {
    corners: [
      [142, 0, 17], [150, 58, 8], [98, 66, 9], [92, 34, 7.5], [58, 40, 8], [66, 108, 13], [150, 112, 9],
      [152, 150, 9], [40, 158, 16], [2, 96, 10], [-40, 100, 9], [-34, 152, 10], [-128, 150, 13], [-118, 92, 10],
      [-160, 78, 9], [-152, 0, 14],
    ],
    climb: [[0, 0], [0.16, 2.5], [0.3, 6], [0.44, 3], [0.6, 7], [0.76, 3], [0.9, 0.5]],
  },
  k3: {
    corners: [
      [112, 0, 9], [120, 44, 11], [172, 52, 10], [176, 104, 9], [112, 98, 9], [104, 138, 8], [156, 146, 9],
      [150, 188, 11], [44, 182, 13], [38, 128, 8], [70, 92, 9], [40, 58, 10], [-22, 74, 12], [-14, 140, 9],
      [-60, 178, 12], [-132, 150, 14], [-96, 96, 8], [-140, 56, 10], [-132, 0, 10],
    ],
    climb: [[0, 0], [0.1, -1], [0.25, 3], [0.4, 9], [0.52, 12], [0.64, 8], [0.78, 3], [0.92, 0]],
  },
  k4: {
    corners: [
      [160, 0, 10], [152, 46, 8], [104, 40, 8.5], [84, 74, 9], [128, 104, 10], [120, 156, 12], [64, 146, 8.5],
      [48, 100, 11], [8, 92, 9], [-6, 150, 8], [-52, 156, 8.5], [-46, 100, 9], [-92, 84, 8], [-104, 142, 9],
      [-164, 138, 10], [-176, 60, 18], [-128, 40, 8.5], [-150, 0, 8.5],
    ],
    climb: [[0, 0], [0.12, 3], [0.24, 9], [0.36, 12.5], [0.5, 9], [0.62, 3], [0.76, -2], [0.9, -2]],
  },

  // --- circuits: elevation shaped after the real places, rounded
  'au-1953': { runoff: 11, trap: 1, climb: [[0, 0], [0.3, 1.2], [0.6, -0.8], [0.85, 0.6]] },
  'cn-2004': { width: 6.6, runoff: 19, trap: 2, climb: [[0, 0], [0.06, 3], [0.2, 0], [0.5, -2], [0.8, 1]] },
  'jp-1962': { runoff: 14, trap: 1, climb: [[0, 0], [0.09, -7], [0.17, 2], [0.26, 17], [0.34, 22], [0.4, 12], [0.48, 11], [0.6, 24], [0.68, 21], [0.8, 14], [0.9, 5], [0.96, 2]] },
  'bh-2002': { width: 6.8, runoff: 21, trap: 2, climb: [[0, 0], [0.14, 2], [0.26, 9], [0.4, 3], [0.56, -4], [0.7, 6], [0.84, 3]] },
  'sa-2021': { width: 5.7, climb: [[0, 0], [0.3, 1.4], [0.65, 0.4], [0.85, 1.8]] },
  'us-2022': { width: 6.2, runoff: 6, climb: [[0, 0], [0.3, 0.8], [0.55, 1.4], [0.64, 4.5], [0.7, 1], [0.9, 0]] },
  'ca-1978': { width: 5.7, runoff: 8, climb: [[0, 0], [0.3, 1.2], [0.6, 3], [0.8, 0.6]] },
  'mc-1929': { width: 5, climb: [[0, 0], [0.08, 4], [0.2, 36], [0.27, 41], [0.36, 26], [0.42, 12], [0.5, 4], [0.66, 0.6], [0.85, -1]] },
  'es-1991': { runoff: 18, trap: 1, climb: [[0, 0], [0.12, 4], [0.24, 12], [0.36, 22], [0.45, 25], [0.56, 6], [0.68, 9], [0.8, 20], [0.9, 10]] },
  'at-1969': { runoff: 18, trap: 1, climb: [[0, 0], [0.09, 18], [0.26, 46], [0.33, 60], [0.46, 40], [0.58, 23], [0.7, 14], [0.84, 6], [0.95, 0]] },
  'gb-1948': { width: 6.6, runoff: 19, trap: 1, climb: [[0, 0], [0.2, -4], [0.45, 2], [0.62, 7], [0.8, 3]] },
  'be-1925': { runoff: 15, trap: 1, climb: [[0, 0], [0.04, 5], [0.12, -20], [0.145, -23], [0.185, 14], [0.33, 58], [0.42, 45], [0.52, 6], [0.6, -20], [0.68, -40], [0.8, -26], [0.92, -8]] },
  'hu-1986': { runoff: 15, trap: 1, climb: [[0, 0], [0.13, -14], [0.24, -28], [0.36, -6], [0.52, -10], [0.68, -20], [0.85, -10], [0.95, -2]] },
  'nl-1948': { width: 5.6, runoff: 9, trap: 1, climb: [[0, 0], [0.08, 6], [0.18, 11], [0.3, 3], [0.42, 8], [0.56, 2], [0.72, 7], [0.88, 1], [0.95, 3]] },
  'it-1922': { runoff: 17, trap: 1, climb: [[0, 0], [0.25, 3], [0.42, 9], [0.55, 0], [0.68, -5], [0.85, -2]] },
  'es-2026': { width: 6, runoff: 8, climb: [[0, 0], [0.18, 5], [0.34, 22], [0.45, 14], [0.6, 4], [0.8, 8], [0.92, 2]] },
  'az-2016': { width: 5.3, climb: [[0, 0], [0.18, 1], [0.36, 13], [0.46, 25], [0.56, 18], [0.66, 3], [0.85, -1]] },
  'sg-2008': { width: 5.6, climb: [[0, 0], [0.3, 2.5], [0.55, 4], [0.8, 1]] },
  'us-2012': { width: 6.8, runoff: 18, trap: 2, climb: [[0, 0], [0.066, 24], [0.14, 14], [0.27, 10], [0.4, -6], [0.56, -10], [0.72, 1], [0.86, -4], [0.95, -3]] },
  'mx-1962': { width: 6.2, runoff: 15, trap: 2, climb: [[0, 0], [0.4, 2.2], [0.75, 0.8]] },
  'br-1940': { runoff: 13, trap: 2, climb: [[0, 0], [0.05, -6], [0.14, -22], [0.3, -36], [0.42, -25], [0.55, -34], [0.66, -40], [0.76, -36], [0.88, -14], [0.96, -3]] },
  'us-2023': { width: 6.4, climb: [[0, 0], [0.4, 2], [0.75, -1]] },
  'qa-2004': { width: 6, runoff: 21, trap: 1, climb: [[0, 0], [0.4, 2], [0.7, -1.4]] },
  'ae-2009': { width: 6.4, runoff: 12, trap: 2, climb: [[0, 0], [0.18, 4], [0.45, 0], [0.75, 3]] },
  'it-1914': { width: 6.4, runoff: 18, trap: 1, climb: [[0, 0], [0.1, 12], [0.22, 30], [0.33, 10], [0.45, 2], [0.58, 34], [0.7, 14], [0.86, 0]] },
  'de-1932': { width: 6.4, runoff: 15, trap: 2, climb: [[0, 0], [0.4, 2], [0.7, -1]] },
  'it-1953': { width: 5.6, runoff: 11, trap: 1, climb: [[0, 0], [0.22, 2], [0.36, 8], [0.45, 30], [0.56, 14], [0.66, 26], [0.76, 12], [0.88, 2]] },
};

/** walls beside the road instead of open runoff */
export const streets = new Set(['mc-1929', 'sg-2008', 'az-2016', 'sa-2021', 'us-2023']);

/** Rounded polygon to points, starting at (0, 0) on the first straight and heading along +x. */
export function trace(corners: Corner[], step: number): [number, number][] {
  const n = corners.length;
  const pts: [number, number][] = [];
  const push = (ax: number, az: number, bx: number, bz: number) => {
    const d = Math.hypot(bx - ax, bz - az), k = Math.max(1, Math.round(d / step));
    for (let i = 0; i < k; i++) pts.push([ax + ((bx - ax) * i) / k, az + ((bz - az) * i) / k]);
  };
  let from: [number, number] = [0, 0];
  for (let i = 0; i < n; i++) {
    const [px, pz] = i ? corners[i - 1] : corners[n - 1];
    const [x, z, r] = corners[i];
    const [qx, qz] = corners[(i + 1) % n];
    const inA = Math.atan2(z - pz, x - px), outA = Math.atan2(qz - z, qx - x);
    const turn = Math.atan2(Math.sin(outA - inA), Math.cos(outA - inA));
    const cut = r * Math.tan(Math.abs(turn) / 2);
    const sx = x - Math.cos(inA) * cut, sz = z - Math.sin(inA) * cut;
    push(from[0], from[1], sx, sz);
    const side = Math.sign(turn);
    const cx = sx - Math.sin(inA) * r * side, cz = sz + Math.cos(inA) * r * side;
    const k = Math.max(2, Math.round((Math.abs(turn) * r) / step));
    for (let j = 0; j < k; j++) {
      const a = inA + (turn * j) / k;
      pts.push([cx + Math.sin(a) * r * side, cz - Math.cos(a) * r * side]);
    }
    from = [x + Math.cos(outA) * cut, z + Math.sin(outA) * cut];
  }
  push(from[0], from[1], 0, 0);
  return pts;
}

/** Smooth closed curve through [fraction, metres] knots. */
export function profile(knots: [number, number][], u: number) {
  const n = knots.length;
  let i = 0;
  while (i < n - 1 && knots[i + 1][0] <= u) i++;
  const at = (k: number): [number, number] => {
    const w = Math.floor(k / n), [f, h] = knots[((k % n) + n) % n];
    return [f + w, h];
  };
  const [x0, y0] = at(i - 1), [x1, y1] = at(i), [x2, y2] = at(i + 1), [x3, y3] = at(i + 2);
  const d = x2 - x1, t = (u - x1) / d;
  // limited tangents, so a crest never overshoots its knot
  const s0 = (y1 - y0) / (x1 - x0), s1 = (y2 - y1) / d, s2 = (y3 - y2) / (x3 - x2);
  const tan = (a: number, b: number) => (a * b <= 0 ? 0 : (2 * a * b) / (a + b));
  const m1 = tan(s0, s1) * d, m2 = tan(s1, s2) * d;
  const t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * y1 + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * y2 + (t3 - t2) * m2;
}
