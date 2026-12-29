// The sjorringen that are made with both ends of the rope, from its middle, and the ones with more than two poles or a
// stick. Each gives the poles and the two arms of the rope from the middle outwards, in parts; `plan`: per step the
// moves, each [how many parts of arm 1, of arm 2 lie there after it, how far the slagen have come together]. Lengths are
// in rope diameters, y up, z towards you. Used by ./sjorstanden.mjs.
import { A, GR, R, cos, glad, hypot, klem, mastworp, meng, mengP, opBeide, opStaand, reeks, sin } from './sjorleggen.mjs';

/** A platte knoop, from the animation of that knot: the end from the left and the end from the right; s along the
 *  ropes, t across, n towards you. */
const PLAT = [[[-3.34,-1.33,0.31],[-2.74,-1.21,0.27],[-2.15,-1.05,0.23],[-1.57,-0.85,0.18],[-0.99,-0.66,0.08],[-0.49,-0.7,-0.26],[-0.07,-1.07,-0.5],[0.35,-1.49,-0.36],[0.76,-1.64,0.06],[1.07,-1.44,0.54],[1.26,-0.94,0.83],[1.3,-0.33,0.86],[1.3,0.28,0.86],[1.21,0.87,0.74],[0.97,1.26,0.34],[0.6,1.32,-0.13],[0.18,1.03,-0.46],[-0.25,0.6,-0.44],[-0.67,0.34,-0.1],[-1.23,0.41,0.15],[-1.81,0.57,0.22],[-2.41,0.7,0.28],[-3.02,0.79,0.33],[-3.63,0.84,0.38],[-4.24,0.86,0.42]],[[3.57,-1.37,-0.32],[2.97,-1.26,-0.29],[2.37,-1.11,-0.24],[1.79,-0.94,-0.2],[1.21,-0.73,-0.15],[0.66,-0.65,0.09],[0.23,-0.88,0.44],[-0.2,-1.32,0.47],[-0.61,-1.62,0.14],[-0.98,-1.57,-0.34],[-1.22,-1.19,-0.74],[-1.32,-0.6,-0.86],[-1.33,0.01,-0.85],[-1.31,0.62,-0.82],[-1.13,1.12,-0.54],[-0.81,1.34,-0.07],[-0.4,1.19,0.35],[0.03,0.79,0.5],[0.45,0.41,0.28],[0.94,0.35,-0.08],[1.52,0.5,-0.19],[2.12,0.65,-0.25],[2.72,0.75,-0.3],[3.33,0.82,-0.35],[3.94,0.86,-0.4]]];
/** The two ends of it at o, with the directions s, t and n. */
const knoopOp = (o, s, t, n) => PLAT.map((p) => p.map((q) => o.map((v, c) => v + q[0] * s[c] + q[1] * t[c] + q[2] * n[c])));
const bult = (t, m, b) => glad(1 - Math.abs(t - m) / b);

function steiger() {
  const op = opBeide(R + 0.02); const N = 3; const m = mastworp(op, 0, -1, 1); const half = Math.round(m.length / 2);
  // the two ends go round in opposite directions, each over the other where it starts across the front
  const over = (t) => A + 0.95 * bult(t, 0.25, 0.3); const uit = reeks(0, N - 1, N - 1, (i) => i);
  const a2 = [m.slice(half - 1), ...uit.map((n) => [...reeks(60, 300, 26, (g) => op(g, 2 * n + 1)), ...(n < N - 1 ? reeks(300, 420, 16, (g, t) => op(g, 2 * n + 1 + 2 * t, over(t))).slice(1) : [])])];
  const a1 = [m.slice(0, half).reverse(), ...uit.map((n) => [
    ...(n ? [] : reeks(300, 60, 26, (g, t) => op(g, -2 + 4 * glad(t * 1.15), A + 0.9 * bult(t, 0.5, 0.75)))),
    ...reeks(60, -60, 16, (g, t) => op(g, 2 * n + 2 + 2 * t, over(t))), ...reeks(300, 60, 26, (g) => op(g, 2 * n + 4))])];
  // the platte knoop in front on the right pole
  const g = 38 * GR; const [L, Q] = knoopOp([R + (A + 1.05) * sin(g), 2 * N + 4, (A + 1.05) * cos(g)], [cos(g), 0, -sin(g)], [0, 1, 0], [sin(g), 0, cos(g)]);
  a2.push([...reeks(300, 345, 5, (h, t) => op(h, 2 * N - 1 + 1.6 * t, A + 0.4 * t)), ...L]); a1.push([...reeks(60, 52, 2, (h) => op(h, 2 * N + 2.3, A)), ...Q]);
  return { palen: [-R, R].map((x) => ({ p: [x, 0, 0], v: [0, 1, 0], r: R })), arm1: a1, arm2: a2, start: [0.2, 0.2],
    plan: [[[1, 1]], uit.flatMap((n) => [[n + 1, n + 2], [n + 2, n + 2]]), [[N + 2, N + 2]], []], houd: 0.03 };
}

