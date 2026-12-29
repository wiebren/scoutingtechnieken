// Rope on the hook of a block: the haaksteek (two ways), the katteklauw and the strop. Steps as in ./knoopvormen.js,
// where these are merged in. Lengths in rope diameters, x right, y up, z towards you.
import { kromme, maakSim } from './knoopsim.js';
import { cos, glad, hypot, klem, knip, legDirect, lengte, meng, mengP, PI, ronder, sin, verdeel, vloei } from './splitsbasis.js';

/** The hook: its middle line from the block down, round the bend and up to the point, and how thick it is. */
export const HAAK = { r: 1, p: kromme([[0, 13, 0], [0, 10, 0], [0, 7.4, 0], [-0.7, 5.2, 0], [-2.5, 3, 0], [-3.4, 0.5, 0], [-2.6, -2.1, 0], [0, -3.4, 0], [2.6, -2.4, 0], [3.7, 0, 0], [4.1, 2.2, 0]]).filter((_, i) => i % 6 === 0) };

/** The way of the rope up to control point `u`. */
const tot = (p, u) => { const i = Math.min(p.length - 2, Math.floor(u)); const f = Math.max(0.05, u - i); const uit = [...p.slice(0, i + 1), p[i].map((v, k) => v + f * (p[i + 1][k] - v))]; return { p: uit, anker: uit.length - 1 }; };
const deel = (f, a, b) => klem((f - a) / (b - a));

// ---- haaksteek: over the bend, round the back, and the end in the bend under the standing part ----
const HS = [[1.1, -40, 1.7], [1.1, -12, 1.7], [1.1, -5, 1.8], [0.9, -2.6, 1.7], [0.4, -0.3, 0.4], [-0.6, 0.5, -1.2], [-2, 1.3, -2.1], [-4, 1.9, -1.8], [-5.4, 2, 0], [-4.6, 1.3, 1.8], [-2.8, 0.2, 2.3], [-1.4, -0.9, 1.6], [-0.2, -1.8, 0.2], [0.9, -1.9, -1.2], [2.2, -2.2, -2.6], [3.6, -3, -3.6], [5, -4.2, -4]];
// ---- with a turn round the kraag: over the bend, round the kraag, over the bend again and down beside the standing part ----
const HK = [[1.3, -40, 1.7], [1.3, -12, 1.7], [1.3, -5, 1.8], [1.1, -2.7, 1.7], [0.9, -1, 0.9], [0.9, 2, 1.1], [0.4, 5, 1.9], [-1.1, 6.6, 1.6], [-1.9, 7.4, 0], [-1, 7.9, -1.6], [0.7, 8.3, -1.6], [1.8, 8.8, 0], [0.8, 9.3, 1.7], [-1.2, 8.9, 2], [-3.4, 6.6, 1.7], [-5, 3.8, 0.8], [-5.2, 1.6, -0.6], [-4.2, 0.2, -1.9], [-2.4, -0.7, -2.1], [-0.9, -1.1, -1.2], [-0.2, -1.7, 0.4], [0, -3.1, 1.8], [0, -5, 1.8], [0, -9, 1.7], [0, -13, 1.7]];
const stap = (p, a, b) => (f) => tot(p, meng(a, b, f));


