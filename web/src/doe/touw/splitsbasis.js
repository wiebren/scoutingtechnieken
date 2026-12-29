// What the splices (./splitsvormen.js) and the takelingen (./takelvormen.js) share. The rope here is not one tube but
// three strands that turn round each other, right-hand laid. Every shape is worked out directly, without a solver:
// a strand is a line of points, always equally long, from out of view to its tip. Lengths are in strand diameters.
export const { PI, cos, sin, hypot } = Math;
export const GR = PI / 180;
export const meng = (a, b, f) => a + (b - a) * f;
export const klem = (x) => Math.min(1, Math.max(0, x));
export const glad = (x) => { const v = klem(x); return v * v * (3 - 2 * v); };
export const mengP = (a, b, f) => a.map((v, i) => v + (b[i] - v) * f);
export const plus = (a, b, f = 1) => a.map((v, i) => v + f * b[i]);
export const min = (a, b) => a.map((v, i) => v - b[i]);
export const af = (a, b) => hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const een = (a) => { const l = hypot(...a) || 1; return a.map((v) => v / l); };
export const lengte = (p) => { let l = 0; for (let i = 1; i < p.length; i++) l += af(p[i], p[i - 1]); return l; };

/** A smooth line through a few points. */
export function vloei(p, n = 8) {
  const uit = [];
  for (let i = 0; i < p.length - 1; i++) {
    const [b, c] = [p[i], p[i + 1]]; const a = p[i - 1] ?? plus(b, min(b, c)); const d = p[i + 2] ?? plus(c, min(c, b));
    const [t1, t2, t3] = [[a, b], [b, c], [c, d]].map(([u, v]) => Math.max(1e-3, Math.sqrt(af(u, v)))).reduce((l, v) => [...l, (l.at(-1) ?? 0) + v], []);
    for (let k = 0; k < n; k++) {
      const t = t1 + ((t2 - t1) * k) / n; const m = (u, v, x, y) => mengP(u, v, (t - x) / (y - x));
      const [a1, a2, a3] = [m(a, b, 0, t1), m(b, c, t1, t2), m(c, d, t2, t3)]; uit.push(m(m(a1, a2, 0, t2), m(a2, a3, t1, t3), t1, t2));
    }
  }
  return [...uit, p.at(-1)];
}
/** The line cut at length l; both parts. */
export function knip(p, l) {
  if (l <= 0) return [[p[0]], p];
  for (let i = 1; i < p.length; i++) { const d = af(p[i], p[i - 1]); if (d < l) { l -= d; continue; } const m = mengP(p[i - 1], p[i], l / (d || 1)); return [[...p.slice(0, i), m], [m, ...p.slice(i)]]; }
  return [p, [p.at(-1)]];
}
/** n points equally far apart along the line, over its first `l`; straight on past its end. */
export function verdeel(p, n, l = lengte(p)) {
  const uit = []; let i = 1; let s = 0; let d = af(p[1], p[0]);
  for (let k = 0; k < n; k++) { const w = (l * k) / (n - 1); while (i < p.length - 1 && s + d < w) { s += d; i++; d = af(p[i], p[i - 1]); } uit.push(mengP(p[i - 1], p[i], d > 1e-9 ? (w - s) / d : 0)); }
  return uit;
}
/** Bends taken a little rounder; `vast(i, n)`: points that stay. */
export function ronder(p, keer, vast = () => false) {
  for (; keer > 0; keer--) p = p.map((q, i) => (i === 0 || i === p.length - 1 || vast(i, p.length) ? q : mengP(q, mengP(p[i - 1], p[i + 1], 0.5), 0.5)));
  return p;
}

/** The bight that stands up between a and b, `l` long, to the side `v`; `weg`: the line that is left when it is pulled out. */
function bocht(weg, l, v) {
  const [a, b] = [weg[0], weg.at(-1)]; const m = mengP(a, b, 0.5); const d = een(min(b, a)); const kaal = lengte(weg);
  if (l <= kaal + 0.02) return weg;
  const maak = (H) => { const W = Math.min(0.3 * H, 2.6); const q = (x, y) => plus(plus(m, d, x), v, y); const g = af(a, b) / 2;
    return vloei([a, q(-g, 0.2 * H), q(-Math.max(g, W), 0.6 * H), q(-0.6 * Math.max(g, W), 0.9 * H), q(0, H), q(0.6 * Math.max(g, W), 0.9 * H), q(Math.max(g, W), 0.6 * H), q(g, 0.2 * H), b], 6); };
  const n = 40; const recht = verdeel(weg, n);
  const lijn = (H) => { const k = glad(H / 1.6); return verdeel(maak(H), n).map((q, i) => mengP(recht[i], q, k)); };
  let [laag, hoog] = [0, l]; for (let i = 0; i < 18; i++) { const h = (laag + hoog) / 2; if (lengte(lijn(h)) < l) laag = h; else hoog = h; }
  return lijn(laag);
}
/**
 * A strand led under or through something, the tip first: the strand follows `weg` up to `a`, stands up in a bight, and
 * goes on along `weg` from `e` with its tip `door` past it. As the tip goes on, the bight is pulled out.
 */
export function steek(weg, L, a, e, v, door) {
  const [vast, rest] = knip(weg, a); const [tussen, verder] = knip(rest, e - a); const q = Math.min(door, L - e);
  const lus = bocht(tussen, L - a - q, v);
  return [...vast, ...lus.slice(1), ...(q > 0.02 ? knip(verder, q)[0].slice(1) : [])];
}
/** From one shape of a strand to another, both as long; `uit`: the part past `vast` (0..1) goes round that way, and so not
 *  through itself or the rope. */