const ZB = 2 * R; const opPaal = opStaand(0); const opBalk = (g, x, r = A) => [x, r * sin(g * GR), ZB + r * cos(g * GR)];
/** Round between two poles in the ring with half axes a and b, from angle g0 to g1 (0 right, 90 on top), turned \`per\` ropes wider each time round. */
const ring = (g0, g1, [a, b], van, e, z) => reeks(g0, g1, Math.ceil(Math.abs(g1 - g0) / 5), (g) => { const u = van + Math.abs(g - g0) / 360; const [c, s] = [cos(g * GR), sin(g * GR)]; const r = 1 / (Math.abs(c) ** e + Math.abs(s) ** e) ** (1 / e); return [(a + u) * r * c, (b + u) * r * s, z(((g % 360) + 360) % 360)]; });

function japanse() {
  // both ends side by side: lane j on the balk and behind the staande paal, from the inside out
  const B = (j) => A + 0.1 + j; const Y = (j) => A + 0.1 + j; const RO = A;
  const op = (j, schuin) => [...(schuin ? reeks(0, 1, 16, (t) => { const g = meng(-75, 80, t); return opBalk(g, meng(-A - 0.2, B(j), glad(t)), A); }) : reeks(-90, 90, 18, (g) => opBalk(g, B(j)))),
    ...reeks(90, 270, 18, (g) => opPaal(g, Y(j))), ...reeks(90, -90, 18, (g) => opBalk(g, -B(j)))];
  const onder = (j) => reeks(270, 90, 18, (g) => opPaal(g, -Y(j), RO));
  const a2 = [[opPaal(180, -Y(0)), ...reeks(170, 90, 8, (g) => opPaal(g, -Y(0)))], op(1), [...onder(2), ...op(3)]];
  const a1 = [[opPaal(180, -Y(0)), ...reeks(190, 270, 8, (g) => opPaal(g, -Y(0)))], op(0, true), [...onder(1), ...op(2)]];
  const diep = [ZB - A, R, A, R, ZB - A, R, A, R]; const z = (g) => { const q = g / 45; const i = Math.floor(q); return meng(diep[i % 8], diep[(i + 1) % 8], glad(q - i)); };
  const W = [A + 3.9, A + 3.6]; const top = W[1] + 1.6;
  const [L, Q] = knoopOp([0, top + 1.5, A + 0.95], [1, 0, 0], [0, 1, 0], [0, 0, 1]);
  a2.push(ring(225, 435, W, 0, 3.4, z), Q); a1.push(ring(225, 100, W, 1, 3.4, z).slice(0, -1), ring(100, -255, W, 1.35, 3.4, z), L);
  return { palen: [{ p: [0, 0, 0], v: [0, 1, 0], r: R }, { p: [0, 0, ZB], v: [1, 0, 0], r: R }], arm1: a1, arm2: a2, start: [0.2, 0.2], slagen: [3, 3],
    // first one end over the balk to the right, from there both together
    plan: [[[1, 1]], [[1.38, 1], [2, 2], [3, 3]], [[5, 4, 1]], [[6, 5, 1]]], houd: 0.02 };
}