// ---- katteklauw: worked out directly. The two loops are each other's mirror image: one side is a cord of two strands that turn
// round its middle line, with an eye at the end; the bar of the bight joins them in front of the two parts ----
const LANGS = (() => { const l = [0]; for (let i = 1; i < HAAK.p.length; i++) l.push(l[i - 1] + hypot(HAAK.p[i][0] - HAAK.p[i - 1][0], HAAK.p[i][1] - HAAK.p[i - 1][1])); return l; })();
/** A place on the hook, `s` from its lowest point towards the tip (past the tip: straight on): the point, the way back to the shank, and the inside. */
const ONDER = LANGS[HAAK.p.reduce((b, q, i) => (q[1] < HAAK.p[b][1] ? i : b), 0)]; export const PUNT = LANGS.at(-1) - ONDER;
export function opHaak(s) {
  const l = ONDER + s; const n = LANGS.length; let i = 1; while (i < n - 1 && LANGS[i] < l) i++; const d = LANGS[i] - LANGS[i - 1]; const f = (l - LANGS[i - 1]) / d;
  const [a, b] = [HAAK.p[Math.max(0, i - 2)], HAAK.p[Math.min(n - 1, i + 1)]]; const m = hypot(b[0] - a[0], b[1] - a[1]); const t = [(a[0] - b[0]) / m, (a[1] - b[1]) / m];
  const q = mengP(HAAK.p[i - 1], HAAK.p[i], f); return { p: [q[0], q[1], 0], t, n: [t[1], -t[0]] };
}
const HALF = 46;                                 // from the middle of the bight to where a part goes out of view
/**
 * One side, from the middle of the bar to the end of the part. `B`: the bottom of the cord, `E`: the top of the eye and `d` which way it
 * points; `draai`: how far it is turned (degrees), over the first `tc` of its length; `b`: half the width of the cord, `oog`: of the eye;
 * `tm`: where the eye is widest; `been`: how far the part hangs from the middle, `balk`: the bar in front of the parts
 */
function zijde({ B, E, d, k = 4, draai, tc, tm, b, b0 = b, oog, been, balk, y0 = -1.2 }) {
  const [P0, P1, P2, P3] = [B, [B[0], B[1] + k, B[2]], [E[0] - d[0] * k, E[1] - d[1] * k, E[2]], E]; const n = 90; const buiten = []; const binnen = [];
  const as = (t) => [0, 1, 2].map((c) => (1 - t) ** 3 * P0[c] + 3 * t * (1 - t) ** 2 * P1[c] + 3 * t * t * (1 - t) * P2[c] + t ** 3 * P3[c]);
  for (let i = 0; i <= n; i++) {
    const t = 1 - (1 - i / n) ** 1.6; const q = as(t); const [u, v] = [as(Math.max(0, t - 0.01)), as(Math.min(1, t + 0.01))]; const l = hypot(v[0] - u[0], v[1] - u[1]) || 1; const e = [(v[1] - u[1]) / l, -(v[0] - u[0]) / l, 0];
    const w = t < tc ? meng(b0, b, glad(t / Math.max(0.02, tc * 0.25))) : t < tm ? meng(b, oog, glad((t - tc) / (tm - tc))) : oog * Math.sqrt(Math.max(0, 1 - ((t - tm) / (1 - tm)) ** 2));
    const g = -(draai * klem(t / tc) * PI) / 180; const [c, z] = [cos(g), sin(g)];
    buiten.push([q[0] + w * c * e[0], q[1] + w * c * e[1], q[2] + w * z]); if (i < n) binnen.push([q[0] - w * c * e[0], q[1] - w * c * e[1], q[2] - w * z]);
  }
  const [bx, by] = [B[0], B[1]]; const [u0, i0] = [buiten[0], binnen[0]];
  const begin = vloei([[0, by + balk[1], balk[2]], [bx * 0.55, by + balk[1], balk[2]], [meng(bx, u0[0], 0.6), by + balk[1] * 0.75, balk[2] * 0.8], buiten[3]], 8);
  const eind = vloei([binnen[3], [meng(i0[0], been, 0.5), by + y0 * 0.5, -0.35], [been, by + y0 * 1.6, -0.45], [been, by - 5, 0], [been, by - 20, 0], [been, by - 60, 0]], 8);
  return knip([...begin.slice(0, -1), ...buiten.slice(3), ...binnen.toReversed().slice(0, -3), ...eind.slice(1)], HALF)[0];
}
/** Both sides, the left one the mirror image: turned the other way. `ander`: what is different on the left, before it is mirrored. */
const spiegel = (p) => p.map(([x, y, z]) => [-x, y, z]);
const samen = (r, l = r) => [...spiegel(verdeel(l, 160)).toReversed(), ...verdeel(r, 160).slice(1)];
const LEG = -18.5;                                // it is laid below the hook
const OPEN = { B: [3.2, LEG, 0], E: [3.9, LEG + 9.5, 0], d: [0.15, 0.99], draai: 0.01, tc: 0.12, tm: 0.55, b: 1.75, oog: 2.1, been: 1.2, balk: [0, -0.3, 1.1] };
const DICHT = { ...OPEN, B: [1.5, LEG, 0], E: [4.2, LEG + 10, 0], d: [0.45, 0.89], draai: 720, tc: 0.62, tm: 0.82, b: 0.52, oog: 1.7, been: 0.9 };
const mengZ = (a, b, f) => Object.fromEntries(Object.keys(a).map((k) => [k, Array.isArray(a[k]) ? mengP(a[k], b[k], f) : meng(a[k], b[k] ?? a[k], f)]));
/** The eye at `s` on the hook, `kant` 1 the right side of the knot; `strak` 0..1. The left side is given mirrored. */
const aanHaak = (s, kant, strak) => {
  const { p, n, t } = opHaak(s); const op = klem(s / PUNT); const lang = meng(9.9, 9, strak); const E = [p[0] + n[0] * 1.5, p[1] + n[1] * 1.5, 0]; const x = kant * meng(1.35, 1.06, strak);
  const B = [x + 8 * glad(op), meng(p[1] + 1.5 - lang, p[1] - 6.5, glad(op)), 0]; const m = (v) => [kant * v[0], ...v.slice(1)];
  return { B: m(B), E: m(E), d: m([n[0] + kant * 0.14 * t[0], n[1] + kant * 0.14 * t[1], 0]), k: meng(4, 5, glad(op)), draai: 720 + 90, tc: meng(0.56, 0.58, strak), tm: 0.86, b: 0.52, oog: 1.62, been: kant * (B[0]) - meng(0.5, 0.52, strak), balk: [0, -0.4, meng(1.1, 0.95, strak)] };
};
/** A side whose middle lies at x = `m` (mirrored for the left one): the bar and the parts go along with it. */
const klauwOpHaak = (s, strak) => {
  // the right eye lies nearest to the point of the hook
  const [r, l] = [aanHaak(s + 0.56, 1, strak), aanHaak(s - 0.56, -1, strak)]; const m = (r.B[0] - l.B[0]) / 2; const hoog = Math.min(r.B[1], l.B[1]);
  const zij = (z, mm) => zijde({ ...z, B: [z.B[0] - mm, hoog, 0], E: [z.E[0] - mm, z.E[1], 0], been: 0.62 }).map(([x, y, q]) => [x + mm, y, q]);
  return samen(zij(r, m), zij(l, -m));
};
const U = (() => { const q = vloei([[0, LEG + 13, 0], [0.9, LEG + 12.7, 0], [1.5, LEG + 11.8, 0], [1.6, LEG + 10, 0], [1.4, LEG + 4, 0], [1.2, LEG - 4, 0], [1.2, LEG - 60, 0]], 10); return samen(knip(q, HALF)[0]); })();
const OPEN_P = samen(zijde(OPEN));

