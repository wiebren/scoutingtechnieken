// Makes src/doe/sjorren/standen/<sjorring>.js, how the rope of a sjorring lies, for its animation, and
// src/plaatjes/sjorstanden.js, the finished sjorring for the drawings. Run it again after a
// change here or in ./sjorleggen.mjs:  node scripts/sjorstanden.mjs [names, or all]
import { writeFileSync } from 'node:fs';
import OUD from '../src/plaatjes/sjorstanden.js';
import { A, GR, R, cos, glad, hypot, leg, mastworp, meet, meng, mengP, opBeide, opStaand, reeks, sin, uiteinde, verdeel } from './sjorleggen.mjs';
import { TWEE } from './sjortwee.mjs';
import { dingenBij } from '../src/doe/sjorren/dingen.js';

const H = 0.35;                                   // between two nodes
const ZB = 2 * R;                                 // the balk in front of the staande paal
const PALEN = [{ p: [0, 0, 0], v: [0, 1, 0], r: R }, { p: [0, 0, ZB], v: [1, 0, 0], r: R }];
/** On the staande paal: 0 in front, 90 right. On the balk: 0 in front, 90 on top. */
const opPaal = (g, y, r = A) => [r * sin(g * GR), y, r * cos(g * GR)];
const opBalk = (g, x, r = A) => [x, r * sin(g * GR), ZB + r * cos(g * GR)];
const [YA, YB, YC] = [-(A + 1), -(A + 2), -A];    // the mastworp on the staande paal, and the way from there
const N = 3; const SX = (i) => A + (N - 1 - i); const YO = (i) => -(A + 0.5 + i); const YT = (i) => A + i; const RO = A + 0.87;
const hoek = (a, b, bol, [sx, sy]) => reeks(0, 1, 8, (t) => { const q = mengP(a, b, t); const u = bol * sin(Math.PI * t); return [q[0] + sx * u, q[1] + sy * u, q[2]]; }).slice(1, -1);

function kruis() {
  // the short end, from its tip: it sticks out straight from under the crossing
  const uitsteek = opPaal(25, YB - 0.42); const begin = [...reeks(6.3, 0, 12, (s) => uitsteek.map((v, c) => v + s * [0.87, -0.3, -0.39][c]))];
  const mast = [...begin, ...mastworp(opPaal, YA, YB, -1).slice(5), ...reeks(780, 990, 22, (g) => opPaal(-g, YC)).slice(1)];
  const slag = Array.from({ length: N }, (_, i) => {
    const uit = [...hoek(i ? [RO, YO(i - 1), 0] : [A, YC, 0], [SX(i), -A, ZB], i === 1 ? 0.5 : 0, [1, -1]), ...reeks(-90, 90, 18, (g) => opBalk(g, SX(i))),
      ...hoek([SX(i), A, ZB], [A, YT(i), 0], i === 1 ? 0.5 : 0, [1, 1]), ...reeks(90, 270, 18, (g) => opPaal(g, YT(i))), ...hoek([-A, YT(i), 0], [-SX(i), A, ZB], i === 1 ? 0.5 : 0, [-1, 1]),
      ...reeks(90, -90, 18, (g) => opBalk(g, -SX(i))), ...hoek([-SX(i), -A, ZB], [-RO, YO(i), 0], i === 1 ? 0.5 : 0, [-1, -1]), ...reeks(270, 90, 18, (g) => opPaal(g, YO(i), RO))];
    return uit;
  });
  // round between the poles: behind the balk, in front of the staande paal, each turn outside the one before
  const W = (k) => A + 2.6 + k; const diep = [ZB - A, R, A, R, ZB - A, R, A + 2, R];
  const woel = Array.from({ length: N }, (_, k) => reeks(0, 1, 64, (t) => {
    const g = -45 + 360 * t; const w = W(k + t); const [c, s] = [cos(g * GR), sin(g * GR)]; const e = 4; const r = w / (Math.abs(c) ** e + Math.abs(s) ** e) ** (1 / e);
    const q = (((g + 360) % 360) / 45); const i = Math.floor(q); return [r * c, r * s, meng(diep[i % 8], diep[(i + 1) % 8], glad(q - i))];
  }));
  const XA = A + 5.3; const af = [[XA - 0.6, -A - 1.2, R], ...reeks(230, 180, 5, (g) => opBalk(g, XA))];
  // the first turn is the outer one, so the rope from the woelslagen and the end both go under the crossing, in front
  const [xa, xb] = [XA + 1.4, XA + 0.4]; const mw = [...reeks(180, 60, 12, (g, t) => opBalk(g, meng(XA, 2 * xb - xa, glad(t)))), ...mastworp((g, x, r) => opBalk(-g, x, r), xa, xb, 1).slice(1), ...reeks(-60, -80, 3, (g) => opBalk(g, 2 * xa - xb)).slice(1)];
  const e = mw.at(-1); const slot = [...af.slice(0, -1), ...mw, [e[0] + 0.3, e[1] - 1.4, e[2] - 0.2], [e[0] + 0.7, e[1] - 2.8, e[2]], [e[0] + 1.1, e[1] - 4, e[2] + 0.2]];
  // where the end goes under a crossing: [the node of the crossing, the node under it]
  const onder = [[opPaal(-360, (YA + YB) / 2, A + 0.95), opPaal(0, YB)], [opBalk(0, (xa + xb) / 2, A + 0.95), opBalk(0, xa)]];
  return { palen: PALEN, delen: [mast, ...slag, ...woel, slot], stap: [N, N], lang: 34, onder };
}