function filipijnse() {
  const schuin = 31 * GR; const [vx, vy] = [cos(schuin), sin(schuin)]; const voor = { p: [0, 0, ZB], v: [vx, vy, 0], r: R }; const achter = { p: [0, 0, 0], v: [vx, -vy, 0], r: R };
  const rond = (g, e) => { const [s, c] = [sin(g * GR), cos(g * GR)]; const r = 1 / (Math.abs(s) ** e + Math.abs(c) ** e) ** (1 / e); return [s * r, c * r]; };
  const V = (g, x, uit = 0) => { const [s, c] = rond(g, 4); return [x, (3.7 + 0.6 * Math.abs(x) + uit) * s, R + (R + A + uit) * c]; };
  const B = (g, y, uit = 1) => { const [s, c] = rond(g, 4); return [(5.7 + 1.6 * Math.abs(y) + uit * 0.4) * s, y, R + (R + A + uit) * c]; };
  const F = (g, x, uit = 0) => [x, x * (vy / vx) + ((A + uit) * sin(g * GR)) / vx, ZB + (A + uit) * cos(g * GR)];
  const xm = -2.1;
  /** One side (k: -1 or 1) of the loop: from the middle on top of it, down, round both poles, through the loop and back up over it. */
  const begin = (k) => [...[[42, 0, 1.15], [40, 0.6, 1.1], [32, 1.35, 0.7], [18, 1.5, 0.1]].map(([g, x, uit]) => F(g, xm + k * x, uit)), ...reeks(0, -72, 14, (g, t) => F(g, xm + k * meng(1.5, 0.9, t))), F(-84, xm + k * 0.7), ...reeks(-110, -255, 30, (g) => V(g, xm + k * 0.52)),
    ...reeks(84, 40, 8, (g) => F(g, xm + k * 0.52)), ...[[28, 0.35], [22, 1.1], [26, 1.9], [36, 2.2], [48, 2.2], [62, 1.8], [76, 1.1], [88, 0.4]].map(([g, uit], i) => F(g, xm + k * 0.52 + 0.22 * i, uit))];
  const vs = (k) => { const x0 = xm + 1.7 + k * 0.5; const x1 = x0 + 1.15; return [...reeks(105, 180, 8, (g) => V(g, x0)), ...reeks(180, 540, 60, (g, t) => V(g, meng(x0, x1, glad(t / 0.3)))).slice(1)]; };
  const bs = (k) => [0, 1].map((i) => reeks(180, -180, 60, (g, t) => B(g, meng(2 * (i - 1) - 0.5 + k * 0.5 + (i ? 0 : 1.5), 2 * i - 1 + k * 0.5, glad(t / 0.2)))).slice(i ? 1 : 4));
  const hoek = [31, 149, 211, 329]; const diep = [ZB - A, A, ZB - A, A];
  const z = (g) => { const h = ((g - 31) % 360 + 360) % 360 + 31; let i = hoek.findLastIndex((v) => v <= h); const [a, b] = [hoek[i], i === 3 ? 391 : hoek[i + 1]]; return meng(diep[i], diep[(i + 1) % 4], glad((h - a) / (b - a))); };
  const W = [7.2, 6]; const [L, Q] = knoopOp([0, W[1] + 1.4 + 1.5, R], [1, 0, 0], [0, 1, 0], [0, 0, 1]);
  const [a1, a2] = [-1, 1].map((k) => [begin(k), vs(k), ...bs(k)]);
  a2.push(ring(180, 435, W, 0, 2.4, z), Q); a1.push(ring(180, 100, W, 1, 2.4, z).slice(0, -1), ring(100, -255, W, 1.2, 2.4, z), L);
  return { palen: [achter, voor], arm1: a1, arm2: a2, start: [0.12, 0.12], slagen: [4, 4], plan: [[[1, 1]], [[2, 2], [3, 3], [4, 4]], [[6, 5, 1]], [[7, 6, 1]]], houd: 0.012, vast: 0.05, ruim: 1.15 };
}

