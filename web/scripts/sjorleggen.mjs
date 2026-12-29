// Works out the shape of a sjorring: a first path of the rope, as points round the poles, is pulled smooth and pushed
// out of the poles and out of itself. Lengths are in rope diameters; y up, z towards you. Used by ./sjorstanden.mjs.
export const { PI, cos, sin, hypot, sqrt } = Math;
export const GR = PI / 180;
export const meng = (a, b, f) => a + (b - a) * f;
export const mengP = (a, b, f) => a.map((v, i) => v + (b[i] - v) * f);
export const klem = (x) => Math.min(1, Math.max(0, x));
export const glad = (x) => { const v = klem(x); return v * v * (3 - 2 * v); };
export const reeks = (a, b, n, f) => Array.from({ length: n + 1 }, (_, i) => f(meng(a, b, i / n), i / n));
const af = (a, b) => hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** Points equally far apart (about h) along the parts of the path; `deel[k]`: the node where part k starts. */
export function verdeel(delen, h) {
  const lijn = []; const van = []; for (const d of delen) { van.push(lijn.length); lijn.push(...d); }
  const s = [0]; for (let i = 1; i < lijn.length; i++) s.push(s[i - 1] + af(lijn[i], lijn[i - 1]));
  const n = Math.round(s.at(-1) / h) + 1; const uit = []; let j = 1;
  for (let i = 0; i < n; i++) { const w = (s.at(-1) * i) / (n - 1); while (j < lijn.length - 1 && s[j] < w) j++; uit.push(mengP(lijn[j - 1], lijn[j], (w - s[j - 1]) / (s[j] - s[j - 1] || 1))); }
  return { p: uit, deel: van.map((i) => Math.round((s[i] / s.at(-1)) * (n - 1))) };
}

/**
 * Pulls the rope smooth, `keer` times. `palen`: [{ p, v, r }], a point on the axis, its direction and how thick.
 * `houd`: how much a node stays where it was (0..1); `trek(i)`: how hard the rope is pulled there (0..1).
 */
export function leg(p, { palen, h, keer = 200, houd = 0.02, trek = () => 0.5, vast = () => false }) {
  const n = p.length; const begin = p; p = p.map((q) => [...q]); const ver = Math.ceil(2.6 / h);
  for (let k = 0; k < keer; k++) {
    const oud = p.map((q) => [...q]);
    for (let i = 1; i < n - 1; i++) { if (vast(i)) continue; const t = trek(i); for (let c = 0; c < 3; c++) p[i][c] += t * ((oud[i - 1][c] + oud[i + 1][c]) / 2 - oud[i][c]) + (typeof houd === 'function' ? houd(i) : houd) * (begin[i][c] - oud[i][c]); }
    for (let r = 0; r < 3; r++) {
      const vak = new Map(); const sl = (a, b, c) => a * 73856093 ^ b * 19349663 ^ c * 83492791;
      p.forEach((q, i) => { const w = sl(Math.floor(q[0]), Math.floor(q[1]), Math.floor(q[2])); if (!vak.has(w)) vak.set(w, []); vak.get(w).push(i); });
      for (let i = 0; i < n; i++) {
        const q = p[i]; const [a, b, c] = q.map(Math.floor);
        for (let x = a - 1; x <= a + 1; x++) for (let y = b - 1; y <= b + 1; y++) for (let z = c - 1; z <= c + 1; z++) for (const j of vak.get(sl(x, y, z)) ?? []) {
          if (j <= i + ver) continue; const o = p[j]; const d = af(q, o); if (d >= 1 || d < 1e-6) continue;
          const m = (0.5 * (1 - d)) / d * 0.6; for (let e = 0; e < 3; e++) { const v = (q[e] - o[e]) * m; if (!vast(i)) q[e] += v; if (!vast(j)) o[e] -= v; }
        }
      }
      for (const q of p) for (const { p: m, v, r: dik } of palen) {
        const d = q.map((w, c) => w - m[c]); const l = d[0] * v[0] + d[1] * v[1] + d[2] * v[2]; const u = d.map((w, c) => w - l * v[c]); const a = hypot(...u);
        if (a < dik + 0.5 && a > 1e-6) for (let c = 0; c < 3; c++) q[c] += u[c] * ((dik + 0.5) / a - 1);
      }
    }
  }
  return p;
}
/** How close the rope comes to itself and to the poles (1 and 0.5: just touching), and its sharpest bend per node. */
export function meet(p, { palen, h }) {
  let zelf = [9]; let paal = [9]; let knik = [0]; const ver = Math.ceil(2.6 / h);
  for (let i = 0; i < p.length; i++) {
    for (let j = i + ver; j < p.length; j++) { const d = af(p[i], p[j]); if (d < zelf[0]) zelf = [d, i, j]; }
    for (const { p: m, v, r } of palen) { const d = p[i].map((w, c) => w - m[c]); const l = d[0] * v[0] + d[1] * v[1] + d[2] * v[2]; const a = hypot(...d.map((w, c) => w - l * v[c])) - r; if (a < paal[0]) paal = [a, i]; }
    if (i > 0 && i < p.length - 1) { const u = p[i].map((w, c) => w - p[i - 1][c]); const w = p[i + 1].map((q, c) => q - p[i][c]); const g = Math.acos(Math.min(1, (u[0] * w[0] + u[1] * w[1] + u[2] * w[2]) / hypot(...u) / hypot(...w))) / GR; if (g > knik[0]) knik = [g, i]; }
  }
  return { zelf, paal, knik };
}