const vouw = (f) => { const n = U.length; const p = U.map((q, i) => { const m = Math.abs(i / (n - 1) - 0.5) * 2 * HALF; const w = Math.max(0, 1 - m / 14); const r = mengP(q, OPEN_P[i], f); r[2] += 3.6 * sin(PI * f) * w; r[0] += Math.sign(i - (n - 1) / 2) * 1.2 * sin(PI * f) * klem(m / 4) * klem((20 - m) / 8); return r; }); return ronder(p, 24 * klem(f * 5)); };
const VERWEG = PUNT + 3.2; const WEG_UIT = klauwOpHaak(VERWEG, 0); const GEDRAAID = samen(zijde(DICHT));
const naarHaak = (f) => {
  const g = glad(deel(f, 0, 0.42)); const s = meng(VERWEG, 0, glad(deel(f, 0.4, 1)));
  // first aside and towards you, round the point of the hook
  return g < 1 ? mengP2(GEDRAAID, WEG_UIT, g).map(([x, y, z]) => [x + 6.5 * sin(PI * g), y, z + 2.5 * sin(PI * g)]) : klauwOpHaak(s, 0);
};
const mengP2 = (a, b, f) => a.map((q, i) => mengP(q, b[i], f));

// ---- strop: a ring of rope over a pole that lies towards you; its two sides are each other's mirror image in z ----
const LAAG = (p) => p.reduce((a, q) => (q[1] < a[1] ? q : a));
const RING = 32; const A = 3.1;               // half the ring; the rope from the middle of the pole
const boog = (a, b, z, z2 = z, r = A) => Array.from({ length: 9 }, (_, i) => { const g = ((a + ((b - a) * i) / 8) * PI) / 180; return [r * cos(g), r * sin(g), meng(z, z2, i / 8)]; });
/** `maak(h)`: the points of one side with something as long as h; found so that the side is exactly as long as it should be. */
const pas = (maak, l = RING) => { let [a, b] = [0, 24]; for (let i = 0; i < 26; i++) { const h = (a + b) / 2; if (lengte(vloei(maak(h), 6)) < l) a = h; else b = h; } return vloei(maak(a), 6); };
const ring = (half) => { const p = verdeel(half, 110).map(([x, y, z]) => { const l = hypot(x, y); return l < A && l > 0.1 ? [(x * A) / l, (y * A) / l, z] : [x, y, z]; }); return [...p, ...p.slice(1, -1).toReversed().map(([x, y, z]) => [x, y, -z]), p[0]]; };
/** The bights hanging down at both sides (`x` 1) or together under the pole (0). */
const hangt = (x, w = 1.1) => pas((h) => { const k = (s) => [[s * meng(0.56, 3.3, x), -h - 1.2, 0], [s * meng(0.56, 3.3, x), -h - 0.8, w * meng(1.2, 0.75, x)], [s * meng(0.62, 3.3, x), -h + 0.8, 1.68], [s * meng(1, 3.3, x), -h * 0.72, 1.4]]; return [...k(-1), ...boog(180 + 14 * (1 - x), -14 * (1 - x), 1.1), ...k(1).toReversed()]; });
/** Being laid over the pole: the ring, held flat, is drawn over it, one bight in front. */
const over = (f) => {
  const l = meng(7.2, 0, f); const weg = [[-3.3, -40, 0], [-3.3, -20, 0], [-3.3, -6, 0], [-3.2, -2, 0], ...boog(180, 0, 0), [3.2, -2, 0], [3.3, -6, 0], [3.3, -20, 0], [3.3, -40, 0]]; const p = vloei(weg, 8);
  const m = lengte(p) / 2; const n = 110; const q = verdeel(knip(knip(p, m - RING / 2 - l)[1], RING)[0], n); return q.map(([x, y], i) => { const e = Math.min(i, n - 1 - i) * (RING / (n - 1)); return [x, y, e < 1.4 ? 1.4 * Math.sqrt(1 - (1 - e / 1.4) ** 2) : meng(1.4, 1.1, glad((e - 1.4) / 5))]; });
};
/** One bight (the right one) under the pole and through the other: its tip is `u` along the way; what is over hangs in a bag at the right. */
const DOOR = [[0.6, -4.3, 0], [-1, -4.2, 0], [-2.8, -4.1, 0], [-4.6, -4.4, 0], [-5.7, -5.7, 0], [-6, -8, 0], [-6, -22, 0]];
const doorheen = (u, strak = 0) => {
  const lus = [[-3.7, -5.6, 0], [-3.8, -5.3, 1.1], [-3.7, -4.2, 1.75], [-3.4, -1.6, 1.6]]; const vast = [[-2.45, -4.1, 0], [-2.7, -3.95, 1.05], [-3.05, -2.9, 1.62], [-3.35, -1.2, 1.5]]; const L = lus.map((q, i) => mengP(q, vast[i], strak));
  const top = [...boog(178, 0, 1.45, 0.75)];
  if (strak >= 1) return pas((h) => [...L, ...top, ...boog(-12, -112, 0.75, 0.6), [-2.4, -3.05, 0.56], [-3.35, -3.6, 0.55], [-3.62, -4.8, 0.6], [-3.62, -4.8 - h * 0.8, 1.45], [-3.62, -5.2 - h, 1.68], [-3.62, -6.7 - h, 1.3], [-3.62, -7.2 - h, 0]]);
  const weg = knip(vloei(DOOR, 10), u)[0]; const w = verdeel(weg, 8); const t = w.at(-1); const tip = w.map(([x, y], i) => [x, y, i === 7 ? 0 : i === 6 ? 0.45 : 0.6]);
  return pas((h) => [...L, ...top, [3.2, -1.4, 0.8], [3.35, -2.4 - h * 0.6, 0.9], [2.9, -3.7 - h, 0.85], [2.1, -4 - h, 0.8], [1.35, -4.1 - h * 0.6, 0.7], ...tip.map((q) => (q === t ? t : q))]);
};
/** Pulled tight: first the bight that goes through comes up, then the one round it. */
const trekDoor = (f) => { const [a, b] = [verdeel(doorheen(DOOR_L), 110), verdeel(doorheen(0, 1), 110)]; return a.map((q, i) => mengP(q, b[i], glad(klem(f * 1.6 - 0.6 * (1 - glad(klem((i - 12) / 40))))))); };
const DOOR_L = (() => { let u = 2; while (u < 20 && lengte(doorheen(u)) < RING + 0.05 && LAAG(doorheen(u).filter((q) => q[0] > 1))[1] < -4.6) u += 0.1; return u; })();
/** The hook upside down under the bights, turned in: the place `s` along it lies in the bights, at (x, y). */
const haakIn = (s, [x, y], weg = 0) => { const { p, t } = opHaak(s); const hoek = Math.atan2(-t[1], -t[0]); const [c, z] = [cos(PI - hoek), sin(PI - hoek)]; return { x: x - (p[0] * c - p[1] * z) + weg, y: y - (p[0] * z + p[1] * c), draai: PI - hoek }; };
const ONDERIN = (half) => { const q = LAAG(half); return [q[0], q[1] + 1.5]; };
const metHaak = (half, s) => ({ p: [ring(half)], haak: haakIn(s, ONDERIN(half)) });
const BUITEN = PUNT + 9;
const STROP = { eind: ['dicht'], leg: legDirect, fijn: 0.3, haak: { ...HAAK, kraag: 5 }, palen: [{ p: [0, 0, 0], v: [0, 0, 1], r: 2.6, l: [-14, 6] }], kader: [0, -7.5, 38, 28.5], strak: [0, -7.5, 38, 28.5], wat: 'de strop' };
const samenUnder = (f) => { const [a, b] = [verdeel(hangt(1), 110), verdeel(hangt(0), 110)]; return mengP2(a, b, f); };

