// What the hands do to lay each knot, step by step. A step is `vorm(f)`: the shape of the rope at point f (0..1) of
// it, as control points [x, y, z] in rope diameters (y up, z towards you), and `anker`, the point the hands hold: the
// rope slides past everything else. `hand`: where to show a hand (points of the shape). The last step, `trek`, pulls
// the knot tight. What goes over what follows the drawings in ../../plaatjes/touw.js, where it has been checked.
import { PADEN } from '../../plaatjes/touw.js';
import { kromme } from './knoopsim.js';
import { HAAKKNOPEN } from './haakvormen.js';
import { PLATTINGEN } from './plattingvormen.js';

const { PI, cos, sin } = Math;
const meng = (a, b, f) => a + (b - a) * f;
const glad = (x) => x * x * (3 - 2 * x);
const klem = (x) => Math.min(1, Math.max(0, x));

/** A loose knot of the drawings in diameters, round (mx, my); `dik` the rope there. */
const los = (p, mx, my, hoog = (z) => 0.62 * z, dik = 11) => p.map(([x, y, z = 0]) => [(x - mx) / dik, (my - y) / dik, hoog(z, y)]);

/** The end leads: the rope lies along the path up to `u` (0..1 of its control points) and its tip is there. */
const tot = (p, u) => {
  const q = klem(u) * (p.length - 1); const i = Math.min(p.length - 2, Math.floor(q)); const f = q - i;
  const uit = p.slice(0, i + 1); if (f > 0.02 || i === 0) uit.push(p[i].map((v, k) => meng(v, p[i + 1][k], Math.max(f, 0.05))));
  return { p: uit, anker: uit.length - 1 };
};

/** Kinks taken out of a shape on its way to the next one: `sterk` times every bit of the rope goes halfway to the middle
 *  of its neighbours (0: the shape as it is). `niet` [van, tot]: control points that stay as they are, such as a knot
 *  that is tight already. The held points keep their place along the rope. */
const STUK = 0.7;
const rondAf = (vorm, sterk, niet) => {
  if (sterk < 0.02) return vorm;
  const q = kromme(vorm.p); const s = [0]; for (let i = 1; i < q.length; i++) s.push(s[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1], q[i][2] - q[i - 1][2]));
  const dicht = (v) => Math.abs(v[0]) < 22 && Math.abs(v[1]) < 22; let [a, b] = [q.findIndex(dicht), q.findLastIndex(dicht)];
  a = Math.max(0, a); if (b < 0) b = q.length - 1;
  const n = Math.ceil((s[b] - s[a]) / STUK); let i = a; const vast = [];
  let p = Array.from({ length: n + 1 }, (_, k) => {
    const d = s[a] + ((s[b] - s[a]) * k) / n; while (i < b - 1 && s[i + 1] < d) i++;
    vast.push(k === 0 || k === n || (niet && i >= niet[0] * 24 && i < niet[1] * 24)); const g = klem((d - s[i]) / (s[i + 1] - s[i] || 1)); return q[i].map((v, c) => meng(v, q[i + 1][c], g));
  });
  for (let rest = sterk; rest > 0; rest--) { const w = 0.5 * Math.min(1, rest); p = p.map((v, k) => (vast[k] ? v : v.map((x, c) => x + w * ((p[k - 1][c] + p[k + 1][c]) / 2 - x)))); }
  const voor = a > 0 ? [q[0]] : []; const na = b < q.length - 1 ? [q.at(-1)] : [];
  const uit = { p: [...voor, ...p, ...na] };
  for (const [naam, plek] of Object.entries(vorm)) if (naam !== 'p') { const w = Math.min(s.length - 1, plek * 24); const w0 = Math.floor(w); const d = s[w0] + (w - w0) * ((s[w0 + 1] ?? s[w0]) - s[w0]); uit[naam] = Math.min(uit.p.length - 1, Math.max(0, voor.length + ((d - s[a]) / (s[b] - s[a])) * n)); }
  return uit;
};
/** 0 at the start and the end of a step, 1 from `in1` to `uit1`. */
const tussenin = (f, in1 = 0.2, uit1 = 0.8) => Math.min(glad(klem(f / in1)), glad(klem((1 - f) / (1 - uit1))));

// ---- trompetsteek: all of it in the middle of the rope ----
const L = 8;                                     // half the length of the three parts
const LUS_VER = 5.6; const LUS_OP = 4.6;         // the lusje: this far outside the bight, and then over it

/** The rope laid in an S: the middle part turned round by `a` (0 = straight, PI = three parts). */
function ess(a) {
  const b = ((1 - cos(a)) / 2) * (1 + 1.1 * sin(a)); const u = [-cos(a), sin(a)]; const n = [-u[1], u[0]];
  const pt = (x, y) => [L * x * u[0] + y * n[0], L * x * u[1] + y * n[1], 0];
  const half = [[-60, 2 * b, 0], [-L - 9, 2 * b, 0], pt(meng(1.3, 0.72, b), 2 * b), pt(meng(1.12, 0.98, b), 1.75 * b), pt(1.02, b), pt(0.96, 0.25 * b), pt(0.72, 0), pt(0.3, 0)];
  return [...half, [0, 0, 0], ...half.toReversed().map(([x, y, z]) => [-x, -y, z])];
}
/** The left end with a lusje in the standing part: `d` how deep the bight for it hangs, `t` how far it is turned,
 *  `k` how far it is drawn tight. It is turned past flat: its sides cross at the top, the side of the parts over the
 *  standing part, and below that they change places, front and back. So the rope hooks behind itself once the bight is
 *  through it (a half hitch); turned only half round it would be a plain turn, which pulls straight. */
function lusje(cx, d, t, k = 0) {
  const h = meng(1.2, 1.36, k) * PI * t; const w = meng(1.75, 1.2, k); const [c, s] = [cos(h), sin(h)];
  const y = (v) => meng(2, v, d); const x = (v) => cx + w * v * c; const z = (v) => w * v * s; const om = klem(t * 1.6 - 0.6);
  return [[-60, 2, 0], [cx - 7, 2, 0], [cx - meng(3.6, 2.4, t), 2, -0.3 * om], [x(-1), y(meng(1, 1.6, om)), meng(z(-1), 0, om)], [x(-1), y(-1), z(-1)], [x(-0.72), y(-3.4), z(-0.72)], [cx, y(-4.2), 0],
    [x(0.72), y(-3.4), z(0.72)], [x(1), y(-1), z(1)], [x(1), y(meng(1, 1.5, t)), meng(z(1), 0.5, om)], [cx + meng(3.6, -0.6, t), meng(2, 3.2, t * d), 0.9 * t], [cx + meng(5, 2, t), meng(2, 2.9, t * d), 0.3 * t], [cx + 5.4, 2, 0]];
}
/** The three parts with the lusjes: per side { d, t, over }; no `d`: no lusje yet. */
function trompet(links, rechts) {
  const kant = ({ d = 0, t = 0, over = 0, k = 0 }) => {
    if (!d) return ess(PI).slice(0, 8);
    return [...lusje(-L - LUS_VER + over * (LUS_VER + LUS_OP - 1), d, t, k), ...ess(PI).slice(2, 8)];
  };
  const a = kant(links); const b = kant(rechts).toReversed().map(([x, y, z]) => [-x, -y, z]);
  // drawn tight, the three parts come together
  const dicht = meng(1, 0.56, links.k ?? 0);
  return { p: [...a, [0, 0, 0], ...b].map(([x, y, z]) => [x, y * dicht, z]), anker: a.length };
}
const AF = { d: 1, t: 1, over: 1 };
const opbouw = (f) => ({ d: klem(f * 2.2) || 0.001, t: klem(f * 1.8 - 0.8) });

// ---- vlinderknoop: round the hand (the drawing's points, before the loop is pulled) ----
const V = ([x, y, z]) => [x * 0.16, 1.5 - y * 0.125, z * (z < 0 ? 1.6 : 1.15)];
const VL_A = [[-98, 20, 1], [-60, 20, 1], [-40, 20, 1], [0, 20, 1], [40, 20, 1], [46, 16, 0], [46, 10, -0.4], [40, 8, -1], [0, -4, -1], [-40, -16, -1], [-48, -19, 0], [-38, -19, 1]];
const VL_B = [[38, -19, 1], [48, -19, 0], [40, -16, -1.6], [0, 6, -2], [-40, 28, -1.6], [-48, 30, 0], [-40, 28, 1], [0, 28, 1], [40, 28, 1], [98, 28, 1]];
const WIKKEL = [...VL_A, [-14, -19, 1], [14, -19, 1], ...VL_B].map(V);
const vlinder = (q, r) => {
  // q: the turn at the fingertips over the other two; r: under them and out again
  const ya = meng(-19, 50, q); const y = (f) => meng(-19, ya, f); const yb = meng(ya, -92, r); const z = (v) => meng(1, v, klem(q * 3));
  const half = [[-31, y(0.18), z(1.9)], [-27, y(0.5), z(2.2)], [-24, y(0.8), z(2.2)], [-19, y(0.96), z(1.8)]];
  if (r > 0) half.push([-14, meng(ya, yb, 0.02) + 2, 1.1], [-10.5, meng(ya, yb, 0.16), 0.45], [-11, meng(ya, yb, 0.45), 0.4], [-12, meng(ya, yb, 0.75), 0.4], [-7, meng(ya, yb, 0.96), 0.4]);
  else half.push([-9, y(1), z(1.5)]);
  const links = [...VL_A, ...half];
  return { p: [...links, [0, r > 0 ? yb : y(1) + 0.5, r > 0 ? 0.4 : z(1.4)], ...half.toReversed().map(([a, b, c]) => [-a, b, c]), ...VL_B].map(V), anker: links.length };
};
/** Wound on up to `u`; the rest of the rope goes straight on from there. */
const gewikkeld = (u) => { const w = tot(WIKKEL, u); return { p: w.p, anker: 0 }; };

const ACHT = los(PADEN.achtknoop, 150, 80);
const PAAL = los(PADEN.paalsteek, 125, 131);
const MW = 13 / 11; const mastHoog = (z) => Math.sign(z) * (Math.min(Math.abs(z), 1) * (MW + 0.55) + Math.max(Math.abs(z) - 1, 0) * 1.1);
const MAST = los(PADEN.mastworp, 160, 96, mastHoog).toReversed();
const langs = (p, van, naar) => ({ houd: 'tip', recht: true, vorm: (f) => tot(p, meng(van, naar, f)) });

/** The lusje of the paalsteek, made in the standing part with one hand while the other holds the end: a bight is
 *  pushed down, and turned half round so that its two sides cross, the side of the end on top. */
const paalLus = (f) => {
  const naar = tot(PAAL, 0.49).p; const n = naar.length - 1; const zak = glad(klem(f * 2)); const h = PI * (1 - glad(klem((f - 0.42) / 0.58)));   // h: how far it still has to turn
  const [ex, ey] = naar[n]; const zij = (1 + cos(h)) / 2;
  // the sides of the bight where they come together, before it is turned: next to each other
  const naast = { 3: -0.5, 4: -0.8, 17: 2.75, 18: 3, 19: 3.4, 20: 3.9 };
  return { p: naar.map(([x, y, z], i) => {
    const g = i / n; const recht = [(1 - g * g) * -0.5 + g * g * ex, (1 - g) ** 2 * 11.7 + 2 * g * (1 - g) * ey + g * g * ey];
    const om = i > 4 && i < 17; const bx = om ? x * cos(h) : meng(naast[i] ?? x, x, zij);
    return [meng(recht[0], bx, zak), meng(recht[1], y, zak), z * zij - (om ? 0.8 * x * sin(h) * zak : 0)];
  }), anker: n };
};

// ---- mastworp of two loops, over the end of a standing pole ----
// Here y is up along the pole. `h1`, `h2`: how high the loops are, `x2`: how far the second one still is to the side,
// `f1`, `f2`: how far each has been made. The second goes under the first, so the rope between them lies over both ends.
const LUS = 3.1; const LIJN = 2.4;
const lussen = ({ h1, h2, x2, f1 = 1, f2 = 1 }) => {
  const ring = (cx, h, f, van, tot, buiten) => Array.from({ length: 13 }, (_, i) => {
    const a = PI * meng(van, tot, i / 12); const voor = buiten(i / 12);
    return [cx + meng(LIJN * (a - PI), (LUS + voor) * sin(a), f), h + 0.6 * f * (a / PI - 1), meng(LUS + voor, (LUS + voor) * cos(a), f)];
  });
  const p = [[-60, h1 - 0.6 * f1, LUS], [-14, h1 - 0.6 * f1, LUS], ...(f1 > 0.9 ? [[-5, h1 - 0.6 * f1, LUS]] : []), ...ring(0, h1, f1, 0.02, 1.72, (u) => klem(u * 4 - 3) * 1.1)];
  const anker = p.length - 7; const uit = LUS + 1.15;
  if (f2 === null) { p.push([meng(LIJN * PI, -0.6, f1), h1 + 0.6 * f1, uit], [meng(20, 5, f1), h1 + 0.6 * f1, uit], [60, h1 + 0.6 * f1, uit]); return op({ p, anker }); }
  const a = h1 + 0.6; const b = h2 - 0.6 * f2;
  p.push([-0.8, meng(a, b, 0.3), uit], [meng(2, x2 + 0.8, f2), meng(a, b, 0.7), uit]);
  p.push(...ring(x2, h2, f2, 0.28, 1.98, (u) => klem(1 - u * 4) * 1.1 + (1 - f2) * 1.1));
  p.push([x2 + meng(LIJN * PI + 3, 5, f2), h2 + 0.6 * f2, meng(uit, LUS, f2)], [x2 + 14, h2 + 0.6 * f2, meng(uit, LUS, f2)], [60, h2 + 0.6 * f2, meng(uit, LUS, f2)]);
  return op({ p, anker, tweede: anker + 6 + 2 + 7 });
};
/** From y along the pole to x along the pole, as the pole lies in ./knoopsim.js. */
const op = ({ p, ...rest }) => ({ p: p.map(([x, y, z]) => [y, -x, z]), ...rest });
const HOOG = 9.5;                               // the loops are made this far above where they end up

// ---- halve steek and slipsteek, round a standing pole at x = -9 ----
const steekLos = (p) => los(p, 159, 92, mastHoog);
const HALF = steekLos(PADEN.halveSteek);
const OM_PAAL = HALF.slice(0, 11);                                    // round the pole, back to in front of it
/** The slipsteek: the end is folded double and that bight goes down through; `d` how far (0..1). How high a part of the
 *  bight lies depends only on where it is: over the standing part, and lower down behind the rope from the pole. */
const slip = (d) => {
  const top = meng(12, 4.8, d); const onder = meng(4.8, -4.8, d); const tip = meng(21, 7, d);
  const hoog = (y) => meng(-1.15, 1.15, glad(klem((y + 1.5) / 3.2)));
  const been = (x1, x2, y1, y2) => [0, 1, 2, 3, 4, 5].map((i) => { const y = meng(y1, y2, i / 5); return [meng(x1, x2, i / 5), y, hoog(y)]; });
  const p = [...OM_PAAL, [-3.7, -1.8, 1.1], [-1.2, -1.5, 0.4], [0.5, 0, 0], [0.6, 2, -1.1], [0.4, top - 2.2, 0], [-1, top, 0.6], ...been(-2.3, -2.9, top - 1.8, onder + 1.2),
    [-3.3, onder + 0.3, hoog(onder)], [-4, onder, hoog(onder)], [-4.7, onder + 0.3, hoog(onder)]];
  return { p: [...p, ...been(-5.1, -4.6, onder + 1.2, tip)], anker: p.length - 2 };
};
const SLIP = slip(0).p;
/** A knot round a standing pole that does not stop: the steps as above, turned with op(). */
const rechtop = (st) => (st.vorm ? { ...st, vorm: (f) => op(st.vorm(f)) } : st);

// ---- leeuwerikskop: laid with one end, the other end is fixed ----
const LK = 1.45; const LH = LK + 0.6;
const LEEUW = [[-1.2, -60, LH], [-1.2, -8, LH], [-1.2, -4, LH], [-1.2, 0, LH], [-1.3, 1.45, 1.45], [-1.5, LH, 0], [-1.7, 1.45, -1.45], [-2, 0, -LH], [-2.6, -2.4, -1.5], [-2.8, -3.6, 0.4],
  [-1.8, -3.5, LH + 0.9], [0, -3.3, LH + 1.25], [1.8, -3.5, LH + 0.9], [2.8, -3.6, 0.4], [2.6, -2.4, -1.5], [2, 0, -LH], [1.7, 1.45, -1.45], [1.5, LH, 0], [1.3, 1.45, 1.45],
  [1.2, 0, LH], [1.2, -2, LH], [1.2, -3.5, LH], [1.2, -6, LH], [1.2, -9.5, LH]];
const stukje = (p, van, naar) => langs(p, van / (p.length - 1), naar / (p.length - 1));

// ---- vrachtrijdersteek: a loop that is there already (a vlinderknoop, tight), and all the rope after it ----
// The knot is fixed in the rope: what the end needs comes from the slack, that hangs out to the right. Pulled tight
// (`span` 1) every part lies in the line of its force: the load straight up, the rest down. The knot turns with it, until
// the line to the load, the loop and the line to the fixed point pull in balance; the loop bends down from its side.
const VPAAL = -13.8; const VROND = 1.4; const VDRAAI = 1.62; const VBOCHT = 2;
const VH = PADEN.vlinderVast[0][1];
const vk = (span) => {
  const t = VDRAAI * span; const [mx, my] = [2.2 * span, 9.5];
  const k = PADEN.vlinderVast.map(([x, y, z]) => {
    const s = y - VH; const l = Math.max(0, s - 2); const h = t - Math.min(t + 0.14 * span, l / VBOCHT); const b = Math.min(s, 2); const boog = t - h;
    // down the middle of the loop: the straight bit in the knot, the bend, and straight down
    const cx = -b * sin(t) - VBOCHT * (cos(h) - cos(t)); const cy = -b * cos(t) - VBOCHT * (sin(t) - sin(h)) - Math.max(0, l - boog * VBOCHT) * cos(h);
    const sx = -Math.max(0, l - boog * VBOCHT) * sin(h); const w = x * (1 - 0.3 * span * klem(l / 3));
    return [mx + cx + sx + w * cos(h), my + cy - w * sin(h), -z];
  });
  // the rope just outside the knot: straight up to the load, and straight to the fixed point
  const naar = (i, van, [ex, ey, ez]) => { const [a, p] = [k[van], k[i]]; const g = Math.hypot(p[0] - a[0], p[1] - a[1]) / Math.hypot(ex - a[0], ey - a[1]); return p.map((v, c) => meng(v, meng(a[c], [ex, ey, ez][c], g), span)); };
  const eerste = PADEN.vlinderVast.findIndex(([x]) => x > -4); const laatste = PADEN.vlinderVast.findLastIndex(([x]) => x < 4);
  return k.map((p, i) => (i < eerste ? naar(i, eerste, [k[eerste][0], 60, 0]) : i > laatste ? naar(i, laatste, [3.4, VPAAL + 2, VROND]) : p));
};
const omPunt = ([bx, by]) => [[4.2, VPAAL + 7, VROND], [3.4, VPAAL + 2, VROND], [3.3, VPAAL, VROND], [3, VPAAL - VROND, 0], [2.7, VPAAL, -VROND], [2.4, VPAAL + 2, -VROND], [meng(bx + 0.4, 2.4, 0.3), by - 3.5, -1.2], [bx + 0.5, by - 0.6, -1.15],
  [bx + 0.3, by + 0.9, -0.8], [bx, by + 1.7, 0.1], [bx - 0.4, by + 0.9, 1], [bx - 0.6, by - 0.6, 1.2], [bx - 0.7, by - 3, 0.8], [bx - 0.7, by - 7, 0.5]];