/** Four poles that stand in a square, seen from above: X right, Y away from you. */
function polypedestra() {
  const d = 6.2; const e = d - A; const N = 3; const HOOG = 2;
  const plek = [[d, d], [d, -d], [-d, -d], [-d, d]]; const op = (k) => { const [x, y] = plek[k]; return (g, h, r = A) => [x + r * cos(g * GR), h, -(y + r * sin(g * GR))]; };
  /** Round pole k (0 to 3, each a quarter turn further), counterclockwise, from local angle a to b: 270 is where the rope comes in, 540 where it goes on. */
  const om = (k, a, b, h0, h1) => reeks(a, b, Math.ceil(Math.abs(b - a) / 9), (g, t) => op(k)(g - 90 * k, meng(h0, h1, glad(t))));
  // the first pole with the mastworp under the slagen; front is where g = 0
  const m = mastworp((g, h, r = A) => op(0)(g - 90, h, r), -1.6, -2.6, 1);
  const eerst = [...reeks(3.5, 0, 7, (s) => { const u = m[2]; return [u[0] - 0.95 * s, u[1] - 0.25 * s, u[2] + 0.15 * s]; }), ...m.slice(3), ...reeks(60 + 90 - 180, 180, 16, (g, t) => op(0)(g, meng(-0.6, 0, t))).slice(1)];
  const rondes = reeks(0, N - 1, N - 1, (n) => [1, 2, 3, 0].flatMap((k, i) => om(k, 270, 540, HOOG * n + (i % 2), HOOG * n + (i < 3 ? 1 - (i % 2) : 2))));
  /** The woelslagen at pole k: round the crossing of the ropes, from the pole to the middle (or back). */
  const mid = HOOG * (N - 1) / 2 + 0.6; const hv = HOOG * (N - 1) / 2 + 1.6;
  const woel = (k, D0, D1, p0, p1, op = 0) => { const [x, y] = plek[k]; const u = [-x, -y].map((v) => v / hypot(x, y)); const w = [-u[1], u[0]];
    return reeks(p0, p1, Math.ceil(Math.abs(p1 - p0) / 9), (g, t) => { const D = meng(D0, D1, t); const b = Math.abs(D - A * Math.SQRT2) * 0.9 + 1.05; const [c, s] = [cos(g * GR), sin(g * GR)]; const r = 1 / (Math.abs(c) ** 4 + Math.abs(s) ** 4) ** 0.25;
      return [x + u[0] * D + w[0] * b * r * c, mid + op / 2 + (hv + op / 2) * r * s, -(y + u[1] * D + w[1] * b * r * c)]; }); };
  const T = mid + hv; /* three woelslagen at every pole */ const W3 = -1000; const [D0, D1] = [3.4, 5.5]; const delen = [eerst, ...rondes];
  delen.push(woel(0, D0, D1, 0, W3)); // the extra slag lies on top of the bundle, so the woelslagen there go over that one too (op: how much higher)
  for (const k of [1, 2]) delen.push([...om(k, 280, 545, T - 0.1, T - 0.8), ...woel(k, D0, D1, 0, W3, 1.05)]);
  const g0 = -45 + 90; const op3 = (g, h, r = A) => op(3)(g - 90, h, r);
  delen.push([...woel(3, D1, D0, 100, -900), ...reeks(g0 + 10, 300, 24, (g, t) => op3(g, meng(T - 0.4, T + 0.6, glad(t))))]);
  delen.push([...mastworp(op3, T + 2.6, T + 1.6, 1), ...[1, 2, 3, 4].map((s) => { const q = op3(60 + 5 * s, T + 3.6); return [q[0] + 0.55 * s, q[1] + 0.12 * s, q[2] - 0.5 * s]; })]);
  const begin = delen[0]; const half = 14;
  return { palen: [3, 0, 2, 1].map((k) => ({ p: [plek[k][0], 0, -plek[k][1]], v: [0, 1, 0], r: R, l: [-160, k === 3 ? 11 : 8.5] })), arm1: [begin.slice(0, half).reverse()], arm2: [begin.slice(half - 1), ...delen.slice(1)], start: [1, 0.05],
    plan: [[[1, 1]], [[1, 2]], [[1, 3], [1, 4]], [[1, 5, 0.25], [1, 6, 0.5], [1, 7, 0.75], [1, 8, 1]], [[1, 9, 1]]], puur: true, houd: 0.03 };
}