// ---- killicksteek: a timmersteek and a halve steek on a pole that hangs from the rope. The pole lies along x here and is turned upright ----
const KR = 2.1; const KA = KR + 0.5; const rond = (x, r, g) => [x, r * sin((g * PI) / 180), r * cos((g * PI) / 180)];      // g: 0 in front
const KTIM = -9; const KST = 7;
const KILLICK = (() => {
  // from out of view down to the halve steek: over the crossing, once round, over itself, under the turn and on along the pole
  const p = [[60, 0, KA], [KST + 9, 0, KA], [KST + 4, 0, KA], rond(KST + 1.7, KA + 0.1, 0), rond(KST + 0.4, KA + 0.3, 14), rond(KST, KA + 0.75, 45), rond(KST, KA + 0.35, 80)];
  for (let g = 110; g <= 320; g += 30) p.push(rond(KST + 0.2 + (0.7 * (g - 110)) / 210, KA, g));
  p.push(rond(KST + 1.25, KA + 0.5, 342), rond(KST + 1.35, KA + 1.05, 360), rond(KST + 1.1, KA + 0.7, 380), rond(KST + 0.3, KA, 402), rond(KST - 1.2, KA, 398), rond(KST - 3, KA, 386), rond(KST - 6, KA, 372), rond(KTIM + 4, KA, 364), rond(KTIM + 1.8, KA + 0.3, 362));
  // round the pole; the end goes round the standing part, and then three times round the turn itself
  const uit = 0.52; const n = 60; const paar = (i, kant) => { const f = i / n; const th = 2 * PI * 3 * f + PI / 2; return rond(KTIM + kant * uit * cos(th), KA + 0.5 + kant * uit * sin(th), 330 - 250 * f); };
  for (let g = 385; g <= 440; g += 18) p.push(rond(KTIM + 0.2, KA + 0.1, g));
  const heen = Array.from({ length: n + 1 }, (_, i) => paar(n - i, 1)); p.push(...heen.filter((_, i) => i % 3 === 0).map((q) => q));
  p.push(rond(KTIM + 0.6, KA + 0.9, 345), rond(KTIM + 1.5, KA + 1.3, 362), rond(KTIM + 1.9, KA + 0.7, 378), rond(KTIM + 1.3, KA, 372), rond(KTIM + 0.2, KA + 0.05, 352));
  p.push(...Array.from({ length: n + 1 }, (_, i) => paar(i, -1)).filter((_, i) => i > 3 && i % 3 === 0));
  // and put right: nowhere through itself or the pole
  const q = ronder(vloei(p, 6), 3); const sim = maakSim({ touwen: [{ x: verdeel(q, Math.round(lengte(q) / 0.3)), r: 0.5 }], paal: { y: 0, z: 0, r: KR }, buig: 0.6 });
  for (let i = 0; i < 160; i++) sim.stap(null, { rondes: 8 });
  return sim.knopen()[0];
})();
function* legGroei(knoop) {
  const { stappen, lijn } = knoop; const L = lengte(lijn); const n = Math.ceil(L / 0.3) + 1; const x = Float32Array.from(verdeel(lijn, n).flat()); const h = L / (n - 1);
  const maak = ([van, tot]) => ({ x: [x], h: [h], van: [van], tot: [tot] }); const grens = []; stappen.forEach((s, i) => grens.push((grens[i - 1] ?? 0) + s.beelden));
  const plek = (s) => { const i = 3 * Math.min(n - 1, Math.round(s / h)); return [x[i], x[i + 1], x[i + 2]]; }; const uit = { beelden: [maak(stappen[0].stuk(0))], grens, nul: [0], fout: stappen.map(() => 0), handen: [[]] }; yield uit;
  for (const s of stappen) for (let b = 1; b <= s.beelden; b++) { const st = s.stuk(b / s.beelden); uit.beelden.push(maak(st)); uit.handen.push(b < s.beelden ? [plek(s.voor ? st[0] : st[1])] : []); yield uit; }
  return uit;
}
/** How far along the killicksteek the rope is nearest to a place that `zoek` picks. */
const KL = lengte(KILLICK); const bij = (zoek) => lengte(KILLICK.slice(0, KILLICK.findIndex(zoek) + 1)); const K_TIM = bij((q) => q[0] < KTIM + 5); const K_ST = bij((q) => q[0] < KST - 2.4); const K_STAART = 26.5;