export const vorming = (p, q, f, uit = [0, 0, 0], vast = 0, n = 160) => { const [a, b] = [verdeel(p, n), verdeel(q, n)]; return a.map((v, i) => plus(mengP(v, b[i], f), uit, sin(PI * f) * klem((i / n - vast) / (1 - vast)) ** 1.5)); };

/** The same by turning every bit of it to its new direction, from a start that stays: twine that bends round without a kink. */
export const buiging = (p, q, f, n = 120) => {
  const [a, b] = [verdeel(p, n), verdeel(q, n)]; const uit = [mengP(a[0], b[0], f)];
  for (let i = 1; i < n; i++) { const [u, v] = [min(a[i], a[i - 1]), min(b[i], b[i - 1])]; const l = meng(hypot(...u), hypot(...v), f); uit.push(plus(uit.at(-1), een(mengP(een(u), een(v), f)), l)); }
  return uit;
};

/** Works out the shapes of a piece whose steps have `beeld(f)`: { p: a line per tube, weg?: which are not there, hand? }.
 *  The same as leg() in ./knooplegger.js gives, so ./knoop3d.js can draw it. */
export function* legDirect(knoop) {
  const { stappen } = knoop; const eerst = stappen[0].beeld(0); const STAP = knoop.fijn ?? 0.3;
  const maat = eerst.p.map((p, t) => { const l = knoop.lengtes?.[t] ?? lengte(p); const n = Math.max(6, Math.ceil(l / STAP) + 1); return { n, h: l / (n - 1) }; });
  const maak = ({ p, weg, haak }) => ({ haak, x: p.map((q, t) => Float32Array.from(verdeel(q, maat[t].n).flat())), h: maat.map((m) => m.h), weg });
  const grens = []; stappen.forEach((s, i) => grens.push((grens[i - 1] ?? 0) + s.beelden));
  const uit = { beelden: [maak(eerst)], grens, nul: maat.map(() => 0), fout: stappen.map(() => 0), handen: [eerst.hand ?? []] }; yield uit;
  for (const s of stappen) for (let b = 1; b <= s.beelden; b++) { const r = s.beeld(b / s.beelden); uit.beelden.push(maak(r)); uit.handen.push(r.hand ?? []); yield uit; }
  return uit;
}

// ---- the rope and the strands that are tucked into it ----
export const P = 6;                      // the lay: a strand goes round once in this length
export const R0 = 0.6;                   // the middle of a strand from the middle of the rope
export const TEGEN = 0.3;                // a tucked strand turns this much against the lay
export const D = P / (3 * (1 + TEGEN));  // from one crossing to the next, along the rope
const BUITEN = 1.54; const BINNEN = 0.5; // a strand that lies over another one, and the one below it
const kruis = (m) => (m + 0.5) * D;
const hoed = (x) => (Math.abs(x) < 1 ? (1 + cos(PI * x)) / 2 : 0);

/**
 * A splice round a straight rope, in [r, angle in degrees, s], s along the rope the way the tucks go. Strand j of the
 * rope is at 120 j + 360 s / P; tucked strand i comes to it between two strands of the rope and turns the other way.
 * `eerst`: whether crossing 0 goes over ('over') or under ('onder') the strand of the rope.
 */
export const vlecht = (eerst) => {
  const over = (m) => (m % 2 === 0) === (eerst === 'over');
  return {
    kruis, over,
    /** Strand j of the rope at s; `op(i, m)`: how far (0..1) it has been lifted at crossing m for tucked strand i. */
    touw: (j, s, op) => { let r = R0; for (let m = Math.max(0, Math.floor(s / D - 1.5)); m <= Math.min(5, Math.ceil(s / D + 0.5)); m++) { const o = op((((j + m) % 3) + 3) % 3, m); if (o) r += o * hoed((s - kruis(m)) / D) * ((over(m) ? 0.55 : BUITEN) - R0); } return [r, 120 * j + (360 * s) / P, s]; },
    /** Tucked strand i at s, from crossing 0 on. */
    streng: (i, s) => { const c = cos(PI * (s / D - 0.5)) * (eerst === 'over' ? 1 : -1); return [(BUITEN + BINNEN) / 2 + ((BUITEN - BINNEN) / 2) * c, 60 + 120 * i - (TEGEN * 360 * s) / P, s]; },
  };
};

/** Twine pulled tight round round things: the place at the side `n` (degrees; 0 up, 90 towards you), [y, z]; `bollen`:
 *  the middles [y, z] and thickness of what it goes round. */
export const omhul = (bollen, q, n) => {
  const [c, s] = [cos(n * GR), sin(n * GR)]; let best = null; let ver = -1e9;
  for (const [y, z, r] of bollen) { const d = y * c + z * s + r + q; if (d > ver) { ver = d; best = [y + (r + q) * c, z + (r + q) * s]; } }
  return best;
};
/**
 * Twine wound round something along x: `tot` degrees of it done, of turns `spoed` apart from x0 on. `vorm(x)`: what it goes
 * round there. Before the turns comes `kop` (a line that ends where they start); the rest hangs straight out, `rest(d)` long
 * at most. `richting`: the way it goes along x.
 */
export const wikkel = ({ x0, spoed, n0, vorm, q, draai = 1 }, tot) => {
  const p = []; for (let g = 0; ; g += 6) { const v = Math.min(g, tot); const x = x0 + (spoed * v) / 360; const [y, z] = omhul(vorm(x), q, n0 + draai * v); p.push([x, y, z]); if (g >= tot) break; }
  return p;
};