const lang = (p) => p.reduce((a, q, i) => (i ? a + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1], q[2] - p[i - 1][2]) : 0), 0);
const laagst = (p) => p.reduce((a, q, i) => (q[1] < p[a][1] ? i : a), 0);
/** From the knot to the fixed point, hanging out by `bol` when there is slack, and on along the way of the end. */
const spanlijn = (knoop, u, bol, span) => {
  const [a, b] = [knoop.at(-1), knoop.at(-2)]; const l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; const [sx, sy] = [a[0] + (a[0] - b[0]) / l, a[1] + (a[1] - b[1]) / l - 0.4 * (1 - span)];
  const [ux, uy] = [meng(sx, a[0] + (3.4 - a[0]) * 0.06, span), meng(sy, a[1] + (VPAAL + 2 - a[1]) * 0.06, span)];
  const p = (g, w, dy = 0) => [meng(ux, 3.4, g) + w * bol, meng(uy, VPAAL + 2, g) + dy * bol, meng(0.5 * a[2], VROND, g)];
  return [a, p(0, 0.25, 0.08), p(0.38, 1), p(0.72, 0.6), p(0.88, 0.12), ...tot(omPunt(knoop[laagst(knoop)]), u).p.slice(1)];
};
const SLAP = 5; const VLENGTE = lang(spanlijn(vk(0), 1, SLAP, 0));
const vrachtMet = (u, bol, span = 0) => {
  const k = vk(span); const [x, y] = k[0];
  return { p: [[meng(-9.5, x, span), 60, 0], [meng(-9.5, x, span), meng(17, y + 5, span), 0], [meng(-8.6, x, span), meng(12.5, y + 2, span), 0], ...k, ...spanlijn(k, u, bol, span).slice(1)], anker: 3 + laagst(k) };
};
/** The end as far as `u` along its way, the slack as wide as the length of the rope asks. */
const vracht = (u) => {
  let a = 0; let b = 60; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (lang(spanlijn(vk(0), u, m, 0)) < VLENGTE) a = m; else b = m; }
  return vrachtMet(u, a);
};
const spanlijnStap = (van, naar) => ({ recht: true, vorm: (f) => vracht(meng(van, naar, f) / 13) });

// ---- rondtorn with two halve steken, round a lying pole at y = 6 ----
const RT = los(PADEN.rondtorn, 130, 106, (z, y) => (y < 75 ? mastHoog(z) : 0.62 * z));

// ---- timmersteek, round a thick beam; the twists lie round the part that comes up in front of it ----
const TM = los(PADEN.timmer, 150, 100, (z) => (z <= 0 ? 3.45 * z : z <= 0.5 ? 6.9 * z : z <= 1 ? 3.45 + 1.9 * (z - 0.5) : 4.4 + 1.05 * (z - 1)), 10);

// ---- laid with the rope double: the bight leads, two strands lie side by side behind it ----
const afstand = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** A path with its points at even distances; `bij(i)` how far along control point `i` is. */
const spoor = (p) => {
  const q = kromme(p); const s = [0]; for (let i = 1; i < q.length; i++) s.push(s[i - 1] + afstand(q[i], q[i - 1]));
  const op1 = (l) => { let i = 1; while (i < q.length - 1 && s[i] < l) i++; const g = klem((l - s[i - 1]) / (s[i] - s[i - 1] || 1)); return q[i - 1].map((v, c) => meng(v, q[i][c], g)); };
  return { op: op1, bij: (i) => s[Math.min(q.length - 1, Math.round(i * 24))], lengte: s.at(-1) };
};
const NAAST = 0.56;
/** The two strands along `sp` up to length `l`, and the round of the bight after it. */
const dubbel = (sp, l) => {
  const links = []; const rechts = []; const vanaf = sp.bij(1) - 4; const n = Math.max(2, Math.round((l - vanaf) / 1.1)); let u;
  for (let i = -1; i <= n; i++) {
    const g = i < 0 ? 0 : vanaf + ((l - vanaf) * i) / n; const [a, m, b] = [sp.op(Math.max(0, g - 0.3)), sp.op(g), sp.op(Math.min(l, g + 0.3))]; const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    u = [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; links.push([m[0] - NAAST * u[1], m[1] + NAAST * u[0], m[2]]); rechts.push([m[0] + NAAST * u[1], m[1] - NAAST * u[0], m[2]]);
  }
  return { links, rechts, m: sp.op(l), u };
};
const bocht = (sp, l, open = 0) => {
  const { links, rechts, m, u } = dubbel(sp, l); const oog = (f, g) => [m[0] + u[0] * f - u[1] * g, m[1] + u[1] * f + u[0] * g, m[2]];
  return { p: [...links, oog(1.3 + open, 0.8 + 0.7 * open), oog(2.4 + 1.7 * open, 0.75 + 0.75 * open), oog(3 + 2.2 * open, 0), oog(2.4 + 1.7 * open, -0.75 - 0.75 * open), oog(1.3 + open, -0.8 - 0.7 * open), ...rechts.toReversed()], anker: links.length + 2 };
};
const bochtStap = (sp, van, naar, open = 0) => ({ recht: true, vorm: (f) => bocht(sp, meng(van, naar, f), open * glad(klem(3 * f - 2))), hand: ['anker'] });

// ---- dubbele achtknoop: the achtknoop with the rope double, the bight is the loop ----
const DA = spoor([[-60, 0, 0], ...ACHT.slice(0, -1).map(([x, y, z]) => [1.3 * x - 4, 1.4 * y, 1.5 * z]), [9.5, 0, 0]]);
// the same, laid with the end, through a fixed ring: the ring lies aslant, and the loop goes round it, in front of it on the way in
const DRING = { x: 16.4, R: 4, r: 0.65, kant: -PI / 4 };         // its middle, how wide, how thick, and how far it is turned over round x
const TERUG = spoor(bocht(DA, DA.lengte, 1).p.slice(0, -1).map(([x, y, z]) => [x, y, z + y * glad(klem((x - 9.5) / 2))]));
const EIND = (() => { let l = TERUG.lengte; while (TERUG.op(l)[0] < -12) l -= 0.25; return l; })();
const terugStap = (van, naar) => ({ houd: 'tip', recht: true, vorm: (f) => { const l = meng(van, naar, f); const p = [TERUG.op(0)]; const n = Math.max(2, Math.round((l - 40) / 1.1)); for (let i = 0; i <= n; i++) p.push(TERUG.op(40 + ((l - 40) * i) / n)); return { p, anker: p.length - 1 }; } });

// ---- dubbele paalsteek: the paalsteek with the rope double; the bight goes round everything instead of round the standing part ----
const DP = spoor([[-0.5, 60, 0], ...PAAL.slice(0, 33).map(([x, y, z], i) => [1.2 * x, y > -3 ? 1.2 * y : y - 0.6, (i < 24 || i > 30 ? 1.7 : 1) * z]), [-3, 6, 1.7], [-3, 9, 1.4]]);
/** The bight led to `naar`, held up on the way: over what lies there. */
const overStap = (sp, van, naar, hoog) => { const st = bochtStap(sp, van, naar); return { ...st, vorm: (f) => { const v = st.vorm(f); const h = hoog * tussenin(f, 0.7, 0.88); return { ...v, p: v.p.map(([x, y, z], i) => [x, y, z + h * glad(klem(1 - (Math.abs(i - v.anker) - 2) / 5))]) }; } }; };
const DPV = DP.bij(34);                                        // the bight is up through the lusje
// the way of the middle of the bight: up, towards you and down, under the loops, and up again behind it all; and how wide it is open
const WEG = [[-3, 9.2, 1.4, 0.8], [-2, 11, 5, 3.5], [0.5, 4, 9, 9], [1, -8, 6, 9.8], [1, -15.5, 0, 9.8], [1, -8, -6, 9.8], [1, 3, -5, 9.8], [0.8, 7.5, -4, 8.5], [-0.4, 9, -1.7, 2.8]];
const over = (f) => {
  const { links, rechts } = dubbel(DP, DPV - 0.8); const q = f * (WEG.length - 1); const i = Math.min(WEG.length - 2, Math.floor(q)); const g = q - i;
  const at = (k) => WEG[Math.min(WEG.length - 1, Math.max(0, k))];
  const [x, y, z, w] = WEG[i].map((v, c) => { const [a, d, e] = [at(i - 1)[c], at(i + 1)[c], at(i + 2)[c]]; return v + 0.5 * g * (d - a + g * (2 * a - 5 * v + 4 * d - e + g * (3 * (v - d) + e - a))); });
  const [l, r] = [links.at(-1), rechts.at(-1)]; const o = klem(f * 5); const voor = 2.6;
  const zij = (b, kant) => { const sx = x + kant * w; return [
    [meng(b[0], sx, 0.3 * o), meng(b[1] + 1, b[1] + 0.9, o), meng(b[2], voor, o)],
    [meng(b[0], sx, meng(0.6, 0.72, o)), meng(b[1] + 2, meng(b[1], y, 0.16) + 0.6 * o, o), meng(b[2], meng(voor, z, 0.25), o)],
    [sx, meng(b[1], y, 0.55), meng(voor, z, 0.62)],
    [x + kant * w * 0.78, meng(b[1], y, 0.9), z]]; };
  const [a, b] = [zij(l, -1), zij(r, 1)];
  return { p: [...links, ...a, [x, y, z], ...b.toReversed(), ...rechts.toReversed()], anker: links.length + a.length };
};

// ---- prusikknoop: a loop of thin rope round a thick one ----
// Here y is up along the thick rope. The closed end of the loop goes round `n` times, every time through the loop
// itself, inside the turns before; `ver` how far the open loop still hangs out to the left, `k` how far it is drawn up.
const PR = 1.25; const PRO = PR + 0.52;
const prusikMet = (n, ver, k, uit) => {
  const h = 0.56 + 1.04 * n; const half = []; const wijd = Math.max(h, 2.6);
  const rond = (graden, ro, y) => { const a = (graden * PI) / 180; return [ro * sin(a), y, ro * cos(a)]; };
  const los1 = [[-ver, 0, PRO + 0.4], [-ver + 0.3, 0.5 * wijd, PRO + 0.4], [-ver + 1.7, 0.92 * wijd, PRO + 0.3], [meng(-ver + 1.7, 0, 0.55), meng(wijd, h, 0.6), PRO + 0.1]];
  const vast1 = [rond(-40, PRO + 1.1, 0), rond(-40, PRO + 1.1, h * 0.5), rond(-36, PRO + 0.95, h - 0.6), rond(-20, PRO + 0.3, h - 0.05)];
  half.push(...los1.map((p, i) => p.map((v, c) => meng(v, vast1[i][c], k))));
  const m = Math.max(1, Math.ceil(n * 10)); for (let i = 0; i <= m; i++) half.push(rond((360 * n * i) / m, PRO, 0.56 + 1.04 * n * (1 - i / m)));
  const a = 2 * PI * n; const [ex, ez] = [PRO * sin(a), PRO * cos(a)]; const weg = (d, y) => [ex + d * cos(a), y, ez - d * sin(a) + 0.12 * Math.min(d, 6)];
  half.push(weg(uit * 0.5, 0.6), weg(uit, 0.85), weg(uit + 1.1, 0.75));
  return { p: [...half, weg(uit + 1.7, 0), ...half.toReversed().map(([x, y, z]) => [x, -y, z])], anker: half.length };
};
const PLENGTE = () => lang(prusikMet(3, 5, 0, 7).p);
const zoek = (f, doel, tot1) => { let a = 0; let b = tot1; for (let i = 0; i < 26; i++) { const m = (a + b) / 2; if (f(m) < doel) a = m; else b = m; } return a; };
const PL = PLENGTE();
const prusik = (n, uit = 1.6) => op(prusikMet(n, zoek((v) => lang(prusikMet(n, v, 0, uit).p), PL, 60), 0, uit));
const prusikVast = (k) => op(prusikMet(3, 5 - 2.5 * k, k, zoek((v) => lang(prusikMet(3, 5 - 2.5 * k, k, v).p), PL, 60)));

const samen = (paden, van, naar) => ({ houd: 'tip', recht: true, vorm: (f) => paden.map((p, t) => tot(p, meng(van[t], naar[t], f))) });
const PLAT = PADEN.plat.map((p) => los(p, 158, 92, undefined, 13));
// the thick rope as a U, the thin one close to its bend; z as high as both ropes together are thick
const SCHOOT = [
  [[-60, 2.4, 0], [-12, 2.4, 0], [-4, 2.4, 0], [1, 2.4, 0], [4.4, 2.3, 0], [6.4, 1.6, 0], [7.2, 0, 0], [6.4, -1.6, 0], [4.4, -2.3, 0], [1, -2.4, 0], [-4, -2.4, 0], [-8.5, -2.4, 0]],
  [[60, 0, -1.4], [12, 0, -1.4], [8.6, 0, -1.4], [6.8, 0, -1.3], [5.6, 0, 0.3], [4.6, -0.6, 1.5], [3.4, -1.7, 1.75], [2.5, -2.8, 1.5], [1.9, -3.9, 0], [1.7, -2.6, -1.45], [1.6, 0, -1.45], [1.7, 2.6, -1.45], [2, 3.9, 0],
    [2.9, 2.9, 1.5], [3.7, 1.6, 1.4], [4.1, 0.5, 0.5], [4.3, -0.7, 0.2], [4.5, -2.4, 1.4], [4.6, -4.4, 1], [4.8, -8, 0.6]],
];

// ---- galeisteek: a loop with the end behind it, laid over the rope to the load ----
// [x, y, z, how far the point is off to the right as long as the loop still lies beside the rope]
const GALEI = [
  [0, -16, 0], [0, -9, 0], [0, -5.6, -0.5], [0, -3, 0.2], [0, 0, 0.5], [-0.1, 2.4, 0.1], [-0.7, 4.5, -0.5], [-1.4, 6.4, 0], [-0.9, 8.1, 0.3], [0.9, 8.9, 0.5],
  [3.1, 8, 0.2, 0.5], [4.8, 5.8, 0, 0.9], [5.2, 3, -0.2, 1], [5.2, 0, -0.5, 1], [4.9, -3, -0.2, 1], [3.3, -5, 0.3, 1], [0, -5.7, 0.5, 1], [-3.3, -5, 0.3, 1], [-4.9, -3, -0.2, 1], [-5.2, 0, -0.5, 1],
  [-4.8, 2.3, 0, 0.95], [-3.2, 3.8, 0.4, 0.75], [-0.8, 4.9, 0.5, 0.41], [0.4, 6.6, 0, 0.17], [0.9, 8.8, -0.5], [1.1, 11, 0], [1.1, 13.5, 0]];
/** `op` 0..1: how far the loop has been laid over the rope; `k` how far the parts lie apart in height, for the stick. */
const galei = (op, k = 0) => GALEI.map(([x, y, z, w = 0]) => [x + 7 * w * (1 - op), y, z * (Math.abs(y) < 4 ? meng(1, 3.6, k) : 1) + 2.2 * w * sin(PI * op)]);

// ---- treksteek: three bights, each through the one before; the branch is at y = 0 ----
// b1: bight 1 comes up behind the branch and hangs over the front; b2, b3: bight 2 of the end with the load and bight 3
// of the other end come up in front of the branch, through the bight before. Below 0 a bight is not there yet.
const trek3 = (b1, b2, b3, vast = 0) => {      // `vast`: pulled tight, round the branch
  const P = (x, y, z) => [(x - 160) / 9, (124 - y) / 9, z];
  const op1 = meng(215, 0, b1) + 20 * vast; const naarVoren = glad(klem(b1 * 2.5 - 1.5));
  /** One side, from the bight over the branch down: straight behind the branch, or up again as a bight in front of it. */
  const kant = (b, [x0, xa, xb, xc, xd], top0, zBoog, zBoven) => {
    const recht = [P(x0, 100 + op1 + 2 * vast, -1.75), P(x0, 124 + op1 - 12 * vast, -1.75)];
    if (b <= 0) return [...recht, P(x0, 200 + op1, -1.6), P(x0, 800, -1.6)];
    const m = klem(b * 3); const onder = meng(300, 156 - 8 * vast, glad(klem(b * 1.4))); const top = meng(275, top0, b); const been = Math.max(top + 24, 60);
    const uit = [...recht, P(x0, onder - 12, -1.2), P(meng(x0, (x0 + xa) / 2, m), onder, 0), P(meng(x0, xa, m), Math.min(onder - 14, 142), 1.75)];
    const op2 = (x, y) => P(x, y, y > 100 ? 1.75 : y > 60 ? zBoven : zBoog);
    if (onder - 14 > 142) uit[uit.length - 1] = P(meng(x0, xa, m), onder - 14, 1.75);
    for (const y of [124, 96, 74, 56, 40, 24]) if (y > top + 8 && y < onder - 30) uit.push(op2(xa, y));
    uit.push(op2(xb, top + 5), op2((xb + xc) / 2, top), op2(xc, top + 5)); const plek = uit.length - 2;
    for (const y of [24, 40, 56, 74, 96, 124, 160]) if (y > top + 8) uit.push(op2(xd, y));
    uit.push(P(xd, Math.max(been, 330), 1.75), P(xd, 800, 1.75)); uit.plek = plek; return uit;
  };
  const boog = [[206, 84, 0], [196, 76, 1.1], [178, 74, 1.2], [160, 74, 1.2], [142, 74, 1.2], [122, 77, 1.1], [113, 86, 0]].map(([x, y, z]) => P(160 + (x - 160) * (1 - 0.18 * vast), y + op1, meng(-1.75, z, naarVoren)));
  const last = kant(b2, [210 - 9 * vast, 185 - 2 * vast, 180, 141, 135 + 2 * vast], 36 + 26 * vast, 0.9, 0); const los1 = kant(b3, [110 + 9 * vast, 150, 152, 168, 170], 12 + 18 * vast, -0.3, 2.3);
  return { p: [...last.toReversed(), ...boog, ...los1], anker: last.length + 3, twee: last.length - 1 - (last.plek ?? 0), drie: last.length + boog.length + (los1.plek ?? 0) };
};
const bochtOp = (vorm, hand) => ({ recht: true, vorm, ...(hand && { hand }) });

// ---- gareelsteek: a loop with the rope behind it, and the left side of the loop pulled out to the right ----
const gareel = (weg, lus) => {
  const P = ([x, y, z]) => [(x - 160) / 10, (120 - y) / 10, 0.7 * z];
  const w = glad(klem(weg)); const e = klem(lus); const zx = (x) => (x < 122 ? 0 : x < 156 ? -1.1 : x < 200 ? 1.1 : 0.4) * klem(e * 4);
  const boven = (x, y, z) => [meng(238, x, w), y, z];
  // the left side of the loop, and where each bit of it is when the bight is out: the middle goes
  // first and the sides follow, so it starts as a low bend and grows into the bight
  const uit = [[145, 77], [182, 77], [219, 77], [248, 84], [256, 102], [248, 120], [218, 128], [180, 128], [142, 128]];
  let bocht1 = uit.map(([x, y], n) => { const u = n / 8; const mee = e ** (1 + 0.05 * (n - 4) ** 2); return [meng(meng(100, 90, u), x, mee), meng(meng(72, 127, u), y, e)]; });
  // rounded off together with the rope next to it, less and less as the bight gets longer
  const rond = [[108, 42], ...bocht1, [meng(89, 100, e), 140], [meng(87, 90, e), 154], [88, 172]];
  for (let keer = 0; keer < 6; keer++) { const oud = rond.map((q) => [...q]); for (let n = 1; n < rond.length - 1; n++) for (const c of [0, 1]) rond[n][c] += (1 - e) * 0.5 * ((oud[n - 1][c] + oud[n + 1][c]) / 2 - oud[n][c]); }
  bocht1 = rond.slice(1, -1).map(([x, y]) => [x, y, zx(x)]);
  return { p: [[110, 700, 0], [110, 242, 0], [112, 210, -1], [116, 192, -1], [124, 176, 0], [140, 165, 1], [158, 154, 0.5], [170, 142, 0], [172, 128, -0.3], [172, 100, -0.4], [172, 75, -0.3], [170, 54, 0], [162, 40, 0.5], [150, 33, 1], [140, 32, 1],
    [124, 33, 0.5], [108, 42, 0], ...bocht1, [88, 172, 0.5], [98, 188, 1], [114, 194, 1], [meng(150, 128, w), 191, 0.5], boven(138, 181, meng(0.3, 0, w)), boven(140, 168, -1), boven(140, 150, -0.6), boven(140, 128, meng(-1, 0.7, klem(e * 4))), boven(140, 100, meng(-1, 0.5, klem(e * 4))),
    boven(140, 76, meng(-1, 0.7, klem(e * 4))), boven(140, 54, -0.6), boven(140, 32, -1), boven(140, 14, 0), boven(140, -40, 0), boven(140, -500, 0)].map(P), anker: 21 };
};

// ---- zitsteek: two loops, the second half over the first; then a side of each is pulled through the other ----
// `door`: how far they are pulled through; `links`, `rechts`: the halve steek on that side, { maak, schuif }: how far it
// has been made, out past the lus, and how far it has been slid over the lus to its neck.
const ZH = [[22, 28, 0], [42, 40, 0.5], [64, 60, 1], [76, 74, 0.5], [79, 88, -1], [79, 116, -1], [77, 132, -0.5], [70, 142, 0], [58, 142, 0], [51, 132, 0.5], [49, 116, 1], [49, 88, 1], [52, 74, 0.5], [64, 60, -1], [80, 46, 0], [100, 38, 0]];
/** Pulled tight: the knot in the middle smaller, the halve steken against it, the lussen longer. */
const zitVast = ([x, y, z], k) => {
  const langs1 = (v, l) => { let i = 1; while (i < l.length - 1 && l[i][0] < v) i++; const [[a, b], [c, d]] = [l[i - 1], l[i]]; return b + ((v - a) / (c - a)) * (d - b); };
  const d = x - 160; const ver = Math.abs(d); if (ver > 400) return [x, y, z];
  const nx = langs1(ver, [[0, 0], [56, 34], [81, 43], [111, 62], [148, 150], [400, 400]]); const ky = y < 60 && ver > 90 ? 1 : langs1(ver, [[0, 0.6], [56, 0.6], [81, 0.62], [111, 0.62], [128, 1.15], [150, 1.2], [400, 1]]);
  return [160 + Math.sign(d) * meng(ver, nx, k), 100 + (y - 100) * meng(1, ky, k), z];
};
const zit = ({ door = 0, links = {}, rechts = {}, vast = 0 }) => {
  const P = ([x, y, z]) => [(x - 160) / 9, (100 - y) / 9, 0.85 * z];
  // While the lusje is made its first half stays over its second half, so its crossing never changes sides; only then
  // does it open in front and behind for the lus.
  // seen from the left; the right side is the same one turned round (x mirrored, front and back changed, the other way along)
  const steek = ({ maak = 0, schuif = 0 }) => ZH.map(([x, y, z], i) => { const dx = -92 * (1 - schuif); const g = i / (ZH.length - 1); return [meng(meng(-90, 100, g), x + (i > 13 ? dx * (1 - (i - 13) / 2) : dx), maak), meng(meng(24, 38, g), y, maak), meng(i > 1 && i < 14 ? Math.max(-1, Math.min(1, (8 - i) / 2)) : 0, 1.2 * z, glad(klem(schuif * 7))) * Math.min(1, maak * 3)]; });
  // the side that is pulled through, seen as if it goes to the right: from the side of a loop to a long bight;
  // past the other loop it lies halfway, so a halve steek fits round it with one side in front and one behind
  const begin = [[158, 62], [173, 72], [181, 82], [185, 92], [186, 101], [185, 110], [180, 120], [171, 129], [157, 135]]; const uit = [[168, 76], [205, 87], [245, 88], [290, 88], [308, 102], [290, 116], [245, 116], [205, 117], [168, 122]];
  const zijde = (e) => begin.map(([x, y], i) => { const [u, v] = uit[i]; const nx = meng(x, u, e); return [nx, meng(y, v, e), Math.min(1, Math.max(-1, (nx - 189) / 24)) * (1 - 0.9 * klem((nx - 216) / 26))]; });
  const spiegel = (p) => p.map(([x, y, z]) => [320 - x, y, z]);
  const een = zijde(door); const twee = spiegel(zijde(door)).map(([x, y, z]) => [x, y, -z]);
  const kop = steek(links); const staart = spiegel(steek(rechts)).map(([x, y, z]) => [x, y, -z]).toReversed();
  const p = [[-600, 24, 0], ...kop, [120, 40, 0.5], [138, 50, 1], ...een, [140, 132, 0], [120, 130, 0.5], [107, 120, 0.9], [104, 102, 1], [106, 82, 0.8], [118, 62, 0], [138, 52, -1], [160, 48, 0],
    [182, 52, 1], [202, 62, 0], [214, 82, -0.8], [216, 102, -1], [213, 120, -0.9], [200, 130, -0.5], [180, 132, 0.4], ...twee.toReversed(), [182, 50, -1], [200, 40, -0.5], ...staart, [920, 24, 0]].map((q) => P(zitVast(q, vast)));
  const a = kop.length + 3; return { p, anker: a + 17, een: a + 4, twee: a + 9 + 15 + 4, links: 9, rechts: p.length - 10 };
};

// ---- opschieten: the rope hangs in loops from one hand, the other lifts the next loop; then the end round the neck ----
const OS_N = 6; const OS_TOP = 9.4; const OS_HALS = 0.6; const OS_SLAGEN = 4.675;
const OS_WIJD = [5.6, 6.9, 6.1, 7.4, 6.5, 5.9]; const OS_DIEP = [-12.2, -13.7, -12.8, -14.4, -13.3, -12.5];
/** `lus`: how many loops hang (a part: the next one is being lifted); `hals`: how far the loops have been drawn together at the
 *  neck; `wikkel` 0..1: the turns round it; `bocht` 0..1: the bight through the eye, from behind and up. */
const opschiet = ({ lus = OS_N, hals = 0, wikkel = 0, bocht = 0 }) => {
  const z = (i) => i - (OS_N - 1) / 2;
  const kant = (i, s) => { const w = OS_WIJD[i]; const m = (a, b) => meng(a, b, hals); return [[s * m(1.5, 1.35), 8.75], [s * m(w * 0.5, 2.15), 6.9], [s * m(w * 0.72, 0.55), 4.2], [s * m(w * 0.93, 0.55), 0.6], [s * m(w, w * 0.36), m(-3.6, -4)], [s * w * m(0.96, 0.5), m(-8, -10)]].map(([x, y]) => [x, y, z(i)]); };
  // up the left side, over the hand, down the right side, along the bottom to the next loop
  const diep = (i) => OS_DIEP[i] - 1.6 * hals; const onder1 = meng(2.6, 1.6, hals);      // drawn together, the loops hang narrower and a bit lower
  const p = [[meng(-6.4, -3.9, hals), meng(-15.6, -17, hals), z(0) - 0.3], ...kant(0, -1).toReversed(), [0, OS_TOP, z(0)]];
  const heel = Math.min(OS_N - 1, Math.floor(lus + 1e-9)); const deel = lus - heel;
  const naar = (i) => [...kant(i, 1), [onder1, diep(i), z(i) + 0.4], [-onder1, diep(i), z(i) + 0.6], ...kant(i + 1, -1).toReversed(), [0, OS_TOP, z(i + 1)]];
  for (let i = 0; i < heel; i++) p.push(...naar(i));
  const verder = (van, richting, lengte) => { for (const d of [1.2, 2.6, 5, 9, 15, 24, lengte]) if (d <= lengte) p.push(van.map((v, c) => v + richting[c] * d)); };
  const lang = () => { const s = langsTouw(p); return s.at(-1); };
  const boven = 7;
  if (lus < OS_N - 1 - 1e-6) {
    // the hand goes along the way of the next loop; what is left of the rope hangs down from it
    const q = kromme([p.at(-1), ...naar(heel)]); const n = q.length - 1; const s = [0]; for (let k = 1; k <= n; k++) s.push(s[k - 1] + Math.hypot(...q[k].map((v, c) => v - q[k - 1][c]))); const ver = meng(s[24 * 5], s[n], deel); let j = 24 * 5; while (j < n && s[j] < ver - 1e-6) j++; const uit = [];
    for (let k = 12; k < j - 5; k += 12) uit.push(q[k]); uit.push(q[j]); p.push(...uit); const hand = p.length - 1; const H = q[j]; const g = glad(klem(deel * 3)); const e = glad(klem(deel * 4 - 3));
    const rechts = kant(heel + 1, 1); const vrij = [[H[0] + 1.1, H[1] + 0.3, H[2] + 0.9], [H[0] + 1.9, H[1] - 2, H[2] + 1.3], [H[0] + 2.2, H[1] - 6, H[2] + 1.3], [H[0] + 2.4, H[1] - 11, H[2] + 1.3], [H[0] + 2.4, H[1] - 18, H[2] + 1.3]];
    const recht = [1, 2, 3, 4, 5].map((k) => [H[0] + 0.02 * k, H[1] - 3.4 * k, H[2]]);
    p.push(...vrij.map((v, k) => v.map((w, c) => meng(meng(recht[k][c], w, g), rechts[k + 1][c], e))));
    verder(p.at(-1), [0, -1, 0], OS_LANG - lang()); return { p, anker: 0, hand, boven };
  }
  const i = OS_N - 1; const r = kant(i, 1); const los1 = 1 - hals;
  p.push(r[0], r[1], r[2]);
  // round the neck: across the front to the left, and behind it back to the right, a bit higher every time
  const [ra, rb] = [1.62, 3.75];
  const slag = (g) => { const a = PI / 2 - 0.35 * PI + g * 2 * PI; return [ra * cos(a), OS_HALS - 0.5 + 1.06 * g, rb * sin(a)]; };
  const g1 = wikkel * OS_SLAGEN; const begin = [[0.75, 2.2, z(i) + 0.45], [0.95, 0.6, z(i) + 0.75]].map((v, k) => v.map((w, c) => meng(w, r[3 + k][c], los1)));
  p.push(...begin); const m = Math.max(1, Math.ceil(g1 * 12)); if (g1 > 0.01) for (let k = 1; k <= m; k++) p.push(slag((g1 * k) / m));
  const einde = p.at(-1); const hier = g1 > 0.01 ? slag(g1) : einde; const na = slag(g1 + 0.02); const l = Math.hypot(...na.map((v, c) => v - slag(g1)[c]));
  const rak = na.map((v, c) => (v - slag(g1)[c]) / l); const hangt = [0.02, -1, 0]; const wissel = glad(klem(hals * 1.2 - 0.2));
  if (!bocht) { let d = rak.map((v, c) => meng(hangt[c], v, wissel)); const dl = Math.hypot(...d); d = d.map((v) => v / dl); verder(hier, d, OS_LANG - lang()); return { p, anker: 0, hand: p.length - 4, boven }; }
  // the bight: up behind the neck, through the eye to the front, and up
  const weg = kromme([[0, 5.2, -4.2], [0, 6.5, -3.2], [0, 7.2, 0], [0, 8.4, 3.3], [0, 11, 3.6], [0, 14, 2.4], [0, 17.5, 1.6]]); const t1 = Math.round(8 + (weg.length - 9) * bocht); const heen = []; const terug = [];
  for (let k = 0; k < t1 - 8; k += 12) { heen.push([weg[k][0] - 0.56, weg[k][1], weg[k][2]]); terug.push([weg[k][0] + 0.56, weg[k][1], weg[k][2]]); }
  const b0 = weg[Math.max(0, t1 - 8)]; heen.push([-0.75, b0[1], b0[2]]); terug.push([0.75, b0[1], b0[2]]);
  p.push(...heen, weg[t1]); const hand = p.length - 1; p.push(...terug.toReversed());
  const h = glad(klem(bocht * 3)); p.push([meng(2.2, 1.9, h), meng(5, 4.6, h), -4.6], [meng(5, 3.2, h), meng(5, 2.4, h), -5]);
  const eind1 = p.at(-1); const dir = [meng(1, 0.3, h), meng(0, -0.95, h), 0]; verder(eind1, dir, Math.max(1.2, OS_LANG - lang())); return { p, anker: 0, hand, boven };
};
const OS_LANG = 465;

// ---- kikker beleggen, seen from above: the line is fast at the boat, and the rest of it is led round and kept taut ----
const kikkerWeg = (() => {
  const q = kromme(PADEN.kikker); const w = [0]; const l = [0]; const n = q.length; const min = (a, b) => a.map((v, k) => v - b[k]);
  // progress: along the rope, and slower where it turns, so the hand does not whip round
  for (let i = 1; i < n; i++) { const [a, b] = [min(q[i], q[Math.max(0, i - 8)]), min(q[Math.min(n - 1, i + 8)], q[i])]; const d = Math.hypot(...min(q[i], q[i - 1])); const h = Math.abs(Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1])) || 0; l.push(l[i - 1] + d); w.push(w[i - 1] + d + h * 0.4); }
  return { q, w, l };
})();
const KIKKER_NA = 6;
/** Heights of the last loop: as it is made, with the end under it, and as it goes over the horn: over, down and round. */
const KIKKER_HOOG = [2.9, 3.1, 3.1, 3.1, 3.1, 3.1, 3.1, 3, 2.8, 2.5, 2.2, 1.9, 1.6];
const KIKKER_LUS = [2.9, 3.05, 3.1, 3, 2.5, 1.2, -0.4, -1.55];
/** Where control point `i` lies in the progress. */
const kikkerBij = (i) => kikkerWeg.w[i * 24];
/** Laid up to progress `u`; the rest goes straight on from there to the hand. `maak`, `vast`: the last loop, how far it
 *  has been made next to the horn, and how far it has been put over the horn and pulled tight. */