export const HAAKKNOPEN = {
  killicksteek: {
    label: 'Een killicksteek leggen', leg: legGroei, lijn: KILLICK, staand: true, doorloop: true, eind: ['eind'], tip: [[false, true]], palen: [{ p: [0, 0, 0], v: [1, 0, 0], r: KR, l: [-17, 14] }], kader: [0, 1, 30, 37], strak: [0, 1, 30, 37], opzij: 0.25, wat: 'de steek',
    begin: 'De paal gaat aan zijn bovenkant voorop omhoog. Leg het eind van het touw ergens voorbij het midden om de paal.',
    stappen: [
      { naam: 'Om de paal', tekst: 'Haal het eind om de paal en om het touw zelf heen.', stuk: (f) => [K_TIM, meng(K_TIM + 5, KL - K_STAART + 5, f)], beelden: 60 },
      { naam: 'Draai', tekst: 'Draai het eind drie keer om het touw dat al om de paal zit. Dat is een timmersteek.', stuk: (f) => [K_TIM, meng(KL - K_STAART + 5, KL, f)], beelden: 80 },
      { naam: 'Omhoog', tekst: 'Leg het lange eind langs de paal, tot vlak bij het eind dat voorop gaat.', voor: true, stuk: (f) => [meng(K_TIM, K_ST, f), KL], beelden: 50 },
      { naam: 'Halve steek', tekst: 'Leg daar een halve steek om de paal. Je mag hem ook als lus over het eind van de paal schuiven. Hijs nu aan het lange eind: de paal hangt in de lijn van het touw.', voor: true, stuk: (f) => [meng(K_ST, 0, f), KL], beelden: 90 },
    ],
  },
  haaksteek: {
    label: 'Een haaksteek leggen', eind: ['eind'], voor: 60, haak: HAAK, kader: [0, 1.5, 30, 22.5], strak: [0, 1.5, 26, 19.5],
    begin: 'Leg het touw in de haak. Het staande part hangt voor de haak naar beneden: daaraan komt de last.',
    stappen: [
      { naam: 'Achterom', tekst: 'Ga met het eind achter de haak langs, om zijn rug heen.', vorm: stap(HS, 5.6, 8.3), hand: ['anker'], beelden: 60 },
      { naam: 'Naar voren', tekst: 'Kom aan de voorkant weer terug, naar de bek van de haak toe.', vorm: stap(HS, 8.3, 11), hand: ['anker'], beelden: 50 },
      { naam: 'Onder door', tekst: 'Leg het eind in de keel van de haak, onder het staande part door.', vorm: stap(HS, 11, 15.6), hand: ['anker'], beelden: 70 },
      { naam: 'Trek aan', tekst: 'Laat de last eraan trekken. Het staande part klemt het eind vast tegen de haak.', trek: { rek: 0.06 }, beelden: 60 },
    ],
  },
  'haaksteek-kraag': {
    label: 'Een stevige haaksteek leggen', eind: ['eind'], voor: 60, haak: HAAK, kader: [0, 0.8, 32, 24], strak: [0, 0.8, 32, 24], bindsel: { x: 0.53, y: -6.6, z: 1.64, b: 0.68, stap: 5 },
    begin: 'Leg het touw in de haak. Het staande part hangt voor de haak naar beneden: daaraan komt de last.',
    stappen: [
      { naam: 'Kraag', tekst: 'Sla het touw een keer om de kraag: het rechte stuk vlak onder het blok.', vorm: stap(HK, 6, 13), hand: ['anker'], beelden: 90 },
      { naam: 'Haak', tekst: 'Ga daarna achter de rug van de haak langs.', vorm: stap(HK, 13, 18.4), hand: ['anker'], beelden: 70 },
      { naam: 'Omlaag', tekst: 'Leg het eind over de bocht van de haak, naast het staande part naar beneden.', vorm: stap(HK, 18.4, 23.6), hand: ['anker'], beelden: 70 },
      { naam: 'Trek aan', tekst: 'Trek het touw strak om de haak.', trek: { rek: 0.03 }, beelden: 60 },
      { naam: 'Bindsel', tekst: 'Bind het eind met een paar slagen dun touw vast aan het staande part.', stil: true, beelden: 60 },
    ],
  },
  katteklauw: {
    label: 'Een katteklauw leggen', leg: legDirect, haak: HAAK, kader: [0, -11.6, 30, 22.5], strak: [0.5, -4, 30, 22.5], kaders: [[0, -11.6, 30, 22.5], [0, -11.6, 30, 22.5], [0, -8.6, 34, 25.5], [0.5, -4, 30, 22.5], [0.5, -5, 26, 19.5]],
    blikken: [[0, 0], [0, 0], [0, 0], [-0.5, 0.12], [-0.5, 0.12]],
    begin: 'Neem een bocht in het midden van het touw.',
    stappen: [
      { naam: 'Leg terug', tekst: 'Leg de bocht terug over de twee parten. Nu heb je twee lussen naast elkaar.', beeld: (f) => ({ p: [vouw(glad(f))], hand: f > 0 && f < 1 ? [vouw(glad(f))[159]] : [] }), beelden: 70 },
      { naam: 'Draai', tekst: 'Neem in elke hand een lus en draai ze allebei naar buiten, twee of drie keer: de ene linksom, de andere rechtsom.', beeld: (f) => {
        const g = klem(f / 0.22); const z = { ...mengZ(OPEN, DICHT, glad(g)), draai: 0.01 + 720 * meng(f, glad(f), 0.6) }; z.tc = meng(OPEN.tc, DICHT.tc, glad(klem(f / 0.6))); const p = ronder(samen(zijde(z)), Math.round(24 * (1 - glad(klem(f / 0.4))))); const e = z.E; return { p: [p], hand: f > 0 && f < 1 ? [e, [-e[0], e[1], 0]] : [] }; }, beelden: 130 },
      { naam: 'Aan de haak', tekst: 'Houd de twee ogen tegen elkaar en schuif ze samen over de punt van de haak.', beeld: (f) => ({ p: [naarHaak(f)] }), beelden: 130 },
      { naam: 'Trek aan', tekst: 'Laat de last eraan trekken: aan één part of aan allebei.', beeld: (f) => ({ p: [klauwOpHaak(0, glad(f))] }), beelden: 50 },
    ],
  },
  'strop-haak': {
    ...STROP, label: 'Een strop om een paal leggen', opzij: 0.62, boven: 0.22,
    begin: 'Een strop is een ring van touw. Bij een boom leg je er eerst boombescherming onder.',
    stappen: [
      { naam: 'Om de paal', tekst: 'Leg de strop om de paal. Aan elke kant hangt nu een bocht.', beeld: (f) => ({ p: [ring(over(glad(f)))], haak: haakIn(BUITEN, ONDERIN(hangt(0)), 70) }), beelden: 80 },
      { naam: 'Samen', tekst: 'Breng de twee bochten bij elkaar.', beeld: (f) => ({ p: [ring(samenUnder(glad(f)))], haak: haakIn(BUITEN, ONDERIN(hangt(0)), 70) }), beelden: 50 },
      { naam: 'In de haak', tekst: 'Haal de haak van het blok door beide bochten. Vier parten dragen nu de last. Zet de bek dicht met een muizing.', beeld: (f) => ({ p: [ring(hangt(0))], haak: haakIn(BUITEN * (1 - glad(deel(f, 0.25, 1))), ONDERIN(hangt(0)), 70 * (1 - deel(f, 0, 0.3)) ** 2) }), beelden: 110 },
    ],
  },
  'strop-door': {
    ...STROP, label: 'Een strop door zichzelf steken', kader: [-1, -8, 38, 28.5], strak: [-1, -8, 38, 28.5], opzij: -0.55, boven: 0.14,
    begin: 'Een strop is een ring van touw. Bij een boom leg je er eerst boombescherming onder.',
    stappen: [
      { naam: 'Om de paal', tekst: 'Leg de strop om de paal. Aan elke kant hangt nu een bocht.', beeld: (f) => ({ p: [ring(over(glad(f)))], haak: haakIn(BUITEN, [-3.6, -12], 70) }), beelden: 80 },
      { naam: 'Steek door', tekst: 'Haal de ene bocht onder de paal langs en steek hem door de andere.', beeld: (f) => { const h0 = verdeel(hangt(1), 110); const g = glad(deel(f, 0, 0.35)); const q = verdeel(doorheen(meng(1.5, DOOR_L, glad(deel(f, 0.35, 1)))), 110); return { p: [ring(g < 1 ? mengP2(h0, q, g) : q)], haak: haakIn(BUITEN, [-3.6, -12], 70) }; }, beelden: 120 },
      { naam: 'Trek aan', tekst: 'Trek de bocht aan. De strop trekt zich vast om de paal.', beeld: (f) => ({ p: [ring(trekDoor(f))], haak: haakIn(BUITEN, [-3.6, -12], 70) }), beelden: 70 },
      { naam: 'In de haak', tekst: 'Hang alleen deze bocht in de haak van het blok. Zet de bek dicht met een muizing.', beeld: (f) => ({ p: [ring(doorheen(0, 1))], haak: haakIn(BUITEN * (1 - glad(deel(f, 0.25, 1))), ONDERIN(doorheen(0, 1)), 70 * (1 - deel(f, 0, 0.3)) ** 2) }), beelden: 110 },
    ],
  },
};
