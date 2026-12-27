// What the hands do to lay each knot, step by step. A step is `vorm(f)`: the shape of the rope at point f (0..1) of
// it, as control points [x, y, z] in rope diameters (y up, z towards you), and `anker`, the point the hands hold: the
// rope slides past everything else. `hand`: where to show a hand (points of the shape). The last step, `trek`, pulls
// the knot tight. What goes over what follows the drawings in ../../plaatjes/touw.js, where it has been checked.
import { PADEN } from '../../plaatjes/touw.js';
import { kromme } from './knoopsim.js';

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
  for (const [naam, plek] of Object.entries(vorm)) if (naam !== 'p') uit[naam] = Math.min(uit.p.length - 1, Math.max(0, voor.length + Math.round(((s[Math.min(s.length - 1, plek * 24)] - s[a]) / (s[b] - s[a])) * n)));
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
const TERUG = spoor(bocht(DA, DA.lengte, 1).p.slice(0, -1));       // the same, laid with the end
const EIND = (() => { let l = TERUG.lengte; while (TERUG.op(l)[0] < -12) l -= 0.25; return l; })();
const terugStap = (van, naar) => ({ houd: 'tip', recht: true, vorm: (f) => { const l = meng(van, naar, f); const p = [TERUG.op(0)]; const n = Math.max(2, Math.round((l - 40) / 1.1)); for (let i = 0; i <= n; i++) p.push(TERUG.op(40 + ((l - 40) * i) / n)); return { p, anker: p.length - 1 }; } });

// ---- dubbele paalsteek: the paalsteek with the rope double; the bight goes round everything instead of round the standing part ----
const DP = spoor([[-0.5, 60, 0], ...PAAL.slice(0, 33).map(([x, y, z], i) => [1.2 * x, y > -3 ? 1.2 * y : y - 0.6, (i < 24 || i > 30 ? 1.7 : 1) * z]), [-3, 6, 1.7], [-3, 9, 1.4]]);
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

// ---- galeisteek: a loop laid over the rope to the load; `k` how far the parts lie apart in height, for the stick ----
const galei = (u, k) => tot(los(PADEN.galei, 150, 116, (z, y) => { const bij = Math.abs(y - 116) < 45; return z * meng(0.7, bij ? 1.75 : 0.9, k); }, 9), u);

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

// ---- vriendschapsknoop: the two ends hang down from the neck, so here they are two ropes ----
const VRIEND = (() => { const p = los(PADEN.vriend, 112, 214, undefined, 11); return [[[2.7, 60, 0], ...p.slice(0, 27).reverse()], [[-7, 60, 0], ...p.slice(32)]]; })();

// ---- Turkse knoop: three times round, over and under in turn as in a plait ----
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

export const KNOPEN = {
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
      { naam: 'Lus', tekst: 'Leg een lus in het touw, alsof je een enkele knoop gaat leggen.', recht: true, houd: 'tip', vorm: (f) => galei(meng(0.05, 21.5 / 29, f), 0), beelden: 70 },
      { naam: 'Over het touw', tekst: 'Leg de lus over het touw dat naar de last gaat. Het eind steek je er niet door.', recht: true, houd: 'tip', vorm: (f) => galei(meng(21.5 / 29, 1, f), 0), beelden: 40 },
      { naam: 'Stok erdoor', tekst: 'Steek de stok over de zijkanten van de lus en onder het touw naar de last door.', recht: true, houd: 'tip', vorm: (f) => galei(1, glad(klem(f * 3))), stok: [-24, 24], beelden: 80 },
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
    label: 'Dubbele achtknoop, teruggestoken', eind: ['eind'], voor: 190, kader: [0, 0, 32, 17], strak: [1, 0, 29, 15.4],
    begin: 'Zo leg je hem om een paal of door een oog. Houd een lang eind over.',
    stappen: [
      { naam: 'Losse acht', tekst: 'Leg een losse achtknoop in het touw.', ...terugStap(50, DA.lengte), beelden: 80 },
      { naam: 'Om de paal', tekst: 'Steek het eind om de paal of door het oog en kom weer terug.', ...terugStap(DA.lengte, DA.lengte + 13), beelden: 35 },
      { naam: 'Terug', tekst: 'Volg de acht precies terug, steeds vlak naast het eerste touw.', ...terugStap(DA.lengte + 13, EIND), beelden: 110 },
      { naam: 'Trek aan', tekst: 'Leg de strengen netjes naast elkaar en trek aan.', trek: { pen: [[12.6, 0, 0.9]], rek: 0.02 }, beelden: 45 },
    ],
  },
  'dubbele-paalsteek': {
    label: 'Dubbele paalsteek leggen', voor: 140, na: 140, kader: [0.5, -2.5, 32, 30], strak: [0.5, -1.5, 26, 25],
    begin: 'Neem het touw dubbel. Je legt de knoop met de bocht.',
    stappen: [
      { naam: 'Lusje', tekst: 'Leg met het dubbele touw een lusje, met het deel van de bocht bovenop.', ...bochtStap(DP, 56, DP.bij(19)), beelden: 70 },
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