const kikker = (u, maak = 0, vast = 0) => {
  const { q, w, l } = kikkerWeg; let i = 1; while (i < q.length - 1 && w[i] < u) i++; const g = klem((u - w[i - 1]) / (w[i] - w[i - 1] || 1));
  const top = q[i - 1].map((v, c) => meng(v, q[i][c], g)); const lang = meng(l[i - 1], l[i], g); const heel = l.at(-1) + KIKKER_NA;
  const p = []; for (let j = 0; j < i - 6; j += 12) p.push(q[j]); p.push(top);
  const [a, b] = [q[Math.max(0, i - 14)], q[Math.min(q.length - 1, i + 14)]]; const m = Math.hypot(b[0] - a[0], b[1] - a[1]); const [rx, ry] = [(b[0] - a[0]) / m, (b[1] - a[1]) / m];
  // on its way to go under a horn the taut line comes in from past the tip of that horn, low, and only rises beyond it
  let onder = 0; const over0 = -top[1] / (Math.abs(ry) > 1e-3 ? ry : 1e-3);
  if (over0 > 0) { let j = i; while (j < q.length - 1 && q[j][1] * q[j - 1][1] > 0) j++; if (q[j][2] < 0) onder = glad(klem((16 - Math.abs(top[0] + rx * over0)) / 5)); }
  const voorbij = over0 + 1.7 / Math.max(0.12, Math.abs(ry));
  const recht = (d) => { const hoog = top[2] + (3.2 - top[2]) * glad(klem(d / 5)); const laag = meng(meng(top[2], -1.6, glad(klem(d / 1.5))), 3.2, glad(klem((d - voorbij) / 5))); return [top[0] + rx * d, top[1] + ry * d, onder ? meng(hoog, laag, onder) : hoog]; };
  const hand = p.length + 5;
  if (!maak) { for (const d of [0.8, 1.6, 3, 4.5, 6, 8, 10, 12, 14, 17, 20, Math.max(22, heel - lang)]) p.push(recht(d)); return { p, anker: 0, hand }; }
  let d = 0; let vorig = top; const na = []; for (let j = i + 10; j < q.length; j += 12) na.push(q[j]); na.push(q.at(-1));
  na.forEach(([x, y, z], k) => { const h = glad(klem(k / 5)); const wijd = [meng(x, 5.5 + (x - 5.5) * 1.7 + 6.4, h), meng(y, y * 1.7, h), meng(KIKKER_HOOG[k] ?? 1.3, KIKKER_LUS[k] ?? z, glad(klem(vast * 2.5)))]; const doel = wijd.map((v, c) => meng(v, [x, y, z][c], vast));
    d += Math.hypot(...wijd.map((v, c) => v - vorig[c])); vorig = wijd; p.push(recht(d).map((v, c) => meng(v, doel[c], c === 2 ? glad(klem(maak * 2.5)) : maak))); });
  const [e, v] = [p.at(-1), p.at(-2)]; const m1 = Math.hypot(...e.map((c, k) => c - v[k])); p.push(e.map((c, k) => c + ((c - v[k]) / m1) * 14));
  return { p, anker: 0, hand: p.length - 7 };
};
/** Distance along the rope to place `i` of a shape, and back: so a hand can keep hold of the same bit of rope. */
const langsTouw = (p) => { const q = kromme(p); const s = [0]; for (let i = 1; i < q.length; i++) s.push(s[i - 1] + Math.hypot(...q[i].map((v, c) => v - q[i - 1][c]))); return s; };
const zelfdePlek = (vorm, lengte) => { const s = langsTouw(vorm.p); let i = 1; while (i < s.length - 1 && s[i] < lengte) i++; return { ...vorm, hand: (i - 1 + klem((lengte - s[i - 1]) / (s[i] - s[i - 1] || 1))) / 24 }; };
const KIKKER_HAND = (() => { const v = kikker(kikkerBij(33), 1, 0); return langsTouw(v.p)[v.hand * 24]; })();

// ---- werplijnknoop: a bight, and the end wound round both its sides, towards the eye ----
const WL_SLAG = 9; const WL0 = -5.6;
const WL_LOS = [[5, 0.6, 0], [7.4, 1.5, 0], [9.6, 1.3, 0], [10.5, 0, 0], [9.6, -1.3, 0], [7.4, -1.5, 0], [5, -0.6, 0]];
const WL_DICHT = [[4.2, 0.6, 0], [5, 1.03, 0], [5.95, 0.75, 0], [6.3, 0, 0], [5.95, -0.75, 0], [5, -1.03, 0], [4.2, -0.6, 0]];
const WL_EIND = [[5.4, -0.9, 1.3], [6.6, -0.4, 1.2], [7.8, 0, 0.6], [8.4, 0.3, -0.6], [8.8, 0.9, -1.4], [9.6, 2.4, -1.4], [10.8, 4.6, -1.2]];
const WL_EINDVAST = [[4.4, -1.6, 0.7], [5, -1.05, 1.1], [5.25, -0.3, 0.65], [5.3, 0.2, -0.2], [5.4, 0.95, -1.05], [6.1, 2.4, -1.3], [7.3, 4.6, -1.2]];
/** `k`: how far it has been pulled tight: the eye shut round the end, the first turn against the standing part, the turns close. */
const werplijn = (k = 0) => {
  const naar = (a, b) => a.map((p, i) => p.map((v, c) => meng(v, b[i][c], k))); const slag = meng(1.08, 1.02, k); const x0 = 3.52 - WL_SLAG * slag;
  const wind = Array.from({ length: WL_SLAG * 8 + 1 }, (_, i) => { const a = -0.6 * PI + (i / 8) * 2 * PI; return [x0 + slag * (i / 8), 1.62 * sin(a), 1.12 * cos(a)]; });
  const keer = naar([[-6, -0.55, 0], [-7.2, -1, 0.3], [-7.3, -1.7, 0.7], wind[0], wind[1]], [[x0 + 0.6, -0.52, 0], [x0 - 0.15, -0.6, 0.02], [x0 - 0.4, -0.7, 0.35], [x0 - 0.35, -0.78, 0.85], [x0, -0.76, 1.08]]);
  return [[-60, 0.52, 0], [-14, 0.52, 0], [-7, 0.52, 0], [-3, 0.52, 0], [1, 0.52, 0], ...naar(WL_LOS, WL_DICHT), [1, -0.52, 0], [-3, -0.52, 0], ...keer, ...wind.slice(2), ...naar(WL_EIND, WL_EINDVAST)];
};
const WERPLIJN = werplijn();
const WL_OOG = 14;

