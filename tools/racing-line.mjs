// Optimal racing line for a track.json, written back into its `line` array (lateral offset in metres,
// + = right of travel). Rerunnable: the line is solved from the centreline, width and kerb data alone, so
// running it twice gives the same file. From the repo root:
//
//   node tools/racing-line.mjs [path/to/track.json] [--margin 1.6] [--kerb 0] [--crest 0] [--len 0] [--dry]
//
// Defaults were picked with the headless lap (src/car/sim-test.mjs, LINEPROFILE=1): a 1.1-1.4 m margin or
// kerb use is a little quicker on paper, but the bot clips the edges and goes off more; crest weighting and
// the length term did not help.
//
// Method: minimum-curvature line. Variables are the lateral offsets a_i of P_i = C_i + a_i N_i, boxed by the
// drivable half width minus a margin for the car (the car centre keeps `margin` m inside the asphalt edge;
// where the kerb flag is set it may use `kerb` m of the kerb; near the bowls' data seams it stays on the flat).
// The cost is the sum of squared horizontal second differences of P (a discrete integral of curvature
// squared), weighted up over crests by `crest`, optionally plus `len` times the squared first differences
// (a pull toward the shorter line). It is a box-constrained quadratic, solved by
// projected over-relaxed Gauss-Seidel on a closed loop, coarse to fine (16 m, 8 m, 4 m, 2 m) so that the
// long, low-frequency modes converge, then lightly smoothed and clipped again.
// Only the `line` array of the file is replaced; every other byte is kept as it is.
import fs from 'node:fs';

const args = process.argv.slice(2);
const opt = (name, def) => {
  const k = args.indexOf('--' + name);
  return k >= 0 ? +args[k + 1] : def;
};
const VALUED = ['--len', '--margin', '--kerb', '--crest'];
const file = args.find((a, k) => !a.startsWith('--') && !VALUED.includes(args[k - 1]))
  || 'public/data/nordschleife/track.json';
const LEN = opt('len', 0);         // weight of the length term (per metre², scale-free across levels)
const MARGIN = opt('margin', 1.6); // car centre to asphalt edge (car is ~2.0 m wide, so 0.6 m of road to spare)
const KERB = opt('kerb', 0);       // how much of a flagged kerb the margin may use (0: the kerbs unsettle the car)
const CREST = opt('crest', 0);     // extra curvature weight over crests (per 1/500 m of vertical curvature)
const DRY = args.includes('--dry');

const text = fs.readFileSync(file, 'utf8');
const T = JSON.parse(text);
const n = T.n, step = T.step;

// centreline, unit tangent and right normal per sample (as TrackData builds them: right = (-tz, tx))
const cx = Float64Array.from(T.x), cz = Float64Array.from(T.z);
const nx = new Float64Array(n), nz = new Float64Array(n);
for (let i = 0; i < n; i++) {
  const a = (i - 1 + n) % n, b = (i + 1) % n;
  const tx = cx[b] - cx[a], tz = cz[b] - cz[a], l = Math.hypot(tx, tz) || 1;
  nx[i] = -tz / l; nz[i] = tx / l;
}