/** Two pickets some way apart: a band of slagen round both, and the rope slung round that band. */
function slinger() {
  const D = 10; const r = 2; const a = r + 0.5; const [yr, yl] = [3.2, -3.2]; const schuin = (x) => meng(yl, yr, (x + D) / (2 * D)); const RE = opStaand(D); const LI = opStaand(-D); const P = [{ p: [-D, 0, 0], v: [0, 1, 0], r, l: [-40, 9] }, { p: [D, 0, 0], v: [0, 1, 0], r, l: [-40, 9] }];
  // the timmersteek on the right picket: the end is twisted round its own turn; the rope leaves its eye straight to the left
  const F = (g, x, uit = 0) => RE(-g, yr - 3.2 - x, a + uit);
  const draai = reeks(-120, 0, 70, (g, t) => { const w = 1080 * (t - 1) * GR; const q = F(g, 0, 1 + 1.02 * sin(w)); return [q[0], q[1] + 1.02 * cos(w), q[2]]; });
  const oog = [[14, 1.1, 0.9], [27, 1, 1], [37, 0.6, 1.05], [42, 0, 1.1], [37, -0.6, 1.05], [27, -1, 1], [14, -0.8, 0.9], [2, -0.3, 1]].map((q) => F(...q));
  const terug = [[24, 0, 0.35], [20, 0, 1.05], [24, 0, 1.75], [33, 0, 2.05], [43, 0, 2.1]].map((q) => F(...q));
  const tim = [...draai, ...oog, ...reeks(-6, -120, 26, (g) => F(g, 0, 1)), ...reeks(-130, -326, 34, (g) => F(g, 0, 0)), ...terug];
  /** Round both pickets, one time: in front to the left one, behind back again, and round the right one. `s`: how far the band is pinched. */
  const band = (i, s) => { const y = (x, k) => schuin(x) + i - 1 + k; const recht = (van, naar, kant, k) => reeks(van, naar, 34, (x) => { const m = s * glad((D - r - Math.abs(x)) / 5.5); return [x, y(x, k), kant * meng(a, 0.52, m)]; });
    // the first time it comes out of the timmersteek, which lies lower and further to the front
    const uit = recht(D, -D, 1, 0).filter((q) => i || q[0] < D - 4.4).map(([x, py, z]) => { const w = i ? 0 : 1 - glad((D - 3 - x) / 3.5); return [x, meng(py, yr - 3.2, w), meng(z, 3.3, w)]; });
    return [...uit, ...reeks(0, -180, 16, (g) => LI(g, yl + i - 1, a)).slice(1, -1), ...recht(-D, D, -1, 0), ...reeks(180, 0, 16, (g, t) => RE(g, yr + i - 1 + glad(t), a)).slice(1, i < 2 ? -1 : 17)]; };
  const N = 7; const [X0, X1] = [4.8, -6.4];
  const om = (s) => { const uit = reeks(50, -360 * N + 150, N * 30, (g, t) => { const x = meng(X0, X1, t); const m = glad((D - r - Math.abs(x)) / 5.5); const los = 1.1 * (1 - s); const hz = meng(a, 0.52, m * s) + 1.02 + los * 0.3; const hy = 2.05 + los; const [c, z] = [sin(g * GR), cos(g * GR)]; const q = 1 / (Math.abs(c) ** 3 + Math.abs(z) ** 3) ** (1 / 3); return [x, schuin(x) + hy * c * q, hz * z * q]; });
    return [[D - 1.2, yr + 1.95, a], ...uit]; };
  const mw = mastworp((g, y, u = a) => LI(-g, y, u === A ? a : u - A + a), yl + 4.3, yl + 3.3, 1);
  const slot = [...reeks(190, 290, 8, (g, t) => LI(-g + 360, yl + 2.1 + 0.3 * t, a)), ...mw.slice(1)];
  const vorm = (s) => [tim, ...[0, 1, 2].map((i) => band(i, s)), om(s), slot];
  const v = vorm(1); return { palen: P, arm1: [tim.slice(0, 66).reverse()], arm2: [tim.slice(65), ...v.slice(1)], los: { arm1: [tim.slice(0, 66).reverse()], arm2: [tim.slice(65), ...vorm(0).slice(1)] }, start: [0.1, 0.4],
    plan: [[[1, 0.4], [1, 1]], [[1, 2], [1, 3], [1, 4]], [[1, 5, 1]], [[1, 6, 1]]], houd: 0.05, keer: 120 };
}