// ---- apenvuist: three times three turns, each set across the other two; `a` and `b`: how long and how wide a turn is ----
const vuist = (u, a, b) => {
  const n = 12; const p = [[-60, -34, -2], [-9, -8.5, -1.6], [-4.5, -b - 2.2, -1.2], [-1.6, -b - 0.3, -1]]; const w = b / 2.05;
  // round after round, a little to the side at the end of each
  const ronden = (van, tot1, plek) => { const m = Math.round(((tot1 - van) / 360) * n); for (let i = 0; i <= m; i++) { const g = meng(van, tot1, i / m); const r = (g - van) / 360; const heel = Math.min(2, Math.floor(r)); p.push(plek(g * (PI / 180), -1 + heel + (heel < 2 ? 1 : 0.9) * glad(klem((r - heel - 0.7) / (heel < 2 ? 0.3 : 0.25))))); } };
  // three turns end where they began, at the bottom; there the rope turns the corner and goes up the front
  ronden(-90, 963, (h, z) => [a * cos(h), b * sin(h), w * z]); const een = p.length - 1;
  p.push([-1.08 * w, -b - 0.1, 1.75 * w]);
  ronden(57, 1120, (h, x) => [w * x, -a * cos(h), b * sin(h)]); const twee = p.length - 1;
  // and here too: three turns, round the corner at the bottom right, and on across the front
  p.push([1.6 * w, -0.9 * b, 0.86 * b]);
  ronden(45, 1030, (h, y) => [b * cos(h), w * y, a * sin(h)]);
  // seen a little from the side and from above
  const [cy, sy, cx, sx] = [cos(-0.5), sin(-0.5), cos(0.42), sin(0.42)];
  const q = p.map(([x, y, z]) => { const [v, d] = [x * cy + z * sy, z * cy - x * sy]; return [v, y * cx + d * sx * -1, d * cx + y * sx]; });
  const m = q.length - 1; return { ...tot(q, u), tot: { start: 4 / m, een: een / m, twee: twee / m } };
};
const VUIST = vuist(1, 5.4, 3.2).tot;

// ---- vriendschapsknoop: the two ends hang down from the neck, so here they are two ropes ----
const VRIEND = (() => { const p = los(PADEN.vriend, 112, 214, undefined, 11); return [[[2.7, 60, 0], ...p.slice(0, 27).reverse()], [[-7, 60, 0], ...p.slice(32)]]; })();

// ---- Turkse knoop round two fingers: three times round, five bights; then the end follows the same way once more ----
// `t` along the way in degrees: 0 is in front in the middle, 90 on top, 180 at the back. `los1`: how far the first two turns
// still lie side by side at the back, before the left one is put over the right one; `dub`: how far the first round has
// made room for the second; `draai`: how far the hand is turned over; `kantel`: how far the ring is turned to the side.
const VR = 3; const TA = 3.7; const T0 = -36; const RONDE = 1080; const GR = PI / 180;
const turks = ({ tot: eind, los1 = 0, dub = 0, draai = 0, kantel = 0 }) => {
  const plek = (t) => {
    const breed = (g) => TA * cos(((5 * g) / 3 - 120) * GR); const r = ((t - T0) % RONDE) + T0; const slag = Math.round((r - 162) / 360); const hoek = r - 360 * slag;
    let x = breed(t); let hoogte = -0.62 * sin(2 * ((5 * t) / 3 - 120) * GR);
    if (los1 > 0 && t < RONDE && (slag === 0 || slag === 1) && hoek > 90 && hoek < 234) {
      const g = (hoek - 90) / 144; // from where it is at the top to where it is at the bottom, leaving and arriving in nearly the same direction
      const helling = (v) => -0.35 * 144 * TA * (5 / 3) * GR * sin(((5 * v) / 3 - 120) * GR); const [v0, v1] = [360 * slag + 90, 360 * slag + 234];
      x = meng(x, (2 * g ** 3 - 3 * g * g + 1) * breed(v0) + (g ** 3 - 2 * g * g + g) * helling(v0) + (3 * g * g - 2 * g ** 3) * breed(v1) + (g ** 3 - g * g) * helling(v1), los1); const rand = klem(Math.min(g, 1 - g) * 6);
      // while it goes over, the left one lies on top all along
      hoogte = meng(hoogte, meng(slag ? 0.7 : -0.45, 0, glad(klem(los1 * 8 - 7))), rand * klem(los1 * 5));
    }
    // round the two fingers: flat in front and at the back, half circles above and below; even steps along the rope, so
    // the bends are as round at the edge of the fingers as in the middle
    const R0 = VR + 1.15; const bocht1 = PI * R0; const rond = 4 * VR + 2 * bocht1; const u = ((((t / 360) % 1) + 1) % 1) * rond; const R = R0 + hoogte;
    const op1 = (v) => { if (v < VR) return [v, R, 0, 1]; if (v < VR + bocht1) { const h = (v - VR) / R0; return [VR + R * sin(h), R * cos(h), sin(h), cos(h)]; } return [VR - (v - VR - bocht1), -R, 0, -1]; };
    const [y, z, ny, nz] = u <= rond / 2 ? op1(u) : (([a, b, c, d]) => [-a, b, -c, d])(op1(rond - u));
    return [x, y, z, ny, nz];
  };
  const pt = (t) => {
    const zij = dub * (t < RONDE + T0 ? -0.53 : 0.53); const p = plek(t); if (!zij) return p.slice(0, 3);
    // to the side: across the way it goes, along the fingers
    const q = plek(t + 2); const d = q.map((v, i) => (i < 3 ? v - p[i] : 0)); const l = Math.hypot(d[0], d[1], d[2]) || 1; const n = [0, p[3], p[4]];
    const k = [(d[1] * n[2] - d[2] * n[1]) / l, (d[2] * n[0] - d[0] * n[2]) / l, (d[0] * n[1] - d[1] * n[0]) / l]; return [0, 1, 2].map((i) => p[i] + zij * k[i]);
  };
  const [bx, by, bz] = pt(T0);
  const p = [[-60, by - 6.5, bz + 0.3], [-15, by - 4.6, bz + 0.3], [bx - 5.5, by - 3.9, bz + 0.3], [bx - 2.4, by - 3, bz + 0.2], [bx - 0.6, by - 1.5, bz + 0.1]];
  const n = Math.max(1, Math.ceil((eind - T0) / 12)); for (let i = 0; i <= n; i++) p.push(pt(meng(T0, eind, i / n)));
  const [cd, sd, ck, sk] = [cos(draai), sin(draai), cos(kantel), sin(kantel)];
  return rondAf({ p: p.map(([x, y, z]) => { const [v, w] = [y * cd - z * sd, y * sd + z * cd]; return [x * ck + w * sk, v, w * ck - x * sk]; }), anker: p.length - 1 }, 3);
};
const turksStap = (vorm) => ({ houd: 'tip', recht: true, vorm: (f) => turks(vorm(f)), vingers: (f) => { const { draai = 0, kantel = 0, uit = 0 } = vorm(f); return { draai, kantel, uit }; } });

// ---- the same knot laid flat (not in use now): three times round, over and under in turn as in a plait ----
const TURKS = [[-60, 9.4, 0], [-12, 9.6, 0], [-5, 9.5, 0], [-0.5, 9.1, 0], ...Array.from({ length: 81 }, (_, i) => { const t = ((i + 4.4) / 86) * 6 * PI; const r = 5.8 + 2.4 * cos((4 * t) / 3); return [r * sin(t), r * cos(t), 0.75 * sin((8 * t) / 3)]; })];

// ---- two ropes, more of them: the paths of the drawings, the karaaksteek with a height at every crossing ----
const WIJF = PADEN.wijf.map((p) => los(p, 158, 92, undefined, 13));
const CHIRURG = PADEN.chirurg.map((p) => los(p, 158, 92, undefined, 9.5));
const VISSER = PADEN.visser.map((p, t) => los(p.slice(0, -1), 160, 86, (z) => 0.68 * z, 9.5).map(([x, y, z]) => [x + (t ? -3.5 : 3.5), y, z]));
const KARAAK = [
  [[-16.7,1.4,0],[-12.2,1,0],[-10.1,0.7,0.65],[-8.3,0.4,0],[-3.8,-0.4,-0.65],[-1.1,-1.6,0],[1.5,-2.8,0.65],[5.6,-4,0],[8.7,-4,0],[11.2,-3.1,-0.65],[12.6,-1.3,0],[12.8,0.9,0],[11.4,3.6,0.65],[9.8,4.7,0],[6.9,5.3,0],[4.2,4.9,0],[2.4,3.8,-0.65],[0,2,0],[-2.2,0.7,0],[-3.9,-0.4,0.65],[-6.9,-2.3,0],[-9.1,-3.4,-0.65],[-12,-4.6,0],[-14.4,-5.1,0]],
  [[17.1,-6,0],[13.3,-4.2,0],[11.2,-3.1,0.65],[8.7,-1.3,0],[6.4,0.4,-0.65],[4.4,2.2,0],[2.3,3.8,0.65],[0,5.1,0],[-3.3,5.7,0],[-6.7,4.9,0],[-9.1,2.9,0],[-10.1,0.7,-0.65],[-9.8,-2.4,0],[-9.1,-3.4,0.65],[-8,-4.2,0],[-5,-4.9,0],[-1.7,-4.4,0],[1.5,-2.8,-0.65],[3.3,-1.6,0],[6.5,0.4,0.65],[8.9,2,0],[11.3,3.6,-0.65],[13.6,4.8,0],[15.3,5.6,0]],
];
// the schootsteek with room for a second turn between the first one and the bend
const SCHOOT2 = [
  [[-60, 2.4, 0], [-14, 2.4, 0], [-6, 2.4, 0], [1, 2.4, 0], [4.8, 2.3, 0], [6.8, 1.6, 0], [7.6, 0, 0], [6.8, -1.6, 0], [4.8, -2.3, 0], [1, -2.4, 0], [-4, -2.4, 0], [-9.5, -2.4, 0]],
  [[60, 0, -1.4], [12, 0, -1.4], [8.8, 0, -1.4], [7.2, 0, -1.3], [6, 0, 0.3], [4.6, -0.2, 1.5], [2.6, -0.5, 1.6], [1, -1.4, 1.8], [-0.2, -2.8, 1.6], [-0.7, -3.9, 0], [-0.8, -2.6, -1.45], [-0.8, 0, -1.45], [-0.6, 2.6, -1.45], [-0.2, 3.9, 0],
    [0.6, 2.9, 1.5], [1.3, 1.3, 1.1], [1.7, 0.3, 0.4], [1.9, -0.8, 0.3], [2, -2.4, 1.4], [2.1, -3.9, 0], [2.1, -2.6, -1.45], [2.1, 0, -1.45], [2.2, 2.6, -1.45], [2.5, 3.9, 0],
    [3.2, 2.9, 1.5], [3.7, 1.3, 1.1], [4, 0.6, 0.4], [4.2, -0.8, 0.3], [4.4, -2.4, 1.4], [4.5, -4.4, 1], [4.7, -8, 0.6]],
];

// ---- round a pole, with the end under one or two turns: 0.5 = on the pole, 1 = over that, 2 = over both ----
const drieHoog = (z) => (z <= 0 ? 1.73 * z : z <= 0.5 ? 3.46 * z : z <= 1 ? 1.73 + 2.1 * (z - 0.5) : 2.78 + 1.05 * (z - 1));
const CONSTR = los(PADEN.constrictor, 166, 96, drieHoog);
const ANKER = los(PADEN.werpanker, 140, 106, (z, y) => (y < 73 ? drieHoog(z) : y < 92 ? 2.7 * z : 0.62 * z));
const VOOR = los(PADEN.voorslag, 160, 96, mastHoog).toReversed();
const voorslagStappen = (last) => [
  { naam: 'Eerste slag', tekst: `Sla het eind over ${last} en achterlangs terug. Leg het schuin over het staande part.`, ...stukje(VOOR, 1.5, 15), beelden: 55 },
  { naam: 'Extra slag', tekst: 'Doe precies hetzelfde nog een keer, vlak naast de eerste slag.', ...stukje(VOOR, 15, 27), beelden: 50 },
  { naam: 'Andere kant', tekst: 'Ga er aan de andere kant nog één keer omheen en steek het eind onder de schuine slag door.', ...stukje(VOOR, 27, VOOR.length - 1), beelden: 55 },
];

// ---- marlsteek: along a thick boom; a height on it is how far from its middle: 0.3 = on it, 1 = over that, 2 = over both ----
const MR = 3.5;
const MARL = los(PADEN.marl, 160, 96, (z, y) => { const R = MR + 0.55 + (z > 0.3 ? 1.05 * Math.min(1, (z - 0.3) / 0.7) + 1.05 * Math.max(0, z - 1) : 0); return Math.sign(z) * Math.sqrt(Math.max(0, R * R - ((y - 96) / 8) ** 2)); }, 8);

// ---- topreepsteek: two overhand knots, and the end back through both ----
const TKNOOP = (PADEN.topreep.length - 34) / 2;      // the points of one overhand knot
const TOPREEP = los(PADEN.topreep, 145, 126, (z, y) => (y > 225 ? 1.35 : 0.8) * z, 8);

// ---- scheerlijnknoop: round the haring, and round its own standing part ----
const HX = (28 - 130) / 9;
const SCHEER = los(PADEN.scheerlijn, 130, 105, (z) => 1.15 * z, 9);

// ---- bootsmanstoeltje: three turns round a plank, the first over the second, and the second over the end of the plank ----
// Seen from above and a little from the end; the plank lies along x. The rope goes from the standing part, that hangs
// down behind, round the plank to the left; the end hangs down in front.
const PLANK = { x0: -40, x1: 9, y: 0.9, z: 3 }; const [PY, PZ] = [PLANK.y + 0.52, PLANK.z + 0.52];
const [B1, B2, B3, B12] = [-2, 1.5, 5, 3.25];      // where the turns lie, and where the first goes
/** A turn at x, `van` to `tot` of: up the back, over the top, down the front; `o`: how far off the plank. */
const slagOm = (x, o = 0, van = 0, tot1 = 9) => [[-1, -PZ - o], [0.8, -PZ - o], [PY + o, -PZ + 0.75], [PY + o, -1.4], [PY + o, 0], [PY + o, 1.4], [PY + o, PZ - 0.75], [0.8, PZ + o], [-1, PZ + o]].slice(van, tot1).map(([y, z]) => [x, y, z]);
const onder = (a, b, o = 0) => [[a, -PY, PZ - 0.75], [meng(a, b, 0.5), -PY - o, 0], [b, -PY - 0.5 * o, -PZ + 0.75]];
/** The parts that hang. `op1` 0: straight down; up to 1 they swing up, taut, the front one round the left and the back
 *  one round the right, clear of the plank. `s` -1: behind, 1: in front. */
const HANG = 40;
const hangt = (x, s, op1 = 0, o = 0) => {
  if (!op1) return [[x, -3, s * (PZ + 0.5 * o)], [x, -10, s * PZ], [x, -HANG, s * PZ], [x, -HANG - 26, s * PZ]];
  const h = PI * op1; const r = 1.05; const zij = 1.35 * (1 - glad(klem((op1 - 0.6) / 0.4))); const [wx, wz] = [-s * sin(zij), s * cos(zij)]; const p = [];
  for (let i = 1; i <= 5; i++) { const w = r - r * cos((h * i) / 5); p.push([x + wx * w, -0.1 - r * sin((h * i) / 5), s * PZ + wz * w]); }
  const [x2, y, z] = p.at(-1); const [vy, vw] = [-cos(h), sin(h)]; const top = glad(klem((op1 - 0.5) / 0.5));
  for (const l of [0.1, 0.3, 0.6, 1, 1.7]) { const e = HANG * l; const t = klem((y + vy * e) / 40) * top; p.push([meng(x2 + wx * vw * e, 4.1, t), y + vy * e, meng(z + wz * vw * e, s * 0.6, t)]); }
  return p;
};
const PLANKWEG = [...hangt(B3, -1).toReversed(), ...slagOm(B3), ...onder(B3, B2), ...slagOm(B2), ...onder(B2, B1), ...slagOm(B1), ...Array.from({ length: 21 }, (_, i) => [B1, -2.8 - 1.86 * i, PZ])];
/** Step 1: the inner side is held, and the other side is laid round the plank in loops that go over its end, so the long
 *  end does not have to be pulled round. First the rope is laid over, then twice a bight is drawn out past the end, turned
 *  over into a loop, put over the end and pulled tight. In these shapes the held end comes first. */
const PLANKVAST = Array.from({ length: 21 }, (_, i) => [B1, -40 + 1.86 * i, PZ]);
const plankOver = (f) => {
  const x = meng(14, B1, glad(klem((f - 0.1) / 0.65))); const t = glad(klem((f - 0.7) / 0.3)); const op1 = 2.6 * (1 - t);
  const p = [...PLANKVAST.map(([, y, z]) => [x, y, z]), ...slagOm(x).toReversed().map(([a, y, z]) => [a, y + op1 * klem((y + 1) / 2), z * (1 + 0.12 * (1 - t))]), ...hangt(x, -1)];
  return { p: p.toReversed(), anker: p.length - 1, vast: p.length - 1 - 17, hand: p.length - 1 - 25 };
};
/** The turn: how the bight stands at `g` (0..1): from pointing past the end of the plank to standing up round it. */
const lusStand = (() => { const m = Math.hypot(0.6, 0.2, 0.6); const as = [0.6 / m, 0.2 / m, 0.6 / m]; const heel = Math.acos(-0.9);
  return (g, [x, y, z]) => { const h = heel * g; const [c, d] = [cos(h), sin(h)]; const e = (as[0] * x + as[1] * y + as[2] * z) * (1 - c);
    return [x * c + (as[1] * z - as[2] * y) * d + as[0] * e, y * c + (as[2] * x - as[0] * z) * d + as[1] * e, z * c + (as[0] * y - as[1] * x) * d + as[2] * e]; }; })();
const plankLus = (af, a, b, f) => {
  const uit = glad(klem(f / 0.32)); const draai = glad(klem((f - 0.24) / 0.34)); const op1 = glad(klem((f - 0.56) / 0.24)); const dicht = glad(klem((f - 0.78) / 0.22));
  const x = meng(meng(a, 11, uit), b, op1); const voet = [x, -3.9, -4.4];
  const [lang, breed] = [meng(6, 10.6, draai), meng(1.7, 4.1, draai)];
  const doel = [[a, -PY, -PZ + 0.75], [meng(a, b, 0.5), -PY, 0], [b, -PY, PZ - 0.75], ...slagOm(b).toReversed(), [b, -3, -PZ]];
  const lus = doel.map((q, i) => { const h = (2 * PI * i) / 12; const d = lusStand(draai, [(lang / 2) * (1 - cos(h)), breed * sin(h), 1.3 * (i / 12 - 0.5)]);
    const recht = [a, -1.8 - 0.8 * i, -PZ]; return q.map((v, c) => meng(meng(recht[c], voet[c] + d[c], uit), v, dicht)); });
  const los = uit * (1 - dicht); const tussen = af.at(-1).map((v, c) => meng((v + lus[0][c]) / 2, [meng(a, x, 0.5), -3.1, -4.6][c], los));
  const eind = lus.at(-1); const p = [...af, tussen, ...lus, [meng(eind[0], b, dicht), eind[1] - 5, meng(eind[2], -PZ, 0.6)], [eind[0], -40, -PZ], [eind[0], -66, -PZ]];
  return { p: p.toReversed(), anker: p.length - 1, vast: p.length - 1 - 17, hand: p.length - 1 - (p.length - 4 - 6) };
};
const plankSlagen = (f) => {
  const een = [...PLANKVAST, ...slagOm(B1).toReversed()]; const twee = [...een, ...onder(B2, B1).toReversed(), ...slagOm(B2).toReversed()];
  if (f < 0.2) return plankOver(f / 0.2);
  return f < 0.6 ? rondAf(plankLus(een, B1, B2, (f - 0.2) / 0.4), 6 * tussenin((f - 0.2) / 0.4, 0.15, 0.7)) : rondAf(plankLus(twee, B2, B3, (f - 0.6) / 0.4), 6 * tussenin((f - 0.6) / 0.4, 0.15, 0.7));
};
/** The first turn at x = `x1`; over the second it goes on the outside. */
const eersteOver = (f) => {
  const x1 = meng(B1, B12, f); const o = 1.12 * glad(klem(1 - (Math.abs(x1 - B2) - 0.55) / 1.1)); const u = 1.1 * glad(klem((x1 - 0.2) / 1.5));
  const p = [...hangt(B3, -1).toReversed(), ...slagOm(B3), ...onder(B3, B2), ...slagOm(B2), ...onder(B2, x1, u), ...slagOm(x1, o)];
  return { p: [...p, ...hangt(x1, 1, 0, o)], anker: 0, slag: p.length - 4 };
};
// the way of the second turn: x, y and z of its back half, up to its middle
const TWEEDE = [
  slagOm(B2, 0, 1, 5).map(([x, y, z]) => [x, y, z]),
  [[1.7, 1.4, -3.7], [2.4, 3, -3.7], [3, 4.5, -2.4], [3.2, 5, 0]],
  [[2.6, 1.6, -4.4], [5.6, 3.4, -4.8], [9.2, 4.8, -3.6], [10.8, 5, 0]],
  [[2.9, 0.5, -4.65], [6.2, 0.7, -4.9], [10.2, 0.6, -4], [11.9, 0.4, 0]],
  [[2.9, 0, -4.6], [5.9, -0.5, -4.8], [8.8, -2.4, -3.8], [10, -3, 0]],
  [[2.9, 0, -4.6], [5.2, -0.1, -4.6], [6.9, -1.7, -3.6], [7.4, -2.5, 0]],
];
const tweedeOver = (g, op1 = 0) => {
  const i = Math.min(TWEEDE.length - 2, Math.floor(g)); const half = TWEEDE[i].map((q, k) => q.map((v, c) => meng(v, TWEEDE[i + 1][k][c], g - i)));
  const a = [...hangt(B3, -1, op1).toReversed(), ...slagOm(B3), ...onder(B3, B2), [B2, -1, -PZ], ...half];
  const p = [...a, ...half.slice(0, -1).toReversed().map(([x, y, z]) => [x, y, -z]), [B2, -1, PZ], ...onder(B2, B12, 1.1), ...slagOm(B12), ...hangt(B12, 1, op1)];
  return { p, anker: a.length - 1, staand: 1, eind: p.length - 2 };
};