// ---- palen naast elkaar ----
const GAT = 2.1;                                  // between two poles: room for two woelslagen
/** A woelslag between two poles, at x: from behind the slagen over them to the front, and back below them. */
const woelTussen = (x0, x1, m, hy, hz, van = 45, tot = 405) => reeks(van, tot, Math.ceil((tot - van) / 7), (g, t) => { const [s, c] = [sin(g * GR), cos(g * GR)]; const r = 1 / (Math.abs(s) ** 4 + Math.abs(c) ** 4) ** 0.25; return [meng(x0, x1, glad((t - 0.55) / 0.35)), m + hy * r * s, -hz * r * c]; });
function vork() {
  const c = R + GAT / 2; const [L, Q] = [opStaand(-c), opStaand(c)]; const n = 7; const Y = (i) => i - 3;
  const mast = [...reeks(6.3, 0, 12, (s) => { const u = L(25, -7.42); return u.map((v, k) => v + s * [0.87, -0.3, 0.1][k]); }), ...mastworp(L, -6, -7, -1).slice(5), ...reeks(780, 900, 12, (g, t) => L(-g, meng(-5, -4.1, t))).slice(1)];
  const slag = reeks(0, n - 1, n - 1, (i) => [...reeks(180, 360, 18, (g) => Q(-g, Y(i))), ...reeks(0, 180, 18, (g) => L(-g, Y(i)))]);
  const woel = [0, 1].map((k) => woelTussen(k - 0.5, k ? 0.5 : 0.5, 0, 4.5, A + 1));
  const slot = [...woelTussen(0.5, 0.5, 0, 5.3, A + 0.6, 50, 110), ...uiteinde(mastworp(Q, 7.4, 6.4, 1))];
  return { palen: [-c, c].map((x) => ({ p: [x, 0, 0], v: [0, 1, 0], r: R })), delen: [mast, ...slag, ...woel, slot], stap: [n, 2], lang: 0, onder: [[L(0, -6.5, A + 0.95), L(0, -7)], [Q(0, 6.9, A + 0.95), Q(0, 7.4)]] };
}

function rond() {
  const op = opBeide(R + 0.02); const n = 8; const Y = (i) => i - 3.5;
  const u = op(35, -7.6); const mast = [...reeks(6.3, 0, 12, (s) => [u[0] + s * 0.95, u[1] - 0.28 * s, u[2] - 0.02 * s]), ...mastworp(op, -6.5, -7.5, -1).slice(6), ...reeks(780, 900, 12, (g, t) => op(-g, meng(-5.5, -4.5, t))).slice(1)];
  const slag = reeks(0, n - 1, n - 1, (i) => reeks(180, 540, 60, (g, t) => op(-g, meng(Y(i - 1), Y(i), glad(t / 0.2)))).slice(1));
  const slot = [...reeks(180, 300, 20, (g, t) => op(-g, meng(Y(n - 1), Y(n), glad(t / 0.6)))).slice(1), ...uiteinde(mastworp(op, Y(n + 2), Y(n + 1), -1).slice(1))];
  return { palen: [-R, R].map((x) => ({ p: [x, 0, 0], v: [0, 1, 0], r: R })), delen: [mast, ...slag, slot], stap: [n, 0], lang: 0, onder: [[op(0, -7, A + 0.95), op(0, -7.5)], [op(0, Y(n + 1.5), A + 0.95), op(0, Y(n + 2))]] };
}