// ---- pieces of a path ----
export const R = 2.6; export const A = R + 0.5;   // a pole, and rope on it
const plat = (t, b = 0.28) => glad(Math.min(t, 1 - t) / b);
/** A mastworp from -60 to 780 degrees: a turn at a, slanting over the front to b (one rope further), and a turn there.
 *  Both ends lie side by side under that slanting part, each from one side of it to the other: the first comes from
 *  beyond b, the last goes off beyond a. */
export const mastworp = (op, a, b, zin) => [
  ...reeks(-60, 60, 14, (g, t) => op(zin * g, meng(2 * b - a, a, t))),
  ...reeks(60, 300, 26, (g) => op(zin * g, a)).slice(1),
  ...reeks(300, 420, 14, (g, t) => op(zin * g, meng(a, b, t), A + 0.95 * plat(t, 0.24))).slice(1),
  ...reeks(420, 660, 26, (g) => op(zin * g, b)).slice(1),
  ...reeks(660, 780, 14, (g, t) => op(zin * g, meng(b, 2 * a - b, t))).slice(1)];

/** On a standing pole at x: 0 in front, 90 right. */
export const opStaand = (x) => (g, y, r = A) => [x + r * sin(g * GR), y, r * cos(g * GR)];
/** Round two poles together (at -c and c), by the length of the way: 0 in front in the middle, 90 right, 180 at the back. */
export const opBeide = (c) => (g, y, r = A) => {
  const boog = (Math.PI / 2) * r; const heel = 4 * (boog + c); let s = ((((g % 360) + 360) % 360) / 360) * heel; const kant = s > heel / 2 ? -1 : 1; if (kant < 0) s = heel - s;
  if (s < c) return [kant * s, y, r]; if (s > c + 2 * boog) return [kant * (2 * c + 2 * boog - s), y, -r]; const h = (s - c) / r; return [kant * (c + r * sin(h)), y, r * cos(h)];
};
/** Straight on past the last point, bending down. */
export const uiteinde = (l, n = 4) => { const [a, b] = l.slice(-2); const v = b.map((w, c) => w - a[c]); const d = hypot(...v); return [...l, ...reeks(1, n, n, (s) => [b[0] + (s * v[0]) / d, b[1] - 0.09 * s * s, b[2] + (s * v[2]) / d])]; };