// ---- bunny-ears: an achtknoop with the rope double, but only the middles of the bight go through the lus: two ears ----
// What is left of the bight hangs under the knot, out of the way, while the ears go through; then it is opened, goes in
// front over both ears and closes behind them, round their neck.
const BLUS = 27; const BACHTER = 42;
const BQ = 110.5;                                // how far along DA the bight stops, in front of the knot
const BA = spoor([DA.op(0), ...Array.from({ length: 52 }, (_, i) => DA.op(39 + ((BQ - 6 - 39) * i) / 51)), [-5.4, -5.6, 1.5], [-3.6, -6.4, 2.5], [-1.9, -7.8, 2.8], [0.1, -9.2, 2.8], [2.6, -10, 2.8], [5.6, -10.2, 2.8], [9, -10.2, 2.8], [12, -10.2, 2.8]]);
// the rest of the bight, one half, from where it leaves the ear: the middle x and y, how far to each side in x and y, z; the last is the tip
const BVOUWPLEK = [[-5.1, -4.55, -0.35, 0.5, 1], [-5.75, -4.95, -0.35, 0.5, 1.75], [-4.9, -4.45, -0.35, 0.5, 2.6], [-2.9, -3.3, -0.4, 0.55, 2.8]];
const BREST = [
  [[-4.1, -4.3, 0.2, 0.55, 1.9], [-3.8, -5.1, 0.5, 0.4, 2.8], [-3, -6.4, 0.6, 0.35, 3], [-1.7, -7.8, 0.45, 0.45, 2.8], [0.2, -9.2, 0.25, 0.6, 2.8], [2.6, -10, 0.1, 0.8, 2.8], [5, -10.2, 0, 0.9, 2.8], [7.6, -10.2, 0, 1, 2.8], [9.2, -10.2, 0, 0.8, 2.8], [10, -10.2, 0, 0, 2.8]],
  [...BVOUWPLEK, [0, -1.6, 0, 2, 2.9], [3, -0.6, 0, 3.6, 3], [7, 0, 0, 4.4, 3.2], [10.5, 0, 0, 4, 3.5], [12.8, 0, 0, 2.3, 3.7], [13.6, 0, 0, 0, 3.8]],
  [...BVOUWPLEK, [0, -1.6, 0, 2, 2.8], [3.5, -0.5, 0, 3.7, 2.7], [8, 0, 0, 4.5, 2], [12, 0, 0, 4.3, 0.8], [14.2, 0, 0, 2.4, 0], [14.9, 0, 0, 0, -0.2]],
  [...BVOUWPLEK, [0, -1.6, 0, 2, 2.8], [4, -0.4, 0, 3.7, 2.6], [8.7, 0, 0, 4.4, 1.1], [11, 0, 0, 4.2, -1.4], [11, 0, 0, 2.2, -3.1], [10.8, 0, 0, 0, -3.5]],
  [...BVOUWPLEK, [0, -1.6, 0, 1.5, 2.7], [3.6, -0.4, 0, 2.7, 2.6], [6.9, 0, 0, 3.3, 1.2], [7.9, 0, 0, 3.1, -0.6], [7.7, 0, 0, 1.6, -1.95], [7.6, 0, 0, 0, -2.15]],
];
const rest = (g) => { const i = Math.min(BREST.length - 2, Math.floor(g)); return BREST[i].map((q, k) => q.map((v, c) => meng(v, BREST[i + 1][k][c], g - i))); };
/** `l`: how far along DA the ears are; `oor`: how long they are beyond that, `wijd`: how far they stand apart; `g`: the rest of the bight;
 *  `ruim`: how much room there is between the strands of the ears. */
const oren = (l, oor, wijd, g, ruim = 0) => {
  const vast = dubbel(DA, BQ - 1); const naast = (d, u) => { const [a, m, b] = [DA.op(d - 0.3), DA.op(d), DA.op(Math.min(DA.lengte, d + 0.3))]; const n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [m[0] - (u * (b[1] - a[1])) / n, m[1] + (u * (b[0] - a[0])) / n, m[2]]; };
  const kant = (s) => {
    const [buiten, binnen] = [1.66 + 1.2 * ruim, 0.55 + 0.5 * ruim]; const open = (d) => glad(klem((d - BQ + 1) / (3 + 7 * ruim))); const uit = (d) => s * meng(NAAST, buiten, open(d)); const heen = []; const terug = []; const n = Math.max(1, Math.round((l - BQ) / 1.1));
    for (let i = 0; i <= n; i++) { const d = meng(BQ, l, i / n); heen.push(naast(d, uit(d))); if (d > BQ + 1.4 || i === n) terug.push(naast(d, s * meng(0.55, binnen, open(d)))); }
    // the round of the ear
    const wm = (Math.abs(uit(l)) + meng(0.55, binnen, open(l))) / 2; const br = Math.max(0.55, Math.abs(uit(l)) - wm); const m = naast(l, s * wm); const v = DA.op(l - 0.6); const e = DA.op(l); const w = Math.atan2(e[1] - v[1], e[0] - v[0]) + s * wijd; const [cx, sx] = [cos(w), sin(w)];
    const p = (f, q, z = 0) => [m[0] + cx * f - sx * q * s, m[1] + sx * f + cx * q * s, m[2] + z]; const b = Math.max(br, 0.55 + 0.35 * klem(oor / 2) + 0.9 * klem((oor - 2.5) / 4));
    const oog = [p(0.5 * oor + 0.4, br + 0.5 * (b - br)), p(oor + 0.6, b), p(oor + 1.5, 0.75 * b), p(oor + 1.9, 0), p(oor + 1.5, -0.75 * b), p(oor + 0.6, -b), p(0.5 * oor + 0.4, -br - 0.5 * (b - br))];
    const r = rest(g).map(([x, y, ux, uy, z]) => [x + s * ux, y + s * uy, z]);
    return [...heen, ...oog, ...terug.toReversed(), ...r];
  };
  const L = [...vast.links, ...kant(1)]; const R = [...vast.rechts, ...kant(-1)].toReversed();
  const o = vast.links.length + Math.max(1, Math.round((l - BQ) / 1.1)) + 4;
  return { p: [...L, ...R.slice(1)], anker: L.length - 1, oor1: o, oor2: L.length + R.length - 2 - o };
};
/** The start of the fold: from the bight that lies straight in front to one with a small ear on both sides. The rope up to
 *  the fold stays where it is; the rest goes from the one shape to the other. */
const BVOUW = 0.24; const BEGINOOR = [BQ + 2.4, 0.2, 0, 0];
const vouwBegin = (f) => {
  const b = oren(...BEGINOOR); const n = dubbel(DA, BQ - 1).links.length - 5; const N = 48;
  const deel = (half, half0) => { const B = spoor(half.slice(n - 1)); const m = half[n - 1]; const na = half0.reduce((b, q, i) => (i > 30 && afstand(q, m) < afstand(half0[b], m) ? i : b), 31); const oud = [m, ...half0.slice(na + 1)]; const A = spoor(oud);
    return [...half.slice(0, n - 1), ...Array.from({ length: N + 1 }, (_, i) => { const [p, q] = [A.op((A.lengte * i) / N), B.op((B.lengte * i) / N)]; return p.map((v, c) => meng(v, q[c], f)); })]; };
  const v = bocht(BA, BA.lengte - 2.6); const L = deel(b.p.slice(0, b.anker + 1), v.p.slice(0, v.anker + 1)); const R = deel(b.p.slice(b.anker).toReversed(), v.p.slice(v.anker).toReversed()).toReversed();
  const o = n + 15; return { p: [...L, ...R.slice(1)], anker: L.length - 1, oor1: o, oor2: L.length + R.length - 2 - o };
};
const vouw = (f) => {
  if (f < BVOUW) return rondAf(vouwBegin(glad(f / BVOUW)), 5);
  const g = (f - BVOUW) / (1 - BVOUW); return rondAf(oren(meng(BEGINOOR[0], DA.lengte - 1, g), meng(0.2, 1.5, g), 0.1 * g, 0, glad(klem(g * 2.5))), 3 + 2 * (1 - g));
};

// ---- tonsteek: a barrel on the rope, an enkele knoop over it that is opened round it, and a paalsteek above it ----
// Seen from a little above; y is up, the barrel stands round the y axis. The rope goes from the hook down on the right
// (control point 0), round the front, down on the left, under the barrel, up on the right, round the back and up on the
// left: the end. At both sides the two halves hook into each other, as they do in an enkele knoop.
const TON = { r: 4.5, y0: -14.5, y1: -5 }; const TR = TON.r + 0.62;
/** The front half with its legs: a ring of radius `a` at height `y`; small, on top of the barrel, its leg goes over the
 *  rim. `slap`: how far the leg hangs out from the barrel, for the rope that is still to spare. */
const tonHelft = (a, y, slap = 0) => {
  const rand = klem((4.7 - a) / 1.2); const d = 0.95 / a; const uit = a + 1.12; const e = 0.95 / TR; const w = d + (e - d) * (1 - rand);
  const q = (t, r, v) => [r * cos(t), v, r * sin(t)];
  const p = [q(-d, uit, y + 2.6), q(-d, uit, y + 1.2), q(-d, uit, y + 0.2), q(-0.72 * d, a + 0.75, y - 0.5)];
  for (const [t, v] of [[0.35 * d, -0.62], [d, -0.6], [0.3 * PI, -0.35], [0.5 * PI, 0], [0.7 * PI, 0.35], [PI - d, 0.6], [PI - 0.35 * d, 0.62]]) p.push(q(t, a, y + v));
  p.push(q(PI + 0.72 * d, a + 0.75, y + 0.5), q(PI + meng(e, d, rand), uit, y - 0.2));
  p.push(q(PI + meng(e, w, 0.5), meng(TR, 0.5 * (uit + TON.r), rand), meng(y - 1.5, TON.y1 + 0.62, rand)), q(PI + e, meng(TR, TON.r + 0.3, rand), Math.min(y - 2.4, TON.y1 + 0.4)));
  for (const s of [0.86, 0.62, 0.36, 0.08]) { const top = Math.min(y - 3.2, TON.y1 - 0.6); p.push(q(PI + e, TR + slap * sin(PI * s) ** 0.7, Math.max(TON.y0 - 0.4 * klem(slap), meng(TON.y0, top, s) + 0.45 * slap * (s - 0.25)))); }
  p.push(q(PI + e, TON.r - 0.6, TON.y0 - 0.5));
  return p;
};
/** The hand slows down towards the end. */
const uitloop = (f) => f * (1.5 - 0.5 * f * f);
const keerom = (p) => p.map(([x, y, z]) => [-x, y, -z]).toReversed();
const [TPX, TPY] = [-1.7, 2.8]; const TP = PAAL.map(([x, y, z]) => [x + TPX, y + TPY, z]).slice(0, -1);       // the paalsteek above the barrel
const TON_RING = 1.75; const TON_OP = TON.y1 + 1.6; const TON_OM = 5.1; const TON_HOOG = -8;
const opLengte = (p, l, van = 0) => { const sp = spoor(p); return sp.op(van + l); };
const lengteVan = (p) => spoor(p).lengte;
/** The rope from the middle under the barrel to the end, all there is of it. */
const tonEind = (a, y) => [[0, TON.y0 - 0.5, 0], ...keerom(tonHelft(a, y))];
const TON_LANG = lengteVan([...tonEind(TON_OM, TON_HOOG), [-5.6, -3.4, 0.45], ...TP.slice(29)]);
/** A path of `n` points, evenly spaced, over the first `l` of `p`. */
const eerste = (p, l, n = 46) => { const sp = spoor(p); return Array.from({ length: n }, (_, i) => sp.op((Math.min(l, sp.lengte) * i) / (n - 1))); };
/** How far the rope to spare hangs out, so that `lang(s)`, the length up to the tip, is all there is. */
const slapVoor = (lang) => { let [a, b] = [0, 45]; let [fa, fb] = [lang(a) - TON_LANG, lang(b) - TON_LANG]; if (fa >= 0) return 0; if (fb <= 0) return b;
  for (let i = 0; i < 40 && b - a > 0.002; i++) { const m = i % 2 ? (a + b) / 2 : a - (fa * (b - a)) / (fb - fa); const f = lang(m) - TON_LANG; if (Math.abs(f) < 0.002) return m; if (f < 0) { a = m; fa = f; } else { b = m; fb = f; } }
  return (a + b) / 2; };
/** The hook side: up on the right. `lus`: how far the lusje of the paalsteek has been made. */
const haak = (a, y, lus = 0) => {
  const [x, , z] = tonHelft(a, y)[0]; const voet = [[x + 0.35, y + 5, 0.6 * z]];
  if (!lus) return [[1.5, 60, 0], [meng(x, 1.5, 0.75), 18, 0.2 * z], [x + 0.6, y + 9, 0.4 * z], ...voet];
  return null;
};
const LINKS = [-0.36, 0.93];                    // the way the end points while it waits
const wacht = (a, y) => { const [x, h, z] = keerom(tonHelft(a, y)).at(-1); return [[x + LINKS[0] * 4, h + LINKS[1] * 4, z * 0.7], [x + LINKS[0] * 14, h + LINKS[1] * 14, 0.5], [x + LINKS[0] * 40, h + LINKS[1] * 40, 0.5]]; };
/** Step 2: the end is led along the enkele knoop up to `u` of its way; what is over hangs out on the right. */
const tonKnoop = (u) => {
  const A = tonHelft(TON_RING, TON_OP); const heel = (s) => [[0, TON.y0 - 0.5, 0], ...keerom(tonHelft(TON_RING, TON_OP, s)), ...wacht(TON_RING, TON_OP)];
  const kaal = heel(0); const n = 7; const sp0 = spoor(kaal); const l0 = meng(sp0.bij(n), TON_LANG, u);        // how far along the way without slack
  const met = (s) => { const p = heel(s); const sp = spoor(p); return { sp, tip: l0 + (sp.bij(n) - sp0.bij(n)) }; };
  const { sp, tip } = met(slapVoor((s) => met(s).tip)); const p = Array.from({ length: 90 }, (_, i) => sp.op((tip * i) / 89));
  const links = [...haak(TON_RING, TON_OP), ...A]; return { p: [...links, ...p], anker: links.length, tip: links.length + 89 };
};
/** Step 1: from flat on the ground, both parts up along the barrel and over it. */
const tonOp = (f) => {
  const doel = tonKnoop(0); const g = glad(klem(f / 0.55)); const h = glad(klem((f - 0.45) / 0.55)); const m = doel.p[doel.anker];
  const been = (kant, pad) => { const sp = spoor(pad); const hoek = (PI / 2) * g; const voet = TON.r - 0.2;
    return Array.from({ length: 60 }, (_, i) => { const l = (sp.lengte * i) / 59; const b = Math.max(0, l - voet); const r = 0.9; const boog = Math.min(b, r * hoek); const t = boog / r;
      const v = [kant * (Math.min(l, voet) + r * sin(t) + (b - boog) * cos(hoek)), TON.y0 - 0.5 + r * (1 - cos(t)) + (b - boog) * sin(hoek), 0]; return v.map((x, c) => meng(x, sp.op(l)[c], h)); }); };
  const L = been(-1, eerste(doel.p.slice(0, doel.anker + 1).toReversed(), 60)); const Q = been(1, doel.p.slice(doel.anker));
  return { p: [...L.toReversed(), ...Q.slice(1)], anker: 59, links: 59 - 22, rechts: 59 + 19, m };
};
const tonOpen = (f) => {
  const a = meng(TON_RING, TON_OM, glad(klem(f / 0.5))); const y = meng(TON_OP, TON_HOOG, glad(klem((f - 0.42) / 0.58)));
  const A = tonHelft(a, y); const links = [...haak(a, y), ...A]; const B = keerom(A);
  return { p: [...links, [0, TON.y0 - 0.5, 0], ...B, ...wacht(a, y)], anker: links.length, voor: links.length - 12, achter: links.length + 12 };
};
/** Step 4: the lusje of the paalsteek in the hook side (as paalLus). */
const TL = TP.slice(0, 24);
const tonLus = (f) => {
  const A = tonHelft(TON_OM, TON_HOOG); const n = TL.length - 1; const zak = glad(klem(f * 2)); const h = PI * (1 - glad(klem((f - 0.42) / 0.58))); const zij = (1 + cos(h)) / 2;
  const oud = spoor([...haak(TON_OM, TON_HOOG).slice(1), A[0]]); const naast = { 3: -0.5, 4: -0.8, 17: 2.75, 18: 3, 19: 3.4, 20: 3.9 };
  const lus = TL.map(([x0, y0, z], i) => {
    const [x, y] = [x0 - TPX, y0 - TPY]; const recht = oud.op((oud.lengte * i) / n); const om = i > 4 && i < 17; const bx = om ? x * cos(h) : meng(naast[i] ?? x, x, zij);
    return [meng(recht[0], bx + TPX, zak), meng(recht[1], y + TPY, zak), meng(recht[2], z * zij - (om ? 0.8 * x * sin(h) : 0), zak)];
  });
  const links = [[meng(1.5, TPX - 0.45, zak), 60, 0], ...lus, ...A.slice(1)];
  return { p: [...links, [0, TON.y0 - 0.5, 0], ...keerom(A), ...wacht(TON_OM, TON_HOOG)], anker: links.length, lus: 12 };
};
/** Step 5: the end through the lusje, round behind the hook side and back; `l`: how far along that way the tip is.
 *  What is over hangs out on the left. */
const TON_WEG = 29;
const tonPaal = (u, f = 1) => {
  const A = tonHelft(TON_OM, TON_HOOG); const links = [[-0.45 + TPX, 60, 0], ...TL, ...A.slice(1)]; const B = keerom(A); const [x, y, z] = B.at(-1);
  const heel = (s) => [[0, TON.y0 - 0.5, 0], ...B, ...(s > 0.02 ? [0.12, 0.35, 0.65, 0.88].map((q) => [meng(x, TP[TON_WEG][0], q) - s * sin(PI * q) ** 0.7, meng(y, TP[TON_WEG][1] - 1, q) + 0.5 * s * (q - 0.6), z * (1 - q)]) : [[-5.6, -3.4, 0.45]]), ...TP.slice(TON_WEG)];
  const vanaf = (s) => { const p = heel(s); return { sp: spoor(p), k: p.length - (TP.length - TON_WEG) }; };
  const tip = ({ sp, k }) => meng(sp.bij(k) - 1.5, sp.lengte, u); const v = vanaf(slapVoor((s) => tip(vanaf(s)))); const t = tip(v);
  // a bit further than the tip: the rope that is over lies along its way too, and not straight on into what it has to go behind
  const [e, e0] = [v.sp.op(v.sp.lengte), v.sp.op(v.sp.lengte - 0.5)]; const op1 = (l) => (l <= v.sp.lengte ? v.sp.op(l) : e.map((c, k) => c + ((c - e0[k]) / 0.5) * (l - v.sp.lengte)));
  let p = Array.from({ length: 96 }, (_, i) => op1((t * i) / 89));
  if (f < 1) { const oud = spoor([[0, TON.y0 - 0.5, 0], ...B, ...wacht(TON_OM, TON_HOOG)]); p = p.map((q, i) => q.map((c, k) => meng(oud.op((TON_LANG * i) / 89)[k], c, f) - (k === 2 ? 3 * sin(PI * f) * (i / 89) : 0))); }
  return { p: [...links, ...p], anker: links.length, tip: links.length + 89 };
};