function acht() {
  const d = 2 * R + GAT; const [L, M, Q] = [opStaand(-d), opStaand(0), opStaand(d)]; const n = 6; const S = 1.7; const Y = (i) => (i - (n - 1) / 2) * S - 0.4; const [y0, y1] = [Y(0) - 0.9, Y(n - 1) + 1.7];
  const [ya, yb] = [y0 - 2.4, y0 - 3.4];
  const mast = [...reeks(6.3, 0, 12, (s) => { const u = L(25, yb - 0.42); return u.map((v, k) => v + s * [0.87, -0.3, 0.1][k]); }), ...mastworp(L, ya, yb, -1).slice(5), ...reeks(780, 945, 16, (g, t) => L(-g, meng(2 * ya - yb, Y(0), t))).slice(1)];
  // to the right in front of the middle pole, back to the left behind it
  const slag = reeks(0, n - 1, n - 1, (i) => [...reeks(-45, 45, 8, (g) => M(g, Y(i))), ...reeks(225, -45, 26, (g, t) => Q(g, Y(i) + 0.85 * t)), ...reeks(135, 225, 8, (g) => M(g, Y(i) + 0.85)), ...reeks(45, -225, 26, (g, t) => L(g, Y(i) + 0.85 + (i < n - 1 ? 0.85 : 0.5) * t))]);
  const m = (y0 + y1) / 2; const hy = (y1 - y0) / 2 + 0.6; const x = d / 2;
  const woel = [-x, x].flatMap((g, i) => [0, 1].map((k) => [...(i && !k ? reeks(225, 135, 8, (h) => M(h, m + hy + 0.6)) : []), ...woelTussen(g + k - 0.5, g + 0.5, m, hy, 2)]));
  const slot = [...woelTussen(x + 0.5, x + 0.5, m, hy + 0.9, 2, 50, 110), ...uiteinde(mastworp(Q, m + hy + 3.2, m + hy + 2.2, 1))]; const [a, b] = [m + hy + 3.2, m + hy + 2.2];
  return { palen: [-d, 0, d].map((v) => ({ p: [v, 0, 0], v: [0, 1, 0], r: R })), delen: [mast, ...slag, ...woel, slot], stap: [n, 4], lang: 0, onder: [[L(0, (ya + yb) / 2, A + 0.95), L(0, yb)], [Q(0, (a + b) / 2, A + 0.95), Q(0, a)]] };
}