// bounds per side (both as positive distances: a in [-left, right]): half width minus margin, a little more
// room where there is a kerb (never on a bridge)
const right = new Float64Array(n), left = new Float64Array(n);
for (let i = 0; i < n; i++) {
  let kerb = true;
  for (let j = -2; j <= 2; j++) kerb = kerb && T.kerb[(i + j + n) % n] === 1; // only well inside a kerb run
  const m = MARGIN - (kerb && !T.bridge[i] ? KERB : 0);
  right[i] = left[i] = Math.max(0, T.width[i] * 0.5 - m);
}
// bowls (the Karussell dishes): the road drops toward the bowl's side from 0.15 hw outward. Where the data's
// bowl flips side from one sample to the next, or a bowl run is only a few metres long, a car deep on that
// side would meet a step, so keep the line near the flat part there (±BOWL_PAD samples).
{
  const BOWL_PAD = 15, SHORT = 50, sideOf = (i) => (Math.abs(T.bowl[i]) > 0.02 ? Math.sign(T.bowl[i]) : 0);
  const runs = [];
  for (let i = 0; i < n; ) {
    const sg = sideOf(i);
    let j = i;
    while (j + 1 < n && sideOf(j + 1) === sg) j++;
    if (sg) runs.push([i, j, sg]);
    i = j + 1;
  }
  const guard = (a, b, side) => {
    for (let i = a - BOWL_PAD; i <= b + BOWL_PAD; i++) {
      const k = (i + n) % n, cap = T.width[k] * 0.5 * 0.15 + 0.3;
      if (side >= 0) right[k] = Math.min(right[k], cap);
      if (side <= 0) left[k] = Math.min(left[k], cap);
    }
  };
  for (let r = 0; r < runs.length; r++) {
    const [a, b, sg] = runs[r];
    if (b - a + 1 < SHORT) guard(a, b, sg);
    const nx = runs[(r + 1) % runs.length];
    if (nx[0] === (b + 1) % n && nx[2] !== sg && Math.abs(T.bowl[b]) > 0.1) guard(b, b, 0);
  }
}
// curvature weight: 1, plus more over crests, where the car goes light (or flies) and cannot turn, so the
// line runs straight over them and does its turning before or after
const weight = new Float64Array(n).fill(1);
if (CREST > 0) {
  const raw = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const vk = (T.y[(i - 5 + n) % n] - 2 * T.y[i] + T.y[(i + 5) % n]) / (5 * step) ** 2; // 1/m, < 0 on a crest
    raw[i] = Math.min(3, Math.max(0, -vk * 500));
  }
  for (let i = 0; i < n; i++) {
    let w = 0;
    for (let j = -12; j <= 12; j++) w = Math.max(w, raw[(i + j + n) % n]); // cover the take-off and landing
    weight[i] = 1 + CREST * w;
  }
}
// the narrowest point within ±r samples, so a coarse level never steps outside what the fine one allows
const minBound = (arr, r) => {
  const out = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let b = Infinity;
    for (let j = -r; j <= r; j++) b = Math.min(b, arr[(i + j + n) % n]);
    out[i] = b;
  }
  return out;
};

/** projected SOR on the level that uses every `k`-th sample; a is the full-resolution offset array */
function solveLevel(a, k, iters, omega) {
  const m = Math.floor(n / k);
  const idx = Int32Array.from({ length: m }, (_, q) => Math.round((q * n) / m) % n);
  const h = (n * step) / m;
  const bR = minBound(right, Math.ceil(k / 2)), bL = minBound(left, Math.ceil(k / 2));
  const X = new Float64Array(m), Z = new Float64Array(m), NX = new Float64Array(m), NZ = new Float64Array(m);
  const A = new Float64Array(m), BR = new Float64Array(m), BL = new Float64Array(m), W = new Float64Array(m);
  for (let q = 0; q < m; q++) {
    const i = idx[q];
    X[q] = cx[i]; Z[q] = cz[i]; NX[q] = nx[i]; NZ[q] = nz[i]; A[q] = a[i]; BR[q] = bR[i]; BL[q] = bL[i];
    for (let j = -Math.floor(k / 2); j <= Math.floor(k / 2); j++) W[q] = Math.max(W[q], weight[(i + j + n) % n]);
  }
  // cost per point: w_q |D_q|² / h³ + LEN |P_q - P_q-1|² / h  ->  relative length weight LEN h²
  const lw = LEN * h * h;
  const px = new Float64Array(m), pz = new Float64Array(m);
  for (let q = 0; q < m; q++) { px[q] = X[q] + A[q] * NX[q]; pz[q] = Z[q] + A[q] * NZ[q]; }
  let last = 0;
  for (let it = 0; it < iters; it++) {
    let moved = 0;
    for (let q = 0; q < m; q++) {
      const q1 = (q - 1 + m) % m, q2 = (q - 2 + m) % m, p1 = (q + 1) % m, p2 = (q + 2) % m;
      // second differences at q-1, q, q+1, projected on N_q
      const dmx = px[q2] - 2 * px[q1] + px[q], dmz = pz[q2] - 2 * pz[q1] + pz[q];
      const d0x = px[q1] - 2 * px[q] + px[p1], d0z = pz[q1] - 2 * pz[q] + pz[p1];
      const dpx = px[q] - 2 * px[p1] + px[p2], dpz = pz[q] - 2 * pz[p1] + pz[p2];
      const nq = NX[q], mq = NZ[q];
      const wm = W[q1], w0 = W[q], wp = W[p1];
      const g = 2 * ((wm * dmx + wp * dpx - 2 * w0 * d0x) * nq + (wm * dmz + wp * dpz - 2 * w0 * d0z) * mq)
        - 2 * lw * (d0x * nq + d0z * mq);
      const H = 2 * (wm + 4 * w0 + wp) + 4 * lw;
      let v = A[q] - (omega * g) / H;
      if (v > BR[q]) v = BR[q]; else if (v < -BL[q]) v = -BL[q];
      const dv = v - A[q];
      if (dv !== 0) {
        A[q] = v; px[q] += dv * nq; pz[q] += dv * mq;
        moved = Math.max(moved, Math.abs(dv));
      }
    }
    last = moved;
    if (moved < 1e-5) break;
  }
  // back to full resolution: linear interpolation between level points (closed loop)
  for (let q = 0; q < m; q++) {
    const i0 = idx[q], i1 = idx[(q + 1) % m];
    const span = (i1 - i0 + n) % n || n;
    for (let j = 0; j < span; j++) {
      const f = j / span;
      a[(i0 + j) % n] = A[q] * (1 - f) + A[(q + 1) % m] * f;
    }
  }
  return last;
}