export const KNOPEN = {
  ...PLATTINGEN,
  ...HAAKKNOPEN,
  tonsteek: {
    label: 'Tonsteek leggen', eind: ['eind'], voor: 130, ton: TON, boven: 0.36, kader: [1, -2, 40, 33], strak: [0, -1.5, 40, 33],
    begin: 'Leg het touw op de grond en zet de ton erop. Het korte eind steekt rechts uit.',
    stappen: [
      { naam: 'Om\u00adhoog', tekst: 'Breng beide parten langs de zijkanten omhoog.', houd: 'midden', recht: true, vorm: (f) => rondAf(tonOp(f), 3 * f), hand: ['links', 'rechts'], beelden: 90 },
      { naam: 'Enkele knoop', tekst: 'Leg er bovenop de ton een enkele knoop mee.', houd: 'midden', recht: true, vorm: (f) => rondAf(tonKnoop(uitloop(f)), 3), hand: ['tip'], beelden: 140 },
      { naam: 'Schuif omlaag', tekst: 'Trek de knoop open. Schuif de ene helft om de voorkant en de andere om de achterkant, tot ruim boven het midden.', houd: 'midden', recht: true, vorm: (f) => tonOpen(f), hand: ['voor', 'achter'], beelden: 90 },
      { naam: 'Lusje', tekst: 'Maak boven de ton een lusje in het staande part, zoals bij een paalsteek.', houd: 'midden', vorm: (f) => { const v = tonLus(f); return rondAf(v, 3 + 80 * tussenin(f, 0.15, 0.7), [25, 80]); }, hand: ['lus'], beelden: 70 },
      { naam: 'Paal\u00adsteek', tekst: 'Steek het korte eind van onder door het lusje, achter het staande part langs en weer omlaag door het lusje.', houd: 'midden', recht: true, vorm: (f) => rondAf(tonPaal(uitloop(klem((f - 0.3) / 0.7)), glad(klem(f / 0.3))), 6, [25, 74]), hand: ['tip'], beelden: 190 },
      { naam: 'Trek aan', tekst: 'Trek de paalsteek strak en hang het staande part aan de haak.', trek: { rek: 0.03 }, beelden: 60 },
    ],
  },

  'bunny-ears': {
    label: 'Bunny-ears leggen', voor: 190, na: 190, kader: [0, 0, 34, 19], strak: [2, 0, 30, 16.8],
    kaders: [[0, 0, 34, 19], [0, 0, 34, 19], [0, 0, 34, 19], [1.5, -2.2, 38, 21.2], [1.5, -2.2, 38, 21.2], [1.5, 0, 34, 19], [2, 0, 30, 16.8]],
    begin: 'Neem het touw dubbel. Neem een extra lange bocht: je maakt er twee lussen van.',
    stappen: [
      { naam: 'Lus', tekst: 'Maak met het dubbele touw een lus over het staande part.', ...bochtStap(BA, 52, BA.bij(BLUS)), beelden: 60 },
      { naam: 'Achter\u00adlangs', tekst: 'Sla de bocht achter het staande part langs.', ...bochtStap(BA, BA.bij(BLUS), BA.bij(BACHTER)), beelden: 45 },
      { naam: 'Naar voren', tekst: 'Haal de lange bocht naar voren, over de lus, en laat hem onder de knoop hangen.', ...bochtStap(BA, BA.bij(BACHTER), BA.lengte - 2.6), beelden: 60 },
      { naam: 'Twee oren', tekst: 'Vouw de bocht dubbel en haal alleen het midden door de lus. Zo krijg je twee lussen: de oren. De rest van de bocht blijft onder de knoop hangen.', recht: true, vorm: vouw, hand: ['oor1', 'oor2'], beelden: 110 },
      { naam: 'Erover\u00adheen', tekst: 'Trek de rest van de bocht open. Haal hem over allebei de oren heen, tot achter de knoop.', recht: true, vorm: (f) => rondAf(oren(DA.lengte - 1, 1.5 + 3 * glad(klem((f - 0.75) / 0.25)), 0.1 + 0.3 * glad(klem((f - 0.75) / 0.25)), 4 * f, 1 - glad(klem((f - 0.7) / 0.3))), 3), hand: ['anker'], beelden: 130 },
      { naam: 'Trek aan', tekst: 'Trek de oren naar buiten, tot de rest van de bocht strak om hun hals ligt. Leg de strengen netjes naast elkaar en trek ook de andere kant aan.', trek: { rek: 0.08, pen: [[12.6, 2.7, 0.9, 0.6, 0.6], [12.6, -2.7, 0.9, 0.6, -0.6]] }, beelden: 70 },
    ],
  },

  bootsmanstoeltje: {
    label: 'Bootsmanstoeltje leggen', eind: ['eind'], voor: 240, plank: PLANK, boven: 0.62, opzij: 0.42, kader: [4.5, 0.5, 30, 22], strak: [2.5, 2, 30, 22],
    begin: 'Begin een eind van de kop van de plank. Houd het korte eind vast, aan de kant van het midden van de plank.',
    stappen: [
      { naam: 'Drie slagen', tekst: 'Leg het lange eind over de plank. Maak er dan twee keer een lus in en schuif die over de kop. Zo liggen er drie slagen naast elkaar, en je hoeft het lange eind nergens omheen te halen. Trek elke slag meteen strak.', houd: 'midden', recht: true, vorm: plankSlagen, hand: ['vast', 'hand'], beelden: 330 },
      { naam: 'Eerste over tweede', tekst: 'Leg de slag van het eind over de slag ernaast heen, tot tussen de andere twee.', houd: 'tip', recht: true, vorm: (f) => { const v = eersteOver(glad(f)); return { p: v.p.slice(0, -1), anker: v.p.length - 2, slag: v.slag }; }, hand: ['slag'], beelden: 80 },
      { naam: 'Over de kop', tekst: 'Til de slag op die nu het verst van de kop ligt. Haal hem over de andere twee en over de kop van de plank heen.', recht: true, vorm: (f) => tweedeOver(5 * f), hand: ['anker'], beelden: 150 },
      { naam: 'Om\u00adhoog', tekst: 'Breng beide einden omhoog.', recht: true, vorm: (f) => tweedeOver(5, Math.max(f, 0.001)), beelden: 120 },
      { naam: 'Trek aan', tekst: 'Trek beide einden aan. Het touw klemt langs beide randen van de plank. Knoop boven de plank het eind met een paalsteek om het staande part.', trek: { rek: 0.05 }, beelden: 60 },
    ],
  },

  achtknoop: {
    label: 'Achtknoop leggen', eind: ['eind'], kader: [0, 0, 28, 15], strak: [0, 0, 20, 10.7],
    begin: 'Het eind is het stuk waarmee je de knoop legt. De rest van het touw is het staande part.',
    stappen: [
      { naam: 'Lus', tekst: 'Maak met het eind een lus over het staande part.', ...langs(ACHT, 0.1, 0.6), beelden: 60 },
      { naam: 'Achter\u00adlangs', tekst: 'Sla het eind achter het staande part langs.', ...langs(ACHT, 0.6, 0.75), beelden: 30 },
      { naam: 'Door de lus', tekst: 'Steek het eind van voren door de lus.', ...langs(ACHT, 0.75, 1), beelden: 40 },
      { naam: 'Trek aan', tekst: 'Trek aan beide kanten: je ziet een acht.', trek: {}, beelden: 40 },
    ],
  },
  paalsteek: {
    label: 'Paalsteek leggen', eind: ['eind'], voor: 130, kader: [0, 0, 27, 25], strak: [0, -1, 23, 21.3],
    begin: 'Houd het eind in je ene hand. Met je andere hand maak je zo een lusje in het staande part.',
    stappen: [
      { naam: 'Lusje', tekst: 'Maak een klein lusje in het staande part. Het deel naar het eind toe ligt bovenop.', houd: 'tip', vorm: (f) => { const v = paalLus(f); return rondAf({ ...v, lus: 11 }, 30 * tussenin(f, 0.15, 0.7)); }, hand: ['lus'], beelden: 60 },
      { naam: 'Erdoor', tekst: 'Het konijn komt uit zijn hol: steek het eind van onder door het lusje.', ...langs(PAAL, 0.49, 0.79), beelden: 55 },
      { naam: 'Om de boom', tekst: 'Het loopt om de boom heen: haal het eind achter het staande part langs.', ...langs(PAAL, 0.79, 0.89), beelden: 25 },
      { naam: 'Terug', tekst: 'Het gaat weer terug zijn hol in: steek het eind door het lusje omlaag.', ...langs(PAAL, 0.89, 1), beelden: 25 },
      { naam: 'Trek aan', tekst: 'Houd de lus en het eind vast en trek aan het staande part.', trek: { pen: [[1, -8, 2.6]] }, beelden: 40 },
    ],
  },
  mastworp: {
    label: 'Mastworp leggen om een paal', eind: ['eind'], paal: { y: 0, z: 0, r: MW }, kader: [0, 0, 26, 18], strak: [0, 0, 15, 10.4],
    begin: 'Leg het eind voor de paal langs omhoog.',
    stappen: [
      { naam: 'Eerste slag', tekst: 'Sla het eind over de paal en haal het er achter langs weer naar je toe.', ...langs(MAST, 0.06, 0.38), beelden: 45 },
      { naam: 'Schuin over', tekst: 'Leg het schuin over de eerste slag heen.', ...langs(MAST, 0.38, 0.58), beelden: 35 },
      { naam: 'Onder\u00addoor', tekst: 'Ga nog een keer om de paal en steek het eind onder de schuine slag door.', ...langs(MAST, 0.58, 1), beelden: 50 },
      { naam: 'Trek aan', tekst: 'Schuif de slagen tegen elkaar en trek aan beide einden. Ze liggen nu naast elkaar onder de schuine slag.', trek: { schuif: 0.5 }, beelden: 55 },
    ],
  },
  'mastworp-lussen': {
    label: 'Mastworp van twee lussen, over een staande paal', staand: true, boven: 0.65, voor: 90, na: 110,
    paal: { y: 0, z: 0, r: 1.5, top: 4.5 }, kader: [3.5, 4, 25, 20], strak: [0, 0.8, 16, 12.8],
    begin: 'Dit kan als je bij de bovenkant van de paal kunt. Je hebt het eind van het touw niet nodig.',
    stappen: [
      { naam: 'Eerste lus', tekst: 'Maak een lus in het touw. Het deel dat verder loopt, ligt bovenop.', vorm: (f) => rondAf(lussen({ h1: HOOG, f1: f, f2: null }), 8 * tussenin(f, 0.2, 0.6)), hand: ['anker'], beelden: 50 },
      { naam: 'Tweede lus', tekst: 'Maak ernaast nog een lus, precies dezelfde kant op.', vorm: (f) => rondAf(lussen({ h1: HOOG, h2: HOOG, x2: 9, f2: f }), 8 * tussenin(f, 0.2, 0.6)), hand: ['tweede'], beelden: 50 },
      { naam: 'Onder elkaar', tekst: 'Schuif de tweede lus onder de eerste. Leg hem er niet bovenop, want dan houdt de steek niet.', vorm: (f) => lussen({ h1: HOOG + 0.5 * klem(f * 2), h2: HOOG - 1.9 * klem(f * 2), x2: 9 * (1 - klem(f * 1.6 - 0.6)) }), hand: ['tweede'], beelden: 55 },
      { naam: 'Over de paal', tekst: 'Schuif de twee lussen samen over de bovenkant van de paal.', vorm: (f) => lussen({ h1: HOOG * (1 - f) + 0.5 + 0.7 * f, h2: HOOG * (1 - f) - 1.9 + 0.7 * f, x2: 0 }), hand: ['anker', 'tweede'], beelden: 50 },
      { naam: 'Trek aan', tekst: 'Trek aan beide einden. Het schuine stuk ligt over de twee einden heen.', trek: { schuif: 0.5 }, beelden: 50 },
    ],
  },
  'halve-steek': {
    label: 'Halve steek leggen om een paal', staand: true, eind: ['eind'], paal: { y: 9, z: 0, r: MW }, kader: [0, 0, 29, 18], strak: [-3, 0, 20, 12.4],
    begin: 'Het eind is het stuk waarmee je de knoop legt. De rest van het touw is het staande part.',
    stappen: [
      { naam: 'Om de paal', tekst: 'Leg het touw om de paal.', ...langs(HALF, 0.12, 0.52), beelden: 45 },
      { naam: 'Om het touw', tekst: 'Ga met het eind achter het staande part langs en eroverheen terug.', ...langs(HALF, 0.52, 0.85), beelden: 45 },
      { naam: 'Onder\u00addoor', tekst: 'Steek het eind onder zichzelf door.', ...langs(HALF, 0.85, 1), beelden: 25 },
      { naam: 'Trek aan', tekst: 'Trek aan het staande part. Het eind klemt vast.', trek: { eind: [0.5, 2.2, 0.8], rek: 0.06 }, beelden: 40 },
    ].map(rechtop),
  },
  slipsteek: {
    label: 'Slipsteek leggen om een paal', staand: true, eind: ['eind'], voor: 110, paal: { y: 9, z: 0, r: MW }, kader: [0, 4, 29, 25], strak: [-3, 0.5, 20, 17.2],
    begin: 'Hij lijkt op de halve steek, maar je steekt het eind dubbel door.',
    stappen: [
      { naam: 'Om de paal', tekst: 'Leg het touw om de paal.', ...langs(HALF, 0.12, 0.45), beelden: 45 },
      { naam: 'Dubbel', tekst: 'Ga met het eind achter het staande part langs. Vouw het eind dubbel: dat is de bocht.', ...langs(SLIP, 9.9 / (SLIP.length - 1), 1), beelden: 75 },
      { naam: 'Bocht erdoor', tekst: 'Steek de bocht over het staande part en onder het touw door. Het eind zelf blijft erbuiten.', vorm: (f) => slip(f), hand: ['anker'], beelden: 50 },
      { naam: 'Trek aan', tekst: 'Trek aan het staande part: de bocht klemt. Trek je aan het korte eind, dan schiet hij los.', trek: { eind: [-2.5, 2.2, 0], rek: 0.05, pen: [[-3.2, 4.4, 0.7, 0.4, 2.2]] }, beelden: 40 },
    ].map(rechtop),
  },
  leeuwerikskop: {
    label: 'Leeuwerikskop leggen om een stok', eind: ['eind'], voor: 90, paal: { y: 0, z: 0, r: LK }, kader: [0, -3, 24, 18], strak: [0, -3, 20, 15], boven: -0.2,
    begin: 'Het ene eind van het touw zit vast. Je legt de knoop met het andere eind.',
    stappen: [
      { naam: 'Over de stok', tekst: 'Haal het eind voor de stok omhoog, eroverheen en achterlangs weer omlaag.', ...stukje(LEEUW, 2.4, 8), beelden: 50 },
      { naam: 'Voor\u00adlangs', tekst: 'Ga onder de stok naar voren en leg het eind dwars over het staande part heen.', ...stukje(LEEUW, 8, 13), beelden: 40 },
      { naam: 'Terug', tekst: 'Ga nu andersom om de stok: achterlangs omhoog en eroverheen naar je toe.', ...stukje(LEEUW, 13, 19.5), beelden: 50 },
      { naam: 'Onder\u00addoor', tekst: 'Steek het eind onder het dwarse stuk door omlaag.', ...stukje(LEEUW, 19.5, 23), beelden: 35 },
      { naam: 'Trek aan', tekst: 'Trek aan beide einden. Het dwarse stuk klemt ze vast.', trek: { rek: 0.03 }, beelden: 45 },
    ],
  },
  'platte-knoop': {
    label: 'Platte knoop leggen', r: [0.5, 0.5], eind: ['eind', 'eind'], kader: [0, 0, 24, 15], strak: [0, 0, 17, 10.625],
    begin: 'Neem in elke hand een eind.',
    stappen: [
      { naam: 'Over elkaar', tekst: 'Leg het ene eind over het andere en steek het onder door.', ...samen(PLAT, [0.1, 0.1], [0.5, 0.5]), beelden: 60 },
      { naam: 'Nog een keer', tekst: 'Doe het nog een keer, maar nu andersom. Lag eerst rechts bovenop? Dan nu links.', ...samen(PLAT, [0.5, 0.5], [1, 1]), beelden: 75 },
      { naam: 'Trek aan', tekst: 'Trek aan. Van elk touw liggen het eind en het lange stuk aan dezelfde kant.', trek: { samen: 0.32, rek: 0.03 }, beelden: 45 },
    ],
  },
  schootsteek: {
    label: 'Schootsteek leggen', r: [0.8, 0.5], eind: ['eind', 'eind'], kader: [0, -1, 29, 18], strak: [0, -1, 25, 15.52],
    begin: 'Heb je een dik en een dun touw? Maak dan de bocht in het dikke.',
    stappen: [
      { naam: 'Bocht', tekst: 'Maak met het dikke touw een bocht, een U.', ...samen(SCHOOT, [0.12, 0.05], [1, 0.05]), beelden: 60 },
      { naam: 'Erdoor', tekst: 'Steek het dunne touw van onder door de bocht.', ...samen(SCHOOT, [1, 0.05], [1, 5.4 / 19]), beelden: 40 },
      { naam: 'Erom\u00adheen', tekst: 'Sla het achter beide benen van de bocht langs, dicht bij de ronding.', ...samen(SCHOOT, [1, 5.4 / 19], [1, 13.5 / 19]), beelden: 55 },
      { naam: 'Onder\u00addoor', tekst: 'Steek het onder zichzelf door, niet onder de bocht.', ...samen(SCHOOT, [1, 13.5 / 19], [1, 1]), beelden: 40 },
      { naam: 'Trek aan', tekst: 'Trek aan de lange stukken. De twee korte einden liggen aan dezelfde kant.', trek: { samen: 0.7, rek: 0.03 }, beelden: 45 },
    ],
  },
  'dubbele-schootsteek': {
    label: 'Dubbele schootsteek leggen', r: [0.8, 0.5], eind: ['eind', 'eind'], kader: [0, -1, 31, 19], strak: [0, -1, 27, 16.5],
    begin: 'Maak de bocht in het dikke touw.',
    stappen: [
      { naam: 'Bocht', tekst: 'Maak met het dikke touw een bocht, een U. Steek het dunne touw er van onder door.', recht: true, houd: 'tip', vorm: (f) => [tot(SCHOOT2[0], meng(0.12, 1, klem(f * 1.6))), tot(SCHOOT2[1], meng(0.05, 5 / 30, klem(f * 2.7 - 1.7)))], beelden: 80 },
      { naam: 'Eén keer', tekst: 'Sla het achter beide benen van de bocht langs en steek het onder zichzelf door.', ...samen(SCHOOT2, [1, 5 / 30], [1, 18.5 / 30]), beelden: 75 },
      { naam: 'Twee keer', tekst: 'Doe dat nog een keer, aan de kant van de ronding. Steek het weer onder zichzelf door.', ...samen(SCHOOT2, [1, 18.5 / 30], [1, 1]), beelden: 75 },
      { naam: 'Trek aan', tekst: 'Leg de twee slagen naast elkaar en trek aan de lange stukken.', trek: { samen: 0.7, rek: 0.03 }, beelden: 45 },
    ],
  },
  chirurgenknoop: {
    label: 'Chirurgenknoop leggen', r: [0.5, 0.5], eind: ['eind', 'eind'], kader: [0, 0, 32, 20], strak: [0, 0, 23, 14.4],
    begin: 'Neem in elke hand een eind.',
    stappen: [
      { naam: 'Twee keer', tekst: 'Sla de einden twee keer om elkaar heen. Zo schiet de eerste helft niet terug.', ...samen(CHIRURG, [0.06, 0.06], [0.6, 0.6]), beelden: 90 },
      { naam: 'Eén keer', tekst: 'Leg de tweede helft zoals bij de platte knoop: andersom, en één keer om elkaar.', ...samen(CHIRURG, [0.6, 0.6], [1, 1]), beelden: 70 },
      { naam: 'Trek aan', tekst: 'Trek aan. De extra slag houdt de knoop op zijn plek.', trek: { samen: 0.12, rek: 0.07 }, beelden: 45 },
    ],
  },
  oudewijvenknoop: {
    label: 'Zo ontstaat een oudewijvenknoop', r: [0.5, 0.5], eind: ['eind', 'eind'], kader: [0, 0, 24, 15], strak: [0, 0, 20, 12.5],
    begin: 'Zo gaat het fout. Kijk goed naar de tweede stap.',
    stappen: [
      { naam: 'Over elkaar', tekst: 'De eerste helft is hetzelfde als bij de platte knoop.', ...samen(WIJF, [0.1, 0.1], [0.5, 0.5]), beelden: 60 },
      { naam: 'Fout', tekst: 'Hier gaat het mis: de tweede helft wordt dezelfde kant op gelegd in plaats van andersom.', ...samen(WIJF, [0.5, 0.5], [1, 1]), beelden: 75 },
      { naam: 'Scheef', tekst: 'Trek je eraan, dan komen de korte einden scheef te staan. Hij slipt of trekt muurvast.', trek: { samen: 0.25, eind: [[4.5, 3, 2], [-4.5, 3, -2]], rek: 0.08 }, beelden: 55 },
    ],
  },
  vissersknoop: {
    label: 'Vissersknoop leggen', r: [0.5, 0.5], eind: ['eind', 'eind'], kader: [0, 0, 40, 17.8], strak: [0, 0, 22, 9.8],
    begin: 'Leg de twee einden een flink stuk naast elkaar, in tegengestelde richting.',
    stappen: [
      { naam: 'Eerste knoop', tekst: 'Leg met het ene eind een gewone knoop om het andere touw heen.', recht: true, houd: 'tip', vorm: (f) => [tot(VISSER[0], meng(4 / 22, 1, f)), tot(VISSER[1], 4 / 22)], beelden: 110 },
      { naam: 'Tweede knoop', tekst: 'Doe hetzelfde met het andere eind om het eerste touw.', ...samen(VISSER, [1, 4 / 22], [1, 1]), beelden: 95 },
      { naam: 'Trek aan', tekst: 'Trek aan de lange stukken. De twee knoopjes schuiven naar elkaar toe.', trek: { eind: [[-9.7, -0.4, 0], [9.7, 0.4, 0]], sleep: 19, rek: 0.03 }, beelden: 70 },
    ],
  },
  karaaksteek: {
    label: 'Karaaksteek leggen', r: [0.5, 0.5], eind: ['eind', 'eind'], kader: [0.5, 0, 33, 17], strak: [0.5, 0, 28, 14.4],
    begin: 'Je legt eerst een lus met het ene touw. Daar weef je het andere doorheen.',
    stappen: [
      { naam: 'Lus', tekst: 'Leg een lus in het ene touw. Het eind ligt over het staande part.', ...samen(KARAAK, [0.02, 0.02], [1, 0.02]), beelden: 80 },
      { naam: 'Over de lus', tekst: 'Leg het andere touw over de lus heen.', ...samen(KARAAK, [1, 0.02], [1, 8.5 / 23]), beelden: 50 },
      { naam: 'Achter\u00adlangs', tekst: 'Ga achter het staande part van het eerste touw langs en dan over het eind heen.', ...samen(KARAAK, [1, 8.5 / 23], [1, 15.5 / 23]), beelden: 50 },
      { naam: 'Weven', tekst: 'Weef door de lus: onder de lus, over je eigen touw, en weer onder de lus door.', ...samen(KARAAK, [1, 15.5 / 23], [1, 1]), beelden: 55 },
      { naam: 'Trek aan', tekst: 'Trek stevig aan de twee lange stukken. De knoop slaat om en wordt compact.', trek: { rek: 0.03 }, beelden: 60 },
    ],
  },
  constrictorknoop: {
    label: 'Constrictorknoop leggen', eind: ['eind'], paal: { y: 0, z: 0, r: MW }, kader: [1, -0.5, 26, 18], strak: [0.5, 0, 17, 11.8],
    begin: 'Hij begint net als de mastworp.',
    stappen: [
      { naam: 'Eerste slag', tekst: 'Sla het eind over de paal en haal het er achterlangs weer naar je toe.', ...stukje(CONSTR, 1.5, 11), beelden: 45 },
      { naam: 'Schuin over', tekst: 'Leg het schuin over de eerste slag en ga nog een keer om de paal.', ...stukje(CONSTR, 11, 23), beelden: 55 },
      { naam: 'Onder\u00addoor', tekst: 'Steek het eind nu onder de schuine slag én onder de eerste slag door.', ...stukje(CONSTR, 23, CONSTR.length - 1), beelden: 50 },
      { naam: 'Trek aan', tekst: 'Schuif de slagen tegen elkaar en trek hard aan beide einden.', trek: { schuif: 1, rek: 0.04 }, beelden: 50 },
    ],
  },
  'mastworp-voorslag': {
    label: 'Mastworp met voorslag leggen', eind: ['eind'], voor: 130, paal: { y: 0, z: 0, r: MW }, kader: [0, 0, 26, 18], strak: [0, 0, 17, 11.8],
    begin: 'De extra slag komt aan de kant waar de kracht naartoe trekt.',
    stappen: [...voorslagStappen('de paal'), { naam: 'Trek aan', tekst: 'Schuif de slagen tegen elkaar en trek goed aan.', trek: { schuif: 1 }, beelden: 55 }],
  },
  derdehandsteek: {
    label: 'Derdehandsteek leggen op een tros', eind: ['eind'], voor: 130, paal: { y: 0, z: 0, r: MW, touw: 'b' }, kader: [0, 0, 26, 18], strak: [0, 0, 17, 11.8],
    begin: 'Het dikke touw staat al strak. De extra slag komt aan de kant waar je naartoe trekt.',
    stappen: [...voorslagStappen('de tros'), { naam: 'Trek aan', tekst: 'Schuif de slagen tegen elkaar. Trek schuin, naar de kant van de twee slagen.', trek: { schuif: 1 }, beelden: 55 }],
  },
  werpankersteek: {
    label: 'Werpankersteek leggen', eind: ['eind'], voor: 130, paal: { y: 6, z: 0, r: MW }, kader: [0.5, -1, 22, 21], strak: [0.5, -0.5, 20, 19.1],
    begin: 'De paal kan ook een ring of een oog zijn.',
    stappen: [
      { naam: 'Twee slagen', tekst: 'Sla het eind twee keer om de paal of door de ring. Trek de slagen nog niet aan.', ...stukje(ANKER, 2, 18), beelden: 75 },
      { naam: 'Onder\u00addoor', tekst: 'Leg het eind over het staande part heen, ga eromheen en steek het onder beide slagen door.', ...stukje(ANKER, 18, 28), beelden: 60 },
      { naam: 'Halve steek', tekst: 'Leg nog een halve steek om het staande part.', ...stukje(ANKER, 28, ANKER.length - 1), beelden: 70 },
      { naam: 'Trek aan', tekst: 'Schuif de halve steek omhoog en trek alles aan. Het eind zit klem onder de slagen.', trek: { eind: [0, 5.6, 0], sleep: 13, rek: 0.05 }, beelden: 60 },
    ],
  },
  marlsteek: {
    label: 'Marlsteek leggen langs een giek', eind: ['eind'], voor: 210, paal: { y: 0, z: 0, r: MR }, kader: [0, 0, 38, 20], strak: [0, 0, 38, 20],
    begin: 'De lijn zit links al vast. Je werkt van links naar rechts.',
    stappen: [
      { naam: 'Eromheen', tekst: 'Leg de lijn langs de giek. Sla hem omlaag om de giek heen en achterlangs weer omhoog.', ...stukje(MARL, 3, 16), beelden: 60 },
      { naam: 'Over en onder', tekst: 'Ga eerst over de lijn heen en steek hem er dan onderdoor.', ...stukje(MARL, 16, 25), beelden: 50 },
      { naam: 'Nog een keer', tekst: 'Een stukje verder doe je hetzelfde: eromheen, erover en eronderdoor.', ...stukje(MARL, 25, 48), beelden: 80 },
      { naam: 'En door', tekst: 'Zo ga je door tot het eind van de giek. Houd de steken even ver uit elkaar.', ...stukje(MARL, 48, MARL.length - 1), beelden: 80 },
      { naam: 'Trek aan', tekst: 'Trek de lijn strak. Doe dat eigenlijk na elke steek.', trek: { rek: 0.03 }, beelden: 45 },
    ],
  },
  topreepsteek: {
    label: 'Topreepsteek leggen', staand: true, eind: ['eind'], voor: 190, paal: { y: -5 / 8, z: 0, r: 0.62, top: -9.5 }, kader: [0, 0, 34, 32], strak: [0, 0, 34, 32],
    begin: 'De lijn komt van de tent, boven. Beneden staat de haring.',
    stappen: [
      { naam: 'Eerste knoop', tekst: 'Leg een enkele knoop in de lijn. Trek hem nog niet strak.', ...stukje(TOPREEP, 1.5, TKNOOP + 4), beelden: 70 },
      { naam: 'Tweede knoop', tekst: 'Leg er een stukje verder nog een, precies zo.', ...stukje(TOPREEP, TKNOOP + 4, 2 * TKNOOP + 7), beelden: 70 },
      { naam: 'Om de haring', tekst: 'Sla het eind om de haring en breng het terug omhoog.', ...stukje(TOPREEP, 2 * TKNOOP + 7, TOPREEP.length - 17), beelden: 60 },
      { naam: 'Erdoor', tekst: 'Steek het eind door de bovenste knoop en daarna door de onderste.', ...stukje(TOPREEP, TOPREEP.length - 17, TOPREEP.length - 1), beelden: 70 },
      { naam: 'Trek aan', tekst: 'Trek de twee knopen aan. Ze klemmen het eind vast.', trek: { rek: 0.03 }, beelden: 45 },
    ].map(rechtop),
  },
  vriendschapsknoop: {
    label: 'Vriendschapsknoop leggen', r: [0.5, 0.5], eind: ['eind', 'eind'], voor: 130, kader: [1, -0.5, 28, 21], strak: [0, 0, 20, 15],
    begin: 'De das hangt om je nek. Je knoopt met de twee punten.',
    stappen: [
      { naam: 'Ene punt', tekst: 'Leg met de ene punt een bocht omlaag, dan een bocht omhoog, en laat hem omlaag hangen.', recht: true, houd: 'tip', vorm: (f) => [tot(VRIEND[0], meng(0.05, 1, f)), tot(VRIEND[1], 1.6 / (VRIEND[1].length - 1))], beelden: 90 },
      { naam: 'Dwars', tekst: 'Ga met de andere punt dwars door die bochten: onder, over, over.', ...samen(VRIEND, [1, 1.6 / (VRIEND[1].length - 1)], [1, 13 / (VRIEND[1].length - 1)]), beelden: 60 },
      { naam: 'Terug', tekst: 'Ga een stukje lager terug: onder, over, onder.', ...samen(VRIEND, [1, 13 / (VRIEND[1].length - 1)], [1, 21 / (VRIEND[1].length - 1)]), beelden: 60 },
      { naam: 'Nog een keer', tekst: 'En weer naar de andere kant: over, over, onder.', ...samen(VRIEND, [1, 21 / (VRIEND[1].length - 1)], [1, 1]), beelden: 65 },
      { naam: 'Trek aan', tekst: 'Trek de punten en de bochten om de beurt aan. Aan de voorkant zie je een vierkantje.', trek: { rek: 0.04 }, beelden: 60 },
    ],
  },
  'turkse-knoop': {
    label: 'Turkse knoop leggen', eind: ['eind'], voor: 330, vingers: { r: VR, tip: [9.4, 7.8] }, kader: [0, 0, 28, 24], strak: [0, 0, 24, 20.6],
    begin: 'Je legt de knoop om twee vingers. De binnenkant van je hand is naar je toe.',
    stappen: [
      { naam: 'Eerste slag', tekst: 'Leg het touw schuin over je vingers en haal het achterlangs.', ...turksStap((f) => ({ tot: meng(-20, 250, f), los1: 1 })), beelden: 70 },
      { naam: 'Kruis', tekst: 'Kom weer naar voren en kruis over de eerste slag heen.', ...turksStap((f) => ({ tot: meng(250, 600, f), los1: 1 })), beelden: 85 },
      { naam: 'Onder\u00addoor', tekst: 'Kom nog een keer naar voren. Ga over de tweede slag en onder de eerste door.', ...turksStap((f) => ({ tot: meng(600, 805, f), los1: 1 })), beelden: 60 },
      { naam: 'Draai om', tekst: 'Draai je hand om. Aan deze kant liggen twee slagen naast elkaar.', ...turksStap((f) => ({ tot: 805, los1: 1, draai: PI * glad(f) })), beelden: 55 },
      { naam: 'Links over rechts', tekst: 'Schuif de linkerslag over de rechterslag heen. Zo komt er een gat tussen.', ...turksStap((f) => ({ tot: 805, los1: 1 - glad(f), draai: PI })), beelden: 45 },
      { naam: 'Vlecht', tekst: 'Vlecht het eind er doorheen: om en om over en onder, tot je weer bij het begin bent.', ...turksStap((f) => ({ tot: meng(805, 985, f), draai: PI })), beelden: 90 },
      { naam: 'Draai terug', tekst: 'Draai je hand terug. Het basispatroon is klaar: het eind komt uit naast het begin.', ...turksStap((f) => ({ tot: meng(985, 1035, f), draai: PI * (1 + glad(f)) })), beelden: 55 },
      { naam: 'Volg het touw', tekst: 'Volg nu met het eind precies de weg van het begin, overal ernaast. Ga zo de hele knoop rond.', ...turksStap((f) => ({ tot: meng(1035, 2105, f), dub: glad(klem(f * 12)), draai: 2 * PI })), beelden: 170 },
      { naam: 'Haal eraf', tekst: 'Haal je vingers eruit. Trek de slagen een voor een aan en werk de einden aan de binnenkant weg.', ...turksStap((f) => ({ tot: 2105, dub: 1, draai: 2 * PI, uit: 40 * glad(klem(f * 1.6)), kantel: 0.75 * glad(klem(f * 2 - 1)) })), beelden: 70 },
    ],
  },
  'turkse-knoop-plat': {
    label: 'Turkse knoop leggen', eind: ['eind'], voor: 190, kader: [0, 0, 24, 21], strak: [0, 0, 22, 19.25],
    begin: 'Hier zie je hem plat. Leg hem straks om een paar vingers of een buisje.',
    stappen: [
      { naam: 'Eerste rondje', tekst: 'Ga een keer rond, met bochten naar binnen en naar buiten.', ...stukje(TURKS, 2, 28), beelden: 80 },
      { naam: 'Tweede rondje', tekst: 'Ga nog een keer rond. Je kruist het eerste rondje steeds: om de beurt eronder en erover.', ...stukje(TURKS, 28, 57), beelden: 100 },
      { naam: 'Derde rondje', tekst: 'In het derde rondje vlecht je het eind om en om door de rest, tot je bij het begin bent.', ...stukje(TURKS, 57, TURKS.length - 1), beelden: 100 },
    ],
  },
  galeisteek: {
    label: 'Galeisteek leggen met een stok', eind: ['eind'], voor: 120, paal: { y: 0, z: 0, r: 1.2, top: -24 }, kader: [1, 0, 30, 25], strak: [1, 0, 26, 21.7],
    begin: 'Het touw loopt naar beneden, naar de last.',
    stappen: [
      { naam: 'Lus', tekst: 'Leg een lus in het touw. Het eind gaat achter het touw langs.', recht: true, houd: 'tip', vorm: (f) => tot(galei(0), meng(0.07, 1, f)), beelden: 90 },
      { naam: 'Over het touw', tekst: 'Schuif de lus opzij, over het touw dat naar de last gaat. Dat touw loopt nu achter de lus.', houd: 'tip', vorm: (f) => tot(galei(f), 1), hand: [19], beelden: 60 },
      { naam: 'Stok erdoor', tekst: 'Steek de stok over de zijkanten van de lus en onder het touw naar de last door.', recht: true, houd: 'tip', vorm: (f) => tot(galei(1, glad(klem(f * 3))), 1), stok: [-24, 24], beelden: 80 },
      { naam: 'Trek aan', tekst: 'Trek aan het touw naar de last. De lus klemt om de stok.', trek: { rek: 0.03 }, beelden: 45 },
    ],
  },
  treksteek: {
    label: 'Treksteek leggen om een tak', voor: 85, na: 85, paal: { y: 0, z: 0, r: 1.25 }, kader: [0, -0.5, 27, 27], strak: [0, -0.5, 27, 27],
    begin: 'Je werkt met drie bochten uit het midden van het touw. De einden gebruik je pas als laatste.',
    stappen: [
      { naam: 'Bocht 1', tekst: 'Leg een bocht achter de tak langs, zodat hij aan de voorkant over de tak hangt.', ...bochtOp((f) => trek3(f, 0, 0), ['anker']), beelden: 60 },
      { naam: 'Bocht 2', tekst: 'Maak een bocht in het eind waar de last aan komt, hier rechts. Steek hem voor de tak langs door bocht 1.', ...bochtOp((f) => trek3(1, Math.max(f, 0.001), 0), ['twee']), beelden: 80 },
      { naam: 'Bocht 3', tekst: 'Maak een bocht in het andere eind en steek die voor de tak langs door bocht 2.', ...bochtOp((f) => rondAf(trek3(1, 1, Math.max(f, 0.001)), 2 * tussenin(f)), ['drie']), beelden: 80 },
      { naam: 'Trek aan', tekst: 'Trek het eind met de last aan. De bochten klemmen elkaar tegen de tak.', vorm: (f) => trek3(1, 1, 1, f), beelden: 45 },
      { naam: 'Ruk: los', tekst: 'Een ruk aan het andere eind trekt bocht 3 eruit. Dan schiet bocht 2 los, en het hele touw valt van de tak.', recht: true, vorm: (f) => (f < 0.12 ? trek3(1, 1, 1, 1 - f / 0.12) : f < 0.4 ? rondAf(trek3(1, 1, Math.max(1 - (f - 0.12) / 0.28, 0)), 2 * tussenin((f - 0.12) / 0.28)) : f < 0.7 ? trek3(1, Math.max(1 - (f - 0.4) / 0.3, 0), 0) : trek3(1 - (f - 0.7) / 0.3, 0, 0)), beelden: 110 },
    ],
  },
  opschieten: {
    label: 'Touw opschieten', eind: ['beide'], kader: [0, 1, 42, 38], strak: [0, 1, 40, 37],
    begin: 'Houd het begin van het touw in één hand.',
    stappen: [
      { naam: 'Lussen', tekst: 'Leg met je andere hand steeds een lus erbij, allemaal even groot. Draai het touw een beetje mee, dan komen er geen kinken in.', recht: true, vorm: (f) => opschiet({ lus: f < 0.5 ? f * 4 : 2 + (f - 0.5) * 6 }), hand: ['boven', 'hand'], beelden: 200 },
      { naam: 'Wikkelen', tekst: 'Wikkel het laatste stuk een paar keer strak om de bundel.', recht: true, vorm: (f) => opschiet({ hals: glad(klem(f * 5)), wikkel: klem((f - 0.2) / 0.8) }), beelden: 210 },
      { naam: 'Bocht erdoor', tekst: 'Steek een bocht door de bovenkant van de bundel. Daar hang je hem aan op.', recht: true, vorm: (f) => opschiet({ hals: 1, wikkel: 1, bocht: Math.max(0.001, f) }), hand: ['hand'], beelden: 90 },
    ],
  },
  'kikker-beleggen': {
    label: 'Kikker beleggen', eind: ['eind'], voor: 45, kikker: true, kader: [0, -0.5, 30, 22], strak: [0, -0.5, 28, 21],
    begin: 'Je kijkt van boven op de kikker. De lijn zit linksonder vast aan de boot. Jij houdt het andere eind vast en houdt het steeds strak.',
    stappen: [
      { naam: 'Rond de voet', tekst: 'Leid de lijn één keer helemaal rond de voet, onder de twee hoorns door. Trek hem meteen strak.', houd: 'midden', recht: true, vorm: (f) => kikker(meng(kikkerBij(1), kikkerBij(13), f)), hand: ['hand'], beelden: 110 },
      { naam: 'Acht', tekst: 'Ga schuin over de kikker, onder de ene hoorn door, schuin terug en onder de andere hoorn door. Trek elke slag meteen strak.', houd: 'midden', recht: true, vorm: (f) => kikker(meng(kikkerBij(13), kikkerBij(31), f)), hand: ['hand'], beelden: 150 },
      { naam: 'Lusje', tekst: 'Ga nog een keer schuin over. Maak dan een lusje, met het eind onder.', houd: 'midden', recht: true, vorm: (f) => { const k = klem((f - 0.35) / 0.65); const v = kikker(meng(kikkerBij(31), kikkerBij(33), glad(klem(f / 0.35))), glad(k)); return k ? rondAf(v, 6 * tussenin(k, 0.2, 0.6)) : v; }, hand: ['hand'], beelden: 90 },
      { naam: 'Halve steek', tekst: 'Schuif het lusje over de hoorn en trek het strak: een halve steek.', houd: 'midden', vorm: (f) => zelfdePlek(kikker(kikkerBij(33), 1, f), KIKKER_HAND), hand: ['hand'], beelden: 70 },
    ],
  },
  werplijnknoop: {
    label: 'Werplijnknoop leggen', eind: ['eind'], voor: 190, kader: [0, 0.5, 30, 17], strak: [0, 0.5, 28, 15.9],
    begin: 'Je maakt hem aan het eind van de werplijn.',
    stappen: [
      { naam: 'Bocht', tekst: 'Leg een lange bocht en kom met het eind terug.', ...stukje(WERPLIJN, 3, WL_OOG), beelden: 60 },
      { naam: 'Wikkel', tekst: 'Wikkel het eind om allebei de delen van de bocht, naar de punt toe. Leg de slagen strak naast elkaar.', ...stukje(WERPLIJN, WL_OOG, WL_OOG + 2 + 8 * WL_SLAG), beelden: 170 },
      { naam: 'Door het oog', tekst: 'Steek het eind door het oog dat overblijft.', ...stukje(WERPLIJN, WL_OOG + 2 + 8 * WL_SLAG, WERPLIJN.length - 1), beelden: 45 },
      { naam: 'Trek aan', tekst: 'Trek de slagen strak en trek aan het lange stuk. Het oog loopt dicht om het eind.', houd: 'tip', vorm: (f) => ({ p: werplijn(f), anker: WERPLIJN.length - 1 }), beelden: 50 },
    ],
  },
  apenvuist: {
    label: 'Apenvuist maken', eind: ['eind'], voor: 340, kader: [0, 0, 20, 16], strak: [0, 0, 15, 12],
    begin: 'Laat genoeg touw over aan het eind: je maakt negen slagen.',
    stappen: [
      { naam: 'Drie slagen', tekst: 'Wikkel het touw drie keer om je vingers en haal je vingers eruit.', houd: 'tip', recht: true, vorm: (f) => vuist(meng(VUIST.start, VUIST.een, f), 5.4, 3.2), beelden: 100 },
      { naam: 'Drie dwars', tekst: 'Wikkel het dan drie keer dwars om die slagen heen.', houd: 'tip', recht: true, vorm: (f) => vuist(meng(VUIST.een, VUIST.twee, f), 5.4, 3.2), beelden: 110 },
      { naam: 'Drie erdoor', tekst: 'Wikkel het nog drie keer: door de eerste slagen en om de tweede heen.', houd: 'tip', recht: true, vorm: (f) => vuist(meng(VUIST.twee, 1, f), 5.4, 3.2), beelden: 110 },
      { naam: 'Trek aan', tekst: 'Trek slag voor slag alles strak, tot je een bal hebt.', houd: 'tip', vorm: (f) => vuist(1, meng(5.4, 3.15, f), meng(3.2, 2.08, f)), beelden: 110 },
    ],
  },
  zitsteek: {
    label: 'Zitsteek leggen', voor: 130, na: 130, kader: [0, 0, 48, 24], strak: [0, 0, 44, 22],
    begin: 'Leg twee lussen naast elkaar, midden in het touw. De rechterlus ligt half over de linkerlus.',
    stappen: [
      { naam: 'Door elkaar', tekst: 'Haal de rechterkant van de linkerlus naar voren door de rechterlus. Haal de linkerkant van de rechterlus naar achteren door de linkerlus.', recht: true, vorm: (f) => rondAf(zit({ door: glad(f) }), 5), hand: ['een', 'twee'], beelden: 90 },
      { naam: 'Lusje links', tekst: 'Zijn de lussen groot genoeg? Maak dan links een lusje in het touw en schuif dat over de linkerlus: een halve steek.', recht: true, vorm: (f) => rondAf(zit({ door: 1, links: { maak: glad(klem(f * 2)), schuif: glad(klem(f * 2 - 1)) } }), 5 + 4 * tussenin(klem(f * 2), 0.2, 0.6)), hand: ['links'], beelden: 90 },
      { naam: 'Lusje rechts', tekst: 'Doe rechts hetzelfde.', recht: true, vorm: (f) => rondAf(zit({ door: 1, links: { maak: 1, schuif: 1 }, rechts: { maak: glad(klem(f * 2)), schuif: glad(klem(f * 2 - 1)) } }), 5 + 4 * tussenin(klem(f * 2), 0.2, 0.6)), hand: ['rechts'], beelden: 90 },
      { naam: 'Schuif', tekst: 'Schuif de halve steken tegen de knoop in het midden aan.', vorm: (f) => rondAf(zit({ door: 1, links: { maak: 1, schuif: 1 }, rechts: { maak: 1, schuif: 1 }, vast: f }), 5 - 3 * f), beelden: 60 },
      { naam: 'Trek aan', tekst: 'Trek aan de lussen en aan de twee einden, tot alles strak zit. Nu liggen de lussen vast.', trek: { rek: 0.08, pen: [[-14, 0, 1.2], [14, 0, 1.2]], knijp: [4, 8, 3] }, beelden: 60 },
    ],
  },
  gareelsteek: {
    label: 'Gareelsteek leggen', voor: 95, na: 95, kader: [0, -0.5, 26, 26], strak: [1, 0, 25, 25],
    begin: 'Leg een lus midden in het touw.',
    stappen: [
      { naam: 'Erachter', tekst: 'Leg het deel dat verder loopt achter de lus langs, midden door de lus.', recht: true, vorm: (f) => gareel(f, 0), beelden: 55 },
      { naam: 'Eronder en over', tekst: 'Pak de linkerkant van de lus. Haal hem onder het middelste touw door en over de rechterkant heen.', recht: true, vorm: (f) => gareel(1, f), hand: ['anker'], beelden: 80 },
      { naam: 'Trek aan', tekst: 'Houd de nieuwe lus vast en trek aan de twee einden.', trek: { pen: [[8, 1.8, 1.2]], rek: 0.08 }, beelden: 75 },
    ],
  },
  scheerlijnknoop: {
    label: 'Scheerlijnknoop leggen', staand: true, eind: ['eind'], voor: 110, paal: { y: -HX, z: 0, r: 0.67, top: 5 }, kader: [1, -1, 36, 22], strak: [1, 0, 34, 18],
    begin: 'De lijn komt van de tent, rechts. Links staat de haring.',
    stappen: [
      { naam: 'Om de haring', tekst: 'Sla de lijn om de haring en kom terug.', ...stukje(SCHEER, 1.5, 12.5), beelden: 60 },
      { naam: 'Twee slagen', tekst: 'Leg twee slagen om de lijn, naar de haring toe. Dat is binnen de lus.', ...stukje(SCHEER, 12.5, 35), beelden: 90 },
      { naam: 'Er\u00adbuiten', tekst: 'Ga over die twee slagen heen en leg nog één slag buiten de lus. Steek het eind onder zichzelf door.', ...stukje(SCHEER, 35, SCHEER.length - 1), beelden: 75 },
      { naam: 'Trek aan', tekst: 'Trek eerst de slagen van de knoop goed aan.', trek: { rek: 0.03 }, beelden: 50 },
      { naam: 'Span', tekst: 'Schuif nu de knoop naar de tent toe. Zo komt de lijn strak te staan.', trek: { eind: [0, -7, 0], sleep: 24, geef: 2, rek: 0.03 }, beelden: 60 },
    ].map(rechtop),
  },
  vrachtrijdersteek: {
    label: 'Vrachtrijdersteek leggen', eind: ['eind'], voor: 45, na: 1, paal: { y: VPAAL, z: 0, r: 0.78 }, kader: [2, 0, 32, 33], strak: [0.5, 0, 32, 33],
    begin: 'Er zit al een vaste lus in het touw: een vlinderknoop. Die verschuift niet meer.',
    stappen: [
      { naam: 'Om het punt', tekst: 'Haal het eind om het vaste punt.', ...spanlijnStap(1.05, 5), beelden: 50 },
      { naam: 'Door de lus', tekst: 'Ga terug omhoog en steek het eind van achter door de lus.', ...spanlijnStap(5, 10), beelden: 50 },
      { naam: 'Omlaag', tekst: 'Trek het eind omlaag. De lus werkt nu als een katrol.', ...spanlijnStap(10, 13), beelden: 35 },
      { naam: 'Span', tekst: 'Trek het touw strak: elk stuk komt recht te staan. Zet het daarna vast met twee halve steken.', vorm: (f) => rondAf(vrachtMet(1, SLAP * (1 - f), f), 10 * tussenin(f, 0.2, 0.7), [4, 2 + PADEN.vlinderVast.length]), beelden: 60 },
    ],
  },
  rondtorn: {
    label: 'Rondtorn met twee halve steken', eind: ['eind'], voor: 130, paal: { y: 6, z: 0, r: MW }, kader: [0.5, -1, 22, 21], strak: [0.5, -0.5, 20, 19.1],
    begin: 'Je slaat het touw eerst om de paal en zet het dan vast aan zijn eigen staande part.',
    stappen: [
      { naam: 'Rond\u00adtorn', tekst: 'Sla het touw twee keer helemaal om de paal. Dat is de rondtorn.', ...stukje(RT, 2, 18), beelden: 80 },
      { naam: 'Eerste steek', tekst: 'Leg het eind om het staande part heen en steek het onder zichzelf door: een halve steek.', ...stukje(RT, 18, 32), beelden: 60 },
      { naam: 'Tweede steek', tekst: 'Leg er nog een halve steek onder, dezelfde kant op.', ...stukje(RT, 32, RT.length - 1), beelden: 60 },
      { naam: 'Trek aan', tekst: 'Trek de halve steken aan en schuif ze tot tegen de paal. De rondtorn houdt de kracht.', trek: { eind: [0, 5.4, 0], sleep: 27, rek: 0.05 }, beelden: 60 },
    ],
  },
  timmersteek: {
    label: 'Timmersteek leggen om een balk', eind: ['eind'], voor: 90, paal: { y: -1.2, z: 0, r: 2.9 }, kader: [1, 0, 24, 19], strak: [1, 0, 22, 17.4],
    begin: 'Je draait het eind om het touw zelf. Een echte knoop leg je niet.',
    stappen: [
      { naam: 'Om de balk', tekst: 'Sla het touw achter de balk langs en haal het eind van voren weer omhoog.', ...stukje(TM, 1.5, 12.5), beelden: 50 },
      { naam: 'Om het touw', tekst: 'Ga met het eind om het staande part heen.', ...stukje(TM, 12.5, 21.5), beelden: 50 },
      { naam: 'Draaien', tekst: 'Draai het eind minstens drie keer om zijn eigen part, niet om het staande part.', ...stukje(TM, 21.5, TM.length - 1), beelden: 90 },
      { naam: 'Trek aan', tekst: 'Trek aan het staande part. De draaien klemmen tegen het hout.', trek: { rek: 0.03 }, beelden: 45 },
    ],
  },
  'dubbele-achtknoop': {
    label: 'Dubbele achtknoop op de bocht', voor: 105, na: 105, kader: [0, 0, 32, 17], strak: [1, 0, 29, 15.4],
    begin: 'Neem het touw dubbel. De bocht wordt straks de lus.',
    stappen: [
      { naam: 'Lus', tekst: 'Maak met het dubbele touw een lus over het staande part.', ...bochtStap(DA, 52, DA.bij(9)), beelden: 60 },
      { naam: 'Achter\u00adlangs', tekst: 'Sla de bocht achter het staande part langs.', ...bochtStap(DA, DA.bij(9), DA.bij(14)), beelden: 35 },
      { naam: 'Door de lus', tekst: 'Steek de bocht van voren door de lus.', ...bochtStap(DA, DA.bij(14), DA.lengte, 1), beelden: 45 },
      { naam: 'Trek aan', tekst: 'Leg de strengen netjes naast elkaar en trek aan.', trek: { pen: [[12.6, 0, 0.9]], rek: 0.02 }, beelden: 45 },
    ],
  },
  'dubbele-achtknoop-terug': {
    label: 'Dubbele achtknoop, teruggestoken', eind: ['eind'], voor: 190, ring: DRING, palen: [{ p: [24.4, 0, 0], v: [0, 1, 0], r: 1.7 }], kader: [5, 0, 41, 21.8], strak: [6, 0, 37, 19.7],
    begin: 'Zo maak je een touw vast aan een ring of een paal. Houd een lang eind over.',
    stappen: [
      { naam: 'Losse acht', tekst: 'Leg een losse achtknoop in het touw.', ...terugStap(50, DA.lengte), beelden: 80 },
      { naam: 'Door de ring', tekst: 'Steek het eind door de ring en kom weer terug.', ...terugStap(DA.lengte, DA.lengte + 13), beelden: 35 },
      { naam: 'Terug', tekst: 'Volg de acht precies terug, steeds vlak naast het eerste touw.', ...terugStap(DA.lengte + 13, EIND), beelden: 110 },
      { naam: 'Trek aan', tekst: 'Leg de strengen netjes naast elkaar en trek aan.', trek: { rek: 0.02 }, beelden: 45 },
    ],
  },
  'dubbele-paalsteek': {
    label: 'Dubbele paalsteek leggen', voor: 140, na: 140, kader: [0.5, -2.5, 32, 30], strak: [0.5, -1.5, 26, 25],
    begin: 'Neem het touw dubbel. Je legt de knoop met de bocht.',
    stappen: [
      { naam: 'Lusje', tekst: 'Leg met het dubbele touw een lusje, met het deel van de bocht bovenop.', ...overStap(DP, 56, DP.bij(19), 2.6), beelden: 70 },
      { naam: 'Erdoor', tekst: 'Laat een grote lus hangen en steek de bocht van onder door het lusje.', ...bochtStap(DP, DP.bij(19), DPV), beelden: 75 },
      { naam: 'Erover\u00adheen', tekst: 'Trek de bocht wijd open. Haal hem naar je toe omlaag, onder de twee grote lussen door, en achter alles weer omhoog.', recht: true, vorm: (f) => rondAf(over(f), 6 * tussenin(f, 0.2, 0.95)), hand: ['anker'], beelden: 130 },
      { naam: 'Trek aan', tekst: 'De bocht ligt nu om de twee staande parten. Trek aan.', trek: { pen: [[1, -8, 2.2]], rek: 0.03 }, beelden: 50 },
    ],
  },
  prusikknoop: {
    label: 'Prusikknoop leggen om een dik touw', staand: true, eind: ['dicht'], paal: { y: 0, z: 0, r: PR, touw: 'b' }, kader: [-1.5, 0, 24, 16], strak: [2, 0, 20, 13.3],
    begin: 'Je gebruikt een prusiklus: een rondgeknoopt stuk dun touw. Leg de lus om het dikke touw.',
    stappen: [
      { naam: 'Eén keer', tekst: 'Haal het ene eind van de lus om het dikke touw heen en door de lus zelf.', recht: true, vorm: (f) => prusik(meng(0.05, 1, f)), hand: ['anker'], beelden: 60 },
      { naam: 'Twee keer', tekst: 'Doe dat nog een keer. De nieuwe winding komt binnen de vorige te liggen.', recht: true, vorm: (f) => prusik(meng(1, 2, f)), hand: ['anker'], beelden: 60 },
      { naam: 'Drie keer', tekst: 'En nog een keer. De twee benen komen in het midden uit.', recht: true, vorm: (f) => prusik(meng(2, 3, f), meng(1.6, 7, klem(f * 4 - 3))), hand: ['anker'], beelden: 70 },
      { naam: 'Trek aan', tekst: 'Leg de windingen netjes naast elkaar en trek aan de twee benen.', vorm: prusikVast, beelden: 50 },
    ],
  },
  trompetsteek: {
    label: 'Trompetsteek leggen', kader: [0, 0, 38, 21], strak: [0, 0, 32, 17.7],
    begin: 'Je hebt geen eind nodig: je maakt deze steek midden in het touw. Pak het touw op twee plekken vast.',
    stappen: [
      { naam: 'Drie parten', tekst: 'Leg het touw in een S: drie parten naast elkaar.', vorm: (f) => rondAf({ p: ess(PI * f), anker: 8, links: 4, rechts: 12 }, 8 * sin(PI * f)), hand: ['links', 'rechts'], beelden: 60 },
      { naam: 'Lusje', tekst: 'Maak in het staande part een lusje, vlak naast de bocht. Draai het goed door.', vorm: (f) => trompet(opbouw(f), {}), hand: [6], beelden: 45 },
      { naam: 'Over de bocht', tekst: 'Schuif het lusje over de bocht: de ene kant ervoor, de andere erachter. Zo haakt het touw achter zichzelf.', vorm: (f) => trompet({ ...AF, over: f }, {}), hand: [6], beelden: 45 },
      { naam: 'Andere kant', tekst: 'Doe aan de andere kant hetzelfde: een lusje maken en over de bocht schuiven.', vorm: (f) => (f < 0.5 ? trompet(AF, opbouw(f * 2)) : trompet(AF, { ...AF, over: f * 2 - 1 })), hand: [-7], beelden: 80 },
      { naam: 'Trek aan', tekst: 'Trek aan beide einden en houd er spanning op.', vorm: (f) => trompet({ ...AF, k: f }, { ...AF, k: f }), beelden: 40 },
    ],
  },
  vlinderknoop: {
    label: 'Vlinderknoop leggen om je hand', voor: 120, na: 150, kader: [0, 2, 30, 27], strak: [0, 4, 24, 21.6], greep: true,
    begin: 'Leg het touw over je hand. Je vingertoppen wijzen omhoog.',
    stappen: [
      { naam: 'Wikkelen', tekst: 'Wikkel het touw twee keer om je hand. De middelste slag ligt aan de kant van je vingertoppen.', vorm: (f) => gewikkeld(meng(0.2, 1, f)), recht: true, beelden: 90 },
      { naam: 'Erover', tekst: 'Pak die middelste slag en leg hem over de andere twee heen naar je pols.', vorm: (f) => vlinder(f, 0), hand: ['anker'], beelden: 45 },
      { naam: 'Onder\u00addoor', tekst: 'Steek hem onder de twee slagen door, terug naar je vingertoppen.', vorm: (f) => rondAf(vlinder(1, f), 5 * tussenin(f, 0.1, 0.7)), hand: ['anker'], beelden: 60 },
      { naam: 'Trek aan', tekst: 'Schuif alles van je hand. Trek aan de lus en aan de twee einden.', trek: { pen: [[0, 10.5, 1.2]] }, beelden: 50 },
    ],
  },
};