function diagonaal() {
  const schuin = 31 * GR; const [vx, vy] = [cos(schuin), sin(schuin)]; const voor = { p: [0, 0, ZB], v: [vx, vy, 0], r: R }; const achter = { p: [0, 0, 0], v: [vx, -vy, 0], r: R };
  const rond = (g, e) => { const [s, c] = [sin(g * GR), cos(g * GR)]; const r = 1 / (Math.abs(s) ** e + Math.abs(c) ** e) ** (1 / e); return [s * r, c * r]; };
  /** Round the crossing through the wide openings (V) and the narrow ones (B): 0 in front, 90 on top or right. */
  const V = (g, x, uit = 0) => { const [s, c] = rond(g, 4); return [x, (3.7 + 0.6 * Math.abs(x) + uit) * s, R + (R + A + uit) * c]; };
  const B = (g, y, uit = 1) => { const [s, c] = rond(g, 4); return [(5.7 + 1.6 * Math.abs(y) + uit * 0.4) * s, y, R + (R + A + uit) * c]; };
  // the timmersteek, from its tip: twisted round its own turn on the front pole, up through the eye and down again as
  // that turn, round both poles, and back up to the eye; there the long end turns back and pulls the noose tight
  /** On the front pole at x: 0 in front, 90 on top; `uit`: how far from it. */
  const F = (g, x, uit = 0) => [x, x * (vy / vx) + ((A + uit) * sin(g * GR)) / vx, ZB + (A + uit) * cos(g * GR)];
  const xl = -2; const xs = 0;
  const draai = reeks(-72, 16, 60, (g, t) => { const w = 900 * (t - 1) * GR; const q = F(g, xl, 1 + 1.02 * sin(w)); return [q[0] + 1.02 * cos(w), q[1], q[2]]; });
  const oog = [[29, 1.1, 0.9], [40, 1, 1], [48, 0.6, 1.05], [52, 0, 1.1], [48, -0.6, 1.05], [40, -1, 1], [29, -0.8, 0.9], [20, -0.3, 1]].map(([g, x, uit]) => F(g, xl + x, uit));
  const lus = [...reeks(12, -72, 20, (g) => F(g, xl, 1)), F(-84, xl, 0.6), ...reeks(-110, -255, 30, (g) => V(g, xl)), ...reeks(84, 44, 8, (g) => F(g, xl))];
  const terug = [[36, 0, 0.35], [32, 0, 1.05], [36, 0, 1.75], [44, 0, 2.05], [53, 0, 2.1], [63, 0.3, 1.7], [75, 0.9, 1], [87, 1.6, 0.3]].map(([g, x, uit]) => F(g, xl + x, uit));
  const mast = [...draai, ...oog, ...lus, ...terug]; const X = [xs + 0.2, 1.2, 2.2]; const Y = [-1, 0, 1];
  const slag = [...X.map((x, i) => reeks(i ? 180 + 360 * i : 105, 180 + 360 * (i + 1), i ? 60 : 72, (g) => V(g, i ? meng(X[i - 1], x, glad((g - 180 - 360 * i) / 70)) : x)).slice(i ? 1 : 0)),
    ...Y.map((y, i) => reeks(180, -180, 60, (g, t) => B(g, i ? meng(Y[i - 1], y, glad(t / 0.2)) : y)).slice(i ? 1 : 3))];
  // between the poles: behind the front one, before the other
  const hoek = [31, 149, 211, 329]; const diep = [ZB - A, A, ZB - A, A];
  const z = (g) => { const h = ((g - 31) % 360 + 360) % 360 + 31; let i = hoek.findLastIndex((v) => v <= h); const [a, b] = [hoek[i], i === 3 ? 391 : hoek[i + 1]]; return meng(diep[i], diep[(i + 1) % 4], glad((h - a) / (b - a))); };
  const woel = [0, 1].map((k) => reeks(180, 540, 70, (g, t) => { const [s, c] = rond(g, 2.4); return [(7 + k + t) * c, (5.5 + k + t) * s, z(g)]; }));
  const op = (g, s, r = A) => [s * vx + r * sin(g * GR) * vy, s * vy - r * sin(g * GR) * vx, ZB + r * cos(g * GR)];
  const [a, b] = [-10.1, -9.1]; const slot = [[-8.8, -0.6, R], ...reeks(-120, -60, 5, (g, t) => op(g, -7.8 - 0.3 * t)), ...uiteinde(mastworp(op, a, b, 1).slice(1))];
  return { palen: [achter, voor], delen: [mast, ...slag, ...woel, slot], stap: [6, 2], lang: 34, vast: 0.05, til: 18, onder: [[F(63, xl + 0.3, 1.7), F(52, xl, 1.1)], [op(0, (a + b) / 2, A + 0.95), op(0, a)]] };
}

function halve() {
  const [a, b] = [A + 7.6, A + 8.6]; const mast = [...reeks(6.3, 0, 12, (s) => { const u = opPaal(25, b + 0.42); return u.map((v, k) => v + s * [0.87, 0.3, 0.1][k]); }), ...mastworp(opPaal, a, b, -1).slice(5), ...reeks(780, 810, 4, (g) => opPaal(-g, 2 * a - b)).slice(1)];
  // each slag: down behind the balk on the left and up in front of it, behind the staande paal to the right, down in
  // front of the balk and up behind it, and back to the left in front of the staande paal, on top of the way there
  const X = (i) => A + 0.2 + i; const naast = 0.6;
  const slag = [0, 1, 2].map((i) => { const x = X(i); const y = A + 0.3 + i; const boven = A + 1 + i; const [xl, xr] = [x + naast, x + naast];
    return [...reeks(170, 360, 20, (g, t) => opBalk(g, -meng(xl, x, t))), ...reeks(0, 90, 9, (g) => opBalk(g, -x)).slice(1), [-meng(x, A, 0.5), A + 0.2 + 0.4 * i, 2.6],
      ...reeks(-90, -270, 20, (g) => opPaal(g, y)), [meng(x, A, 0.5), A + 0.2 + 0.4 * i, 2.6],
      ...reeks(90, 0, 9, (g) => opBalk(g, x)), ...reeks(0, -190, 20, (g, t) => opBalk(g, meng(x, xr, t))).slice(1),
      [xr - 0.1, boven - 0.5, 2.2], ...reeks(50, -50, 12, (g) => opPaal(g, boven)), [-xl - 0.9, boven - 0.5, 2.2]]; });
  const diep = [ZB - A, R, A, R, ZB - A, R, A + 0.4, R];
  const woel = [0, 1].map((k) => reeks(135, 495, 64, (g, t) => { const [c, s] = [cos(g * GR), sin(g * GR)]; const r = 1 / (Math.abs(c) ** 3 + Math.abs(s) ** 3) ** (1 / 3); const q = ((g % 360 + 360) % 360) / 45; const i = Math.floor(q);
    return [(A + 3.6 + k + t) * r * c, 1.6 + (A + 4.6 - 1.4 + k + t) * r * s, meng(diep[i % 8], diep[(i + 1) % 8], glad(q - i))]; }));
  // the mastworp on the balk, on the left
  const XA = A + 5.5; const links = (g, x, r) => opBalk(g, -x, r); const mw = [[-XA + 0.6, A + 1.2, R], ...reeks(130, 180, 5, (g) => links(g, XA)), ...reeks(180, 300, 12, (g) => links(g, XA)).slice(1), ...mastworp(links, XA + 2, XA + 1, 1).slice(1)];
  return { palen: PALEN, delen: [mast, ...slag, ...woel, uiteinde(mw)], stap: [3, 2], lang: 7, onder: [[opPaal(0, (a + b) / 2, A + 0.95), opPaal(0, b)], [links(0, XA + 1.5, A + 0.95), links(0, XA + 2)]] };
}