/** A floor on its ligger, clamped by the opsluitrib: the loop round both is twisted with a stick. */
export const WOEL = { rib: 1.8, vloer: 1.6, stok: 0.75 };
function woel() {
  const rl = R; const { rib: rr, vloer: rv, stok } = WOEL; const al = rl + 0.5; const ar = rr + 0.5; const yr = rl + 2 * rv + rr;
  const palen = [{ p: [0, 0, 0], v: [1, 0, 0], r: rl }, ...[-8.1, -2.7, 2.7, 8.1].map((x) => ({ p: [x, rl + rv, 0], v: [0, 0, 1], r: rv, l: [-13, 13] })), { p: [0, yr, 0], v: [1, 0, 0], r: rr }];
  const onder = (g, x, r = al) => [x, -r * cos(g * GR), r * sin(g * GR)];   // round the ligger: 0 below, 90 in front
  const y0 = yr + ar; const RO = 0.72;
  /** Over the top of the loop, at x (-0.5 or 0.5), when the stick has turned `th` degrees and lies `H` above the rib. */
  const boven = (x, th, H) => { const w = glad(th / 200); const ys = y0 + H;
    const been = (u, kant) => { const y = meng(yr, ys, u); const v = klem((y - y0 + 0.3) / (ys - y0 + 0.3)); const vrij = y < y0 ? Math.sqrt(Math.max(0, ar * ar - (y - yr) ** 2)) : 0; const slank = meng(meng(ar, 1.2, u), meng(RO, 1.25, glad((v - 0.72) / 0.28)), w * glad(v * 4 + 0.15)); const z = Math.max(vrij, slank); const g = th * v * GR; return [x * cos(g) + kant * z * sin(g), y, -x * sin(g) + kant * z * cos(g)]; };
    const g = th * GR; const top = reeks(0, 180, 12, (q) => { const z = 1.25 * cos(q * GR); return [x * cos(g) + z * sin(g), ys + 1.25 * sin(q * GR), -x * sin(g) + z * cos(g)]; });
    return [...reeks(0, 1, 40, (u) => been(u, 1)).slice(0, -1), ...top, ...reeks(1, 0, 40, (u) => been(u, -1)).slice(1)]; };
  // the platte knoop, on the ligger low in front
  const g = 42; const n = [0, -cos(g * GR), sin(g * GR)]; const s = [0, sin(g * GR), cos(g * GR)]; const [L, Q] = knoopOp(n.map((v) => v * (al + 1)), s, [1, 0, 0], n);
  const vorm = (th, H) => ({ arm1: [[onder(-60, 0.6), onder(-45, 0.35, al + 0.7), onder(-25, -0.2, al + 1.05), onder(-5, -0.6, al + 1.15)], L.slice(3)], arm2: [[onder(-60, 0.6), ...reeks(-75, -90, 3, (q) => onder(q, 0.45)), ...boven(0.5, th, H).reverse(), ...reeks(90, -90, 20, (q, t) => onder(q, meng(0.5, -0.5, glad(t)))), ...boven(-0.5, th, H).reverse()], [onder(92, -0.6), onder(84, -0.75, al + 0.1), ...Q.slice(3)]] });
  return { palen, vorm, start: [1, 0.02], plan: [[[1, 1]], [[2, 2]], [], [], []], TH: 360, H: 1.2, stok, y0 };
}

export const TWEE = { steigersjorring: steiger, 'japanse-kruissjorring': japanse, 'filipijnse-diagonaalsjorring': filipijnse, polypedestrasjorring: polypedestra, slingersjorring: slinger, woelsjorring: woel };