const a = new Float64Array(n);
for (const [k, iters, omega] of [[8, 20000, 1.9], [4, 12000, 1.9], [2, 8000, 1.85], [1, 6000, 1.8]]) {
  const res = solveLevel(a, k, iters, omega);
  console.log(`level ${(k * step).toFixed(0)} m: last max move ${res.toExponential(2)} m`);
}
// light smoothing ([1 2 1]/4, a few passes), then clip to the true bounds
for (let pass = 0; pass < 3; pass++) {
  const c = Float64Array.from(a);
  for (let i = 0; i < n; i++) a[i] = 0.25 * c[(i - 1 + n) % n] + 0.5 * c[i] + 0.25 * c[(i + 1) % n];
}
for (let i = 0; i < n; i++) a[i] = Math.max(-left[i], Math.min(right[i], a[i]));

// report
let frac = 0, pinned = 0, len = 0, cost = 0;
for (let i = 0; i < n; i++) {
  frac += Math.abs(a[i]) / (T.width[i] * 0.5);
  if (a[i] > right[i] - 0.05 || a[i] < -left[i] + 0.05) pinned++;
  const b = (i + 1) % n, c = (i - 1 + n) % n;
  const P = (j) => [cx[j] + a[j] * nx[j], cz[j] + a[j] * nz[j]];
  const [x0, z0] = P(c), [x1, z1] = P(i), [x2, z2] = P(b);
  len += Math.hypot(x2 - x1, z2 - z1);
  cost += ((x0 - 2 * x1 + x2) ** 2 + (z0 - 2 * z1 + z2) ** 2) / step ** 3;
}
console.log(`mean |line|/halfwidth ${(frac / n).toFixed(3)}, at bound ${((100 * pinned) / n).toFixed(1)}%, ` +
  `length ${len.toFixed(1)} m (centre ${(n * step).toFixed(1)}), sum k² ds ${cost.toFixed(3)}`);

if (DRY) process.exit(0);
// splice only the line array into the original text, numbers in the file's (Python) style
const fmt = (v) => {
  const r = Math.round(v * 100) / 100 || 0;
  return Number.isInteger(r) ? r.toFixed(1) : String(r);
};
const key = '"line":[';
const s0 = text.indexOf(key);
const s1 = text.indexOf(']', s0);
if (s0 < 0 || s1 < 0 || text.indexOf(key, s0 + 1) >= 0) throw new Error('could not find a single "line" array');
const out = text.slice(0, s0 + key.length) + Array.from(a, fmt).join(',') + text.slice(s1);
const check = JSON.parse(out);
if (check.line.length !== n) throw new Error('line length changed');
fs.writeFileSync(file, out);
console.log('wrote', file);