const DEF = { kruissjorring: kruis, vorksjorring: vork, rondsjorring: rond, achtsjorring: acht, diagonaalsjorring: diagonaal, 'halve-kruissjorring': halve };

const SAMEN = [0, 0.15, 0.3, 0.45, 0.6, 0.8];     // how far the slagen have come together, see sjorvormen.js
const heel = (l) => l.flat().map((v) => Math.round(v * 100));
const bij = (p, q) => p.reduce((b, a, i) => { const d = Math.hypot(...a.map((v, c) => v - q[c])); return d < b[0] ? [d, i] : b; }, [9])[1];
/** The finished sjorring seen as in the animation (`blik`), for a drawing: `dik` px is one rope, (cx, cy) the middle. The
 *  poles, from back to front, and the rope in layers: behind both, between them, in front. */
function tekening(touwen, palen, { blik: [a, b], dik, cx, cy }, vormen = []) {
  const oog = [sin(a) * cos(b), sin(b), cos(a) * cos(b)]; const rechts = [cos(a), 0, -sin(a)]; const op = [oog[1] * rechts[2] - oog[2] * rechts[1], oog[2] * rechts[0] - oog[0] * rechts[2], oog[0] * rechts[1] - oog[1] * rechts[0]];
  const inn = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2]; const r1 = (v) => Math.round(v * 10) / 10;
  const plek = (q) => [r1(cx + dik * inn(q, rechts)), r1(cy - dik * inn(q, op)), r1(dik * inn(q, oog))];
  const voor = (q, { p: m, v }) => { const d = q.map((w, c) => w - m[c]); const l = inn(d, v); return inn(d.map((w, c) => w - l * v[c]), oog) > 0; };
  const lagen = palen.map(() => []).concat([[]]);
  for (const t of touwen) {
    const { p, soort } = Array.isArray(t) ? { p: t } : t;
    const laag = p.map((q) => palen.reduce((l, paal, i) => (voor(q, paal) ? i + 1 : l), 0));
    for (let i = 0; i < p.length;) { let j = i; while (j < p.length && laag[j] === laag[i]) j++; const stuk = [Math.max(0, i - 1), Math.min(p.length - 1, j)]; const punten = []; for (let k = stuk[0]; k < stuk[1]; k += 2) punten.push(plek(p[k])); punten.push(plek(p[stuk[1]])); if (punten.length > 1) lagen[laag[i]].push({ p: punten, ...(soort && { soort }), ...(i === 0 && { begin: 'eind' }), ...(j === p.length && { eind: 'eind' }) }); i = j; }
  }
  /** The end of a pole that you see: an ellipse. */
  const kop = ({ p: m, v, r, l }) => { const k = l[inn(v, oog) > 0 ? 1 : 0]; const w = [inn(v, rechts), -inn(v, op)]; const [x, y] = plek(m.map((q, c) => q + k * v[c])); return { x, y, rx: r1(r * dik * Math.abs(inn(v, oog))), ry: r1(r * dik), hoek: Math.round(Math.atan2(w[1], w[0]) / GR) }; };
  return { dik, palen: palen.map((paal) => { const { p: m, v, r, l } = paal; return { p: (l ?? [-40, 40]).map((k) => plek(m.map((w, c) => w + k * v[c])).slice(0, 2)), dik: r1(2 * r * dik), ...(l && { kop: kop(paal) }) }; }), lagen,
    ...(vormen.length && { vormen: vormen.map(({ laag, vlakken }) => ({ laag, d: vlakken.map((h) => `M${h.map((q) => plek(q).slice(0, 2).join(' ')).join('L')}Z`).join('') })) }) };
}
const BLIK = {
  kruissjorring: { blik: [0.35, 0.17], dik: 11.4, cx: 158, cy: 146 }, vorksjorring: { blik: [0.2, 0.12], dik: 13, cx: 170, cy: 150 },
  rondsjorring: { blik: [0.2, 0.12], dik: 13, cx: 170, cy: 150 }, achtsjorring: { blik: [0.15, 0.12], dik: 8.6, cx: 171, cy: 150 },
  diagonaalsjorring: { blik: [0.15, 0.1], dik: 11.4, cx: 178, cy: 145 }, 'halve-kruissjorring': { blik: [0.3, 0.15], dik: 11, cx: 185, cy: 190 },
  steigersjorring: { blik: [0.3, 0.15], dik: 11.5, cx: 165, cy: 205 }, 'japanse-kruissjorring': { blik: [0.3, 0.15], dik: 11, cx: 160, cy: 180 },
  'filipijnse-diagonaalsjorring': { blik: [0.15, 0.15], dik: 10.5, cx: 172, cy: 165 }, polypedestrasjorring: { blik: [0.25, 1.32], dik: 9.8, cx: 170, cy: 165 },
  slingersjorring: { blik: [0.2, 0.2], dik: 10.5, cx: 170, cy: 160 }, woelsjorring: { blik: [0.35, 0.2], dik: 11, cx: 170, cy: 200 },
};

const tekeningen = { ...OUD };
const kies = process.argv.slice(2);
for (const [naam, maak] of Object.entries(DEF)) {
  if (kies.length && !kies.includes(naam)) continue;
  const { palen, delen, onder, stap: [nSlag, nWoel], lang, vast: knoopVast, til = 26 } = maak(); const { p, deel } = verdeel(delen, H); const [wv, we] = [deel[1 + nSlag], deel[1 + nSlag + nWoel]]; const t0 = Date.now();
  const los = leg(p.slice(0, wv), { palen, h: H, keer: 160, trek: () => 0.35 });
  const vast = leg([...los, ...p.slice(wv)], { palen, h: H, keer: 500, houd: (i) => (knoopVast && i < deel[1] ? knoopVast : i > we + 30 || !nWoel ? 0.06 : 0.004), trek: (i) => (nWoel && i >= wv - 20 && i < we ? 1 : 0.35) });
  const na = leg(vast, { palen, h: H, keer: 60, houd: 0.06, trek: () => 0.5 });
  // on the way from loose to tight: the slagen between the two, the woelslagen as far round them as they need
  const samen = nWoel ? SAMEN : [];
  const staten = samen.map((f) => {
    const begin = na.map((q, i) => { if (i < wv) return mengP(los[i], q, f); if (naam !== 'kruissjorring') return mengP(p[i], q, f); const l = Math.hypot(q[0], q[1]) || 1; const v = 0.8 * (1 - f) * glad((we + 10 - i) / 30); return [q[0] + (v * q[0]) / l, q[1] + (v * q[1]) / l, q[2]]; });
    return leg(begin, { palen, h: H, keer: 120, houd: 0.08, trek: () => 0.35 });
  });
  const f = (x) => JSON.stringify(x, (k, v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v));
  console.log(naam, p.length, 'nodes', Date.now() - t0, 'ms', deel.join(' '), '\n  los', f(meet(los, { palen, h: H })), '\n  vast', f(meet(na, { palen, h: H })), '\n  samen', staten.map((s) => f(meet(s, { palen, h: H }).zelf)).join(' '));
  const uit = { deel, h: H, stap: [nSlag, nWoel], lang, til, palen, onder: [onder[0].map((q) => bij(p.slice(0, deel[1]), q)), onder[1].map((q) => bij(p.slice(we), q) + we)], samen, los: staten.map((l) => heel(l).map((v, i) => v - heel(na)[i])), vast: heel(na) };
  writeFileSync(new URL(`../src/doe/sjorren/standen/${naam}.js`, import.meta.url),
    `// Made by scripts/sjorstanden.mjs, do not change by hand: the nodes of the rope of this sjorring, in hundredths of its\n// thickness. vast: all of it, pulled tight; los: how much further the nodes are\n// while the slagen have only come together for the part \`samen\`; deel: the node where each part starts; stap: how many\n// slagen and woelslagen; lang: how far past the first part the long end sticks out straight;\n// til: how many nodes on both sides of its crossing are lifted in the first knot.\nexport default ${JSON.stringify(uit)};\n`);
  tekeningen[naam] = tekening([na], palen, BLIK[naam]);
  // woelen itself: the slagen before it, and the woelslagen round them in another colour
  if (naam === 'kruissjorring') { const blik = { blik: [0.35, 0.17], dik: 8, cy: 125 }; tekeningen['woelen-voor'] = tekening([staten[0].slice(0, wv)], palen, { ...blik, cx: 90 }); tekeningen['woelen-na'] = tekening([na.slice(0, wv), { p: na.slice(wv, we), soort: 'b' }], palen, { ...blik, cx: 270 }); }
}
// ---- with both ends of the rope ----
/** Part l as n nodes, equally far apart, without the last. */
const verdeelIn = (l, n) => { const s = [0]; for (let i = 1; i < l.length; i++) s.push(s[i - 1] + hypot(...l[i].map((v, c) => v - l[i - 1][c]))); let j = 1; return Array.from({ length: n }, (_, i) => { const w = (s.at(-1) * i) / n; while (j < l.length - 1 && s[j] < w) j++; return mengP(l[j - 1], l[j], (w - s[j - 1]) / (s[j] - s[j - 1] || 1)); }); };
const lengte = (l) => l.reduce((s, q, i) => (i ? s + hypot(...q.map((v, c) => v - l[i - 1][c])) : 0), 0);
/** The two arms as one path from tip to tip, in parts. */
const samenvoegen = ({ arm1, arm2 }) => { const l = [...[...arm1].reverse().map((d) => [...d].reverse()), ...arm2]; return l.map((d, i) => (l[i + 1] ? [...d, l[i + 1][0]] : d)); };
for (const [naam, maak] of Object.entries(TWEE)) {
  if (kies.length && !kies.includes(naam)) continue;
  const d = maak(); const t0 = Date.now(); const { palen } = d; const n1 = (d.arm1 ?? d.vorm(0, 3).arm1).length; let vast; let staten; let samen; let deel; let stok;
  if (d.vorm) {
    // the stick is turned: the rope stays as long as it is, so the stick starts higher
    const lang = (th, H) => samenvoegen(d.vorm(th, H)).reduce((s, l) => s + lengte(l), 0); const L = lang(d.TH, d.H); samen = reeks(0, 1, d.TH / 45, (f) => f);
    const hoogte = samen.map((f) => { let [a, b] = [d.H, d.H + 12]; for (let k = 0; k < 40; k++) { const m = (a + b) / 2; if (lang(f * d.TH, m) < L) a = m; else b = m; } return (a + b) / 2; });
    const vormen = samen.map((f, i) => samenvoegen(d.vorm(f * d.TH, hoogte[i]))); const n = vormen.at(-1).map((l) => Math.max(2, Math.round(lengte(l) / H))); deel = n.reduce((s, v) => [...s, s.at(-1) + v], [0]);
    staten = vormen.map((v) => [...v.flatMap((l, i) => verdeelIn(l, n[i])), v.at(-1).at(-1)]); vast = staten.pop(); samen.pop(); stok = { hoogte: hoogte.map((v) => Math.round((v + d.y0) * 100) / 100), TH: d.TH, r: d.stok };
  } else {
    const delen = samenvoegen(d); const n = delen.map((l) => Math.max(2, Math.round(lengte(l) / H))); deel = n.reduce((s, v) => [...s, s.at(-1) + v], [0]);
    const p = [...delen.flatMap((l, i) => verdeelIn(l, n[i])), delen.at(-1).at(-1)]; const [k1, k2] = d.slagen ?? [n1, delen.length - n1]; const [i0, i1] = [deel[n1 - k1], deel[n1 + k2]]; const binnen = (i) => i >= i0 && i <= i1;
    const houd = (i) => (d.vast && i >= deel[n1 - 1] && i <= deel[n1 + 1] ? d.vast : d.houd);
    if (d.los) { const l = samenvoegen(d.los); const q = [...l.flatMap((v, i) => verdeelIn(v, n[i])), l.at(-1).at(-1)]; vast = leg(p, { palen, h: H, keer: d.keer, houd: d.houd, trek: () => 0.35 }); samen = [0, 0.5]; const los = leg(q, { palen, h: H, keer: d.keer, houd: d.houd, trek: () => 0.35 }); staten = samen.map((f) => (f ? leg(los.map((v, i) => mengP(v, vast[i], f)), { palen, h: H, keer: 60, houd: 0.08, trek: () => 0.35 }) : los)); }
    else if (d.slagen) {
      const los = [...p.slice(0, i0), ...leg(p.slice(i0, i1 + 1), { palen, h: H, keer: 200, houd: (i) => houd(i + i0), trek: () => 0.35 }), ...p.slice(i1 + 1)];
      vast = leg(leg(los, { palen, h: H, keer: 400, houd, trek: (i) => (binnen(i) ? 0.35 : i > deel[1] && i < deel.at(-2) ? 0.9 : 0.35) }), { palen, h: H, keer: 60, houd: 0.06 });
      // d.ruim: the woelslagen first go wider round the slagen, which still stick out then
      const ruim = ([x, y, z]) => [x * (d.ruim ?? 1), y, z];
      samen = [0, 0.25, 0.5, 0.75]; const [e0, e1] = [deel[1], deel.at(-2)];      // the knot is not there yet, so it does not push
      staten = samen.map((f) => [...vast.slice(0, e0), ...leg(vast.map((q, i) => mengP(binnen(i) ? los[i] : ruim(p[i]), q, f)).slice(e0, e1 + 1), { palen, h: H, keer: 100, houd: 0.08, trek: () => 0.35 }), ...vast.slice(e1 + 1)]);
    } else { vast = leg(leg(p, { palen, h: H, keer: 260, houd, trek: () => 0.4 }), { palen, h: H, keer: 60, houd: 0.06 });
      // d.puur: until the woelen the slagen lie just as they are drawn, straight from pole to pole
      samen = d.puur ? [0, 0.25, 0.5, 0.75] : []; staten = samen.map((f) => vast.map((q, i) => mengP(p[i], q, f))); }
  }
  /** The node where k1 parts of arm 1 end, and k2 of arm 2. */
  const knoop = (k) => { const i = Math.floor(k); return i + 1 >= deel.length ? deel.at(-1) : Math.round(meng(deel[i], deel[i + 1], k - i)); };
  const naar = ([a, b, s = 0]) => [knoop(n1 - a), knoop(n1 + b), s];
  const f = (x) => JSON.stringify(x, (k, v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v));
  console.log(naam, vast.length, 'nodes', Date.now() - t0, 'ms', deel.join(' '), '\n  vast', f(meet(vast, { palen, h: H })), '\n  los', staten.map((s) => f(meet(s, { palen, h: H }))).join('\n      '));
  const uit = { h: H, palen, midden: deel[n1], start: naar(d.start), plan: d.plan.map((s) => s.map(naar)), ...(stok && { stok }), samen, los: staten.map((l) => heel(l).map((v, i) => v - heel(vast)[i])), vast: heel(vast) };
  writeFileSync(new URL(`../src/doe/sjorren/standen/${naam}.js`, import.meta.url),
    `// Made by scripts/sjorstanden.mjs from scripts/sjortwee.mjs, do not change by hand: the nodes of the rope of this\n// sjorring from tip to tip, in hundredths of its thickness. vast: at the end; los: how much further the nodes are while\n// the slagen have only come together for the part \`samen\`; midden: the node in the middle; start: from which to which\n// node the rope lies there at first; plan: the same after every move of every step, and how far the slagen have come\n// together then.\nexport default ${JSON.stringify(uit)};\n`);
  if (BLIK[naam]) { const { touwen, vormen, dingen } = dingenBij(naam, uit, 1); tekeningen[naam] = tekening([vast, ...touwen], [...palen, ...dingen], BLIK[naam], vormen); }
}
writeFileSync(new URL('../src/plaatjes/sjorstanden.js', import.meta.url),
  `// Made by scripts/sjorstanden.mjs, do not change by hand: the finished sjorringen for the drawings (./sjorren.js).\nexport default {\n${Object.entries(tekeningen).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)},`).join('\n')}\n};\n`);
