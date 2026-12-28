// The plattingen, step by step, for ./knooplegger.js (see ./knoopvormen.js for what a step is). Every strand is one path
// from where it is fast to its tip: first what has been plaited, then the part being laid, then the loose end. The tip
// leads (`houd: 'tip'`) and the strand comes in after it from out of view, as if there is always enough of it;
// `groeit` keeps the lay of the rope in its place meanwhile. Lengths in rope diameters, y up, z towards you.
import { kromme } from './knoopsim.js';

const { PI, cos, sin } = Math;
const meng = (a, b, f) => a + (b - a) * f;
const glad = (x) => x * x * (3 - 2 * x);
const klem = (x) => Math.min(1, Math.max(0, x));
const deel = (f, van, tot) => glad(klem((f - van) / (tot - van)));
const mengP = (p, q, f) => p.map((v, i) => v.map((x, c) => meng(x, q[i][c], f)));
const pad = (p) => ({ p, anker: p.length - 1 });
const stap = (vorm) => ({ houd: 'tip', recht: true, vorm });

// ---- boerenplatting: in turn the right and the left strand goes over the middle one ----
// Seen along the plait each strand swings from side to side; a sixth of a swing is one strand over the middle. The loose
// ends stand in the same order as the strands where the plait has got to, only wider apart, so nothing changes sides.
/** `u`: how many times a strand has gone over the middle; `vast`: up to where the plait has been pulled tight; `ruk` 0..1: the hands
 *  pull the ends apart. */
const boeren = (u, vast, ruk = 0, y0 = 6.2) => {
  const los = (v) => glad(klem(v - vast)); const lager = [0];      // how far down the plait has got, per quarter of a crossing
  for (let v = 0.25; v <= u + 0.3; v += 0.25) lager.push(lager.at(-1) + 0.25 * meng(1.04, 1.5, los(v - 0.125)));
  const diepte = (v) => { const i = Math.min(lager.length - 2, Math.floor(v * 4)); return meng(lager[i], lager[i + 1], v * 4 - i); };
  const strengen = [0, 1, 2].map((i) => {
    const plek = (v, w = 1, d = 1, vrij = 0) => { const h = ((v + 1 + 2 * (i - 1)) * PI) / 3 - PI / 3; const l = los(v); const breed = meng(meng(0.98, 1.4, l), 2 + 0.7 * ruk, vrij); const diep = meng(0.64, 0.66, l); return [breed * w * sin(h), -diep * d * sin(2 * h)]; };
    const p = [[(i - 1) * 1.02, y0 + 14, 0], [(i - 1) * 1.02, y0 + 5, 0], [(i - 1) * 1.02, y0 + 1.6, 0]].map(([x, y, z]) => { const [a] = plek(0); return [Math.sign(a) * 1.02 * (Math.abs(a) > 0.1 ? 1 : 0), y, z]; });
    // the row of points stays the same from shape to shape: one every quarter of a crossing
    for (let v = 0; v < u - 0.12; v += 0.25) { const [x, z] = plek(v); p.push([x, y0 - diepte(v), z]); }
    const y = y0 - diepte(u);
    for (const [d, w, dz] of [[0, 1, 1], [0.7, 1.12, 1.2], [1.6, 1.45, 1.4], [3.4, 2.2, 1.8], [6.4, 2.9, 1.7], [Math.max(9.4, 15.5 - 0.42 * u), 3.2, 1.5]]) { const [x, z] = plek(u, w, dz, klem(d / 3.4)); p.push([x, y - d, z]); }
    return pad(p);
  });
  // the thread that holds them together at the top
  const draad = (y) => pad(Array.from({ length: 17 }, (_, i) => { const h = (i * PI) / 8 - PI / 2; const c = cos(h); return [Math.sign(c) * Math.abs(c) ** 0.6 * 1.85, y, 0.82 * sin(h)]; }));
  return [...strengen, draad(y0 + 1.3), draad(y0 + 1.85)];
};
/** Crossing after crossing from `van` to `tot`: lay a strand over the middle, and pull that crossing tight before the next. */
const slagen = (van, tot, f) => {
  const v = van + (tot - van) * f; const i = Math.min(tot - 1, Math.floor(v)); const g = v - i;
  return boeren(i + deel(g, 0, 0.55), i + deel(g, 0.58, 0.92), deel(g, 0.55, 0.72) * (1 - deel(g, 0.84, 1)));
};

// ---- bootsmansplatting and spiraalplatting: half knots round a pole ----
// One half knot, laid from the left; [x, y, z] from where the cords hang. `V`: the cord that goes in front of the pole to
// the other side, `A`: the other one, over the end of the first, behind the pole and up through its loop. HANG: before
// they are laid; OPEN: laid; VAST: pulled tight, where the one is the other turned half round the pole.
const POOL = 1.1;
const V_HANG = [0, 0.8, 1.6, 2.5, 3.4, 4.3, 5.2, 6.2, 7.2, 8.2, 9.2, 10.2, 11.3, 12.5].map((d) => { const g = glad(klem(d / 5)); return [-2.6 - 0.25 * g, -d, meng(-0.5, 0.7, g)]; });
const V_OPEN = [[-2.6, 0, -0.5], [-3.6, -1, -0.1], [-4, -2.3, 0.2], [-3.3, -3.6, 0.7], [-1.7, -4.2, 1.5], [0, -4.3, 1.75], [1.6, -4.3, 1.5], [3.1, -4.4, 0.8], [4.6, -4.9, 0.2], [5.5, -5.9, 0], [5.8, -7.2, 0], [5.9, -8.6, 0], [5.9, -10, 0], [5.9, -11.6, 0]];
// pulled tight; found by laying many half knots against each other until they just touch. The second is for the spiral,
// where each half knot is turned a little further round the pole.
const PITCH = 1.43; const PITCH_S = 1.7; const HOEK_S = 0.49;
const V_VAST = [[-2.92, 0.26, -0.98], [-2.98, -0.38, -0.74], [-2.78, -0.73, -0.42], [-2.27, -1.34, 0.26], [-1.29, -1.3, 1.07], [0, -1.12, 1.59], [1.18, -0.95, 1.07], [1.59, -0.72, 0.1], [1.89, -0.43, -0.5], [2.45, -0.57, -0.86]];
const S_VAST = [[-2.72, 0.23, -0.52], [-2.71, -0.55, -0.5], [-2.59, -1.08, -0.4], [-2.09, -1.55, 0.03], [-1.14, -1.26, 1.12], [-0.05, -1.07, 1.59], [1.08, -0.89, 1.17], [1.64, -0.71, 0.26], [2.08, -0.56, -0.27], [2.52, -0.93, -0.68]];
const dicht = (vast, pitch) => [...vast, [2.7, -2.6, -0.4], [2.8, -5.2, 0.1], [2.85, -8.6, 0.3], [2.85, -12.5 - pitch, 0.3]];
const omkeer = (p) => p.map(([x, y, z]) => [-x, y, -z]);
const A_OPEN = [[2.6, 0, 0.6], [2.9, -1.6, 1.7], [3, -4.1, 2.9], [2.4, -6, 1], [1.4, -6.1, -1.2], [0, -5.3, -1.95], [-1.6, -3.7, -1.5], [-2.5, -2.4, 0.2], [-3.8, -1.7, 1.7], [-5.2, -2.2, 1.1], [-6, -3.8, 0.5], [-6.2, -5.6, 0.2], [-6.3, -7.2, 0], [-6.3, -9, 0]];
const draai = ([x, y, z], g) => [x * cos(g) + z * sin(g), y, z * cos(g) - x * sin(g)];

// the way of its tip once it is taken up: from below the pole's right side, behind it, and out through the loop
const WEG = kromme(A_OPEN).slice(3 * 24); const WEG_S = [0]; for (let i = 1; i < WEG.length; i++) WEG_S.push(WEG_S[i - 1] + Math.hypot(...WEG[i].map((v, c) => v - WEG[i - 1][c])));
/** The cord at the back while its tip is taken up and led along that way (`b` 0..1): the rest of it hangs in a bight.
 *  `a`: how far it has come forward to let the other one pass behind it. */
const achterlangs = (a, b) => {
  const op1 = glad(klem(a * 1.8));
  const [y1, y2] = [4.1, 6]; const heel = WEG_S.at(-1); const l0 = 12.5 - y1; const s = meng(y2 - 12.5, heel, b); const l = meng(l0, heel + 0.6, b);
  const D = b > 0 ? (l + y1 + y2 - s) / 2 : 12.5; const top = Math.min(D, y2 - s);      // how deep the bight hangs; how high the tip is
  const p = [A_OPEN[0], A_OPEN[1], A_OPEN[2]];
  if (D > y2 + 0.15) {
    for (const f of [0.33, 0.66, 1]) { const y = meng(y1, D - 0.9, f); if (y > y1 + 0.5) p.push([3.1, -y, 2.9 - 0.4 * f]); }
    const op = D - top; p.push([meng(2.9, 2.5, klem(op)), -D, 2]); const x2 = meng(2.7, 2.05, klem(op / 1.6));
    for (const h of [0.9, 1.9, 3.2, 4.8, 6.6, 8.6]) if (h < op - 0.3 && D - h > y2 + 0.4) p.push([x2, -D + h, 1.2]);
    if (s <= 0 && op > 0.05) p.push([x2, -top, meng(2, 1.15, klem(op / 1.6))]);
  }
  if (s > 0) { for (let i = 0; i < WEG.length && WEG_S[i] < s - 0.2; i += 12) p.push(WEG[i]); const j = WEG_S.findIndex((v) => v >= s - 1e-6); p.push(WEG[j < 0 ? WEG.length - 1 : j]); }
  return p.map(([x, y, z]) => [meng(2.6 + 0.25 * klem(-y / 5), x, op1), y, meng(0.6 * klem(1 + y / 5), z, op1)]);
};

/** `n` half knots pulled tight, and the next one: `a` the one cord laid across in front, `b` the other behind and through,
 *  `t` pulled tight. `spiraal`: always from the left. `kijk`: 1 looks at the whole platting instead of the work. */
export const halve = ({ n = 0, a = 0, b = 0, t = 0, spiraal = false, kijk = 0 }) => {
  const pitch = spiraal ? PITCH_S : PITCH; const vast = spiraal ? S_VAST : V_VAST; const hoek = spiraal ? HOEK_S : 0;
  const werk = n + t; const y0 = meng(3.8, 1.5, kijk) + werk * pitch * (1 - 0.5 * kijk);
  const paden = [[], []];
  for (let j = 0; j <= n; j++) {
    const spiegel = !spiraal && j % 2 ? -1 : 1; const voor = spiraal ? j % 2 : 0; const g = (j - werk) * hoek;
    const zet = (p) => p.map(([x, y, z]) => { const [u, v, w] = draai([spiegel * x, y, z], g); return [u, v + y0 - j * pitch, w]; });
    if (j === 0) for (const [k, s] of [[voor, -1], [1 - voor, 1]]) paden[k].push(...zet([[s * 1.8, 40, 0], [s * 1.8, 12, 0], [s * 1.9, 3.2, 0], [s * 2.3, 1.6, 0.4 * s]]));
    if (j < n) { paden[voor].push(...zet(vast)); paden[1 - voor].push(...zet(omkeer(vast))); continue; }
    const over = mengP(V_HANG, V_OPEN, a).map(([x, y, z], i) => [x, y, z + 1.3 * sin(PI * a) * klem(i / 5) * (Math.abs(x) < 3 ? 1 : 0.4)]);
    paden[voor].push(...zet(t ? mengP(V_OPEN, dicht(vast, pitch), t) : over)); paden[1 - voor].push(...zet(t ? mengP(A_OPEN, omkeer(dicht(vast, pitch)), t) : achterlangs(a, b)));
  }
  return paden.map((p) => pad(p.map(([x, y, z]) => [y, -x, z])));       // the pole lies along x and is turned upright when drawn
};
/** Half knots `van` to `tot`, each laid in the same three moves. */
const opRij = (van, tot, spiraal) => (f) => { const v = Math.min(tot - 1e-6, van + (tot - van) * f); const n = Math.floor(v); const r = v - n; return halve({ n, a: deel(r, 0, 0.26), b: klem((r - 0.24) / 0.46), t: deel(r, 0.72, 1), spiraal }); };

// ---- kroonplatting: a crown of four strands on top of the one before ----
// A strand in [r, degrees, y] round the middle, from where it comes up at the outside: up, over the end of the strand before
// it, across the top past the next strand, and out again under that one.
const LAAG = 1.9; const DRAAI = 120;           // the shape found in the same way as the half knots
const K_VAST = [[2.08, -1, -0.58], [2.02, -3.4, 0.32], [1.45, 4, 0.98], [0.99, 28, 0.96], [0.85, 56.5, 0.58], [0.99, 89, 0.11], [1.55, 115.3, 0.15]];
// the same for crowns that go round one way and the other in turn: the platting stays square
const LAAG_W = 1.84; const K_WISSEL = [[2.22, -7.2, -0.69], [2.12, -10.6, 0.31], [1.43, -3.1, 0.8], [0.88, 24.9, 0.63], [0.91, 56.7, 0.07], [1.19, 84.3, -0.19], [1.68, 109.1, -0.01]];
const K_STAART = [[2.8, 120, -0.1], [4.4, 120, -0.6], [6.6, 120, -1.1]];
const K_UIT = [[2.08, -1, -0.58], [2.4, 0, -0.45], [2.8, 0, -0.4], [3.3, 0, -0.45], [3.9, 0, -0.55], [4.6, 0, -0.65], [5.3, 0, -0.8], [6, 0, -0.95], [6.7, 0, -1.1], [7.4, 0, -1.3]];
const RUIM = 1.15;
/** The line through the points `q`, in round bends: averaged over `breed` along the rope, but less near its two ends. */
const rond = (q, breed) => {
  const fijn = [];                             // a spline through the points, then points at equal distances
  for (let i = 0; i < q.length - 1; i++) {
    const [a, b, c, d] = [q[Math.max(0, i - 1)], q[i], q[i + 1], q[Math.min(q.length - 1, i + 2)]];
    for (let m = 0; m < 12; m++) { const u = m / 12; fijn.push(b.map((x, e) => x + 0.5 * u * (c[e] - a[e] + u * (2 * a[e] - 5 * x + 4 * c[e] - d[e] + u * (3 * (x - c[e]) + d[e] - a[e]))))); }
  }
  fijn.push(q.at(-1)); const ver = [0]; for (let i = 1; i < fijn.length; i++) ver.push(ver.at(-1) + Math.hypot(...fijn[i].map((x, e) => x - fijn[i - 1][e])));
  const stuk = ver.at(-1) / 60; let j = 0;
  const lijn = Array.from({ length: 61 }, (_, i) => { while (j < fijn.length - 2 && ver[j + 1] < i * stuk) j++; const u = klem((i * stuk - ver[j]) / (ver[j + 1] - ver[j] || 1)); return fijn[j].map((x, e) => meng(x, fijn[j + 1][e], u)); });
  return lijn.map((punt, i) => {
    const s = Math.min(breed, (Math.min(i, 60 - i) * stuk) / 2) / stuk; if (s < 0.05) return punt;
    const n = Math.min(i, 60 - i, Math.ceil(3 * s)); let som = 0; const uit = [0, 0, 0];
    for (let m = -n; m <= n; m++) { const g = Math.exp(-(m * m) / (2 * s * s)); som += g; lijn[i + m].forEach((x, e) => { uit[e] += g * x; }); }
    return uit.map((x) => x / som);
  }).filter((_, i) => i % 2 === 0);
};
/** `n` crowns done; `k`: how many strands of the next are laid (3.4: the fourth on its way); `t`: that one pulled tight.
 *  `wissel`: every second crown goes round the other way, and its strands are laid in the other order. */
export const kroon = ({ n = 0, k = 0, t = 0, kijk = 0, wissel = false }) => {
  const [hoogte, vast] = wissel ? [LAAG_W, K_WISSEL] : [LAAG, K_VAST]; const om = (j) => wissel && j % 2 === 1;
  const y0 = meng(0, 0.3, kijk) - (n + t) * hoogte * (1 - 0.5 * kijk);
  /** From round the middle to the picture. */
  const zien = ([x, y, z]) => { const h = -0.5 * kijk; return [x, y * cos(h) - z * sin(h), y * sin(h) + z * cos(h)]; };
  // the thread that holds the strands together below the first crown: from strand to strand, round the outside
  const draad = (y) => pad(Array.from({ length: 33 }, (_, m) => {
    const g = (m * 360) / 32; const s = Math.round(g / 90) * 90; const [a, u] = [((s + 200) * PI) / 180, ((g + 200) * PI) / 180];
    return zien([0.66 * cos(a) + 0.62 * cos(u), y, -0.66 * sin(a) - 0.62 * sin(u)]);
  }));
  const strengen = [0, 1, 2, 3].map((i) => {
    const p = [[0.72, 90 * i, y0 - 26], [0.72, 90 * i, y0 - 8], [0.72, 90 * i, y0 - 2.2], [0.95, 90 * i, y0 - 1.5], [1.5, 90 * i, y0 - 1]];
    const zet = (q, j) => q.map(([r, g, y]) => [r, 90 * i + (om(j) ? DRAAI - g : wissel ? g : g + DRAAI * j), y0 + j * hoogte + y]);
    for (let j = 0; j < n; j++) p.push(...zet(vast, j));
    const beurt = om(n) ? (4 - i) % 4 : i; const f = klem(k - beurt); let q;
    const los = (1 - t) * 0.5; // pulled tight, the ends come up to where the next crown starts
    const ruim = [...vast, ...K_STAART].map(([r, g, y], m) => { if (m < 7) return [r * (1 + los), g, y * (1 + 1.3 * los) + (m > 0 && m < 5 ? 0.35 * los : 0)]; const [r2, , y2] = K_UIT[[2, 5, 9][m - 7]]; return [meng(r, r2, t), g, meng(y, y2 + hoogte, t)]; });
    if (beurt < 3) { const h = glad(f); q = K_UIT.map((v, m) => v.map((x, c) => meng(x, ruim[m][c], h) + (c === 2 ? 3.4 * sin(PI * h) * klem(m / 5) : 0))); }
    else {
      // the last one: its tip first over the top to the opening under the first strand, then through it, and the slack after it
      const h = deel(f, 0, 0.5); const e = deel(f, 0.5, 1); const boog = 3.1 * (1 - e);
      const diep = ruim.map(([r, g, y], m) => (m < 5 ? [r + (m < 3 ? 0.5 * boog * (m ? 0.8 : 0) : 0), g, y + boog * [0, 0.55, 1, 0.95, 0.42][m]] : [meng(0.95 + 0.12 * (m - 5), r, e), g, meng(0.25 - 0.06 * (m - 5), y, e)]));
      q = K_UIT.map((v, m) => v.map((x, c) => meng(x, diep[m][c], c < 2 ? glad(klem(h * 1.5)) : h) + (c === 2 ? 4.2 * sin(PI * h) * klem(m / 5) : 0)));
    }
    if (!f) q = K_UIT;
    // while it is loose the rope lies in round bends; pulled tight it takes the shape of the crown
    const plek = ([r, g, y]) => { const a = ((g + 200) * PI) / 180; return [r * cos(a), y, -r * sin(a)]; };
    return pad([...p.map(plek), ...rond(zet(q, n).map(plek), RUIM * (1 - t) * glad(klem(f * 4)))].map(zien));
  });
  return [...strengen, draad(y0 - 3.1), draad(y0 - 3.62)];
};

const kronen = (van, tot, f, wissel) => { const v = Math.min(tot - 1e-6, van + (tot - van) * f); const n = Math.floor(v); const r = v - n; return kroon({ n, k: 4 * klem(r / 0.85), t: deel(r, 0.85, 1), wissel }); };

export const PLATTINGEN = {
  boerenplatting: {
    label: 'Boerenplatting vlechten', r: [0.5, 0.5, 0.5, 0.26, 0.26], kleuren: ['a', 'b', 'c', 'garen', 'garen'], eind: ['eind', 'eind', 'eind', 'dicht', 'dicht'], voor: 60, groeit: true, kader: [0, -1, 17, 19], strak: [0, -1, 17, 19],
    begin: 'Leg drie strengen naast elkaar. Bovenaan zitten ze aan elkaar vast.',
    stappen: [
      { naam: 'Rechts', tekst: 'Leg de rechterstreng over de middelste heen. Nu is hij zelf de middelste. Trek meteen strak aan.', ...stap((f) => slagen(0, 1, f)), beelden: 80 },
      { naam: 'Links', tekst: 'Leg dan de linkerstreng over de middelste heen. Trek weer strak aan.', ...stap((f) => slagen(1, 2, f)), beelden: 80 },
      { naam: 'Om en om', tekst: 'Ga zo door: rechts, links, rechts, links. Steeds gaat de buitenste over de middelste. Trek na elke slag strak aan, dan wordt de vlecht overal even strak.', ...stap((f) => slagen(2, 9, f)), beelden: 420 },
    ],
  },
  bootsmansplatting: {
    label: 'Bootsmansplatting leggen om een stok', staand: true, r: [0.5, 0.5], kleuren: ['b', 'c'], eind: ['eind', 'eind'], voor: 110, groeit: true, paal: { y: 0, z: 0, r: POOL }, kader: [0, -0.2, 19, 19], strak: [0, 0.2, 15, 15],
    begin: 'Twee koorden hangen langs een stok, aan elke kant een.',
    stappen: [
      { naam: 'Voor\u00adlangs', tekst: 'Leg het blauwe koord voor de stok langs naar rechts, onder het rode door. Links blijft een lus.', ...stap((f) => halve({ a: glad(f) })), beelden: 50 },
      { naam: 'Achter\u00adlangs', tekst: 'Haal het rode koord achter de stok langs en steek het van achter naar voren door die lus.', ...stap((f) => halve({ a: 1, b: glad(f) })), beelden: 90 },
      { naam: 'Trek aan', tekst: 'Trek aan beide koorden en schuif de knoop omhoog.', ...stap((f) => halve({ a: 1, b: 1, t: glad(f) })), beelden: 45 },
      { naam: 'Anders\u00adom', tekst: 'Doe nu hetzelfde vanaf de andere kant. Blauw gaat weer voorlangs, rood weer achterlangs.', ...stap((f) => opRij(1, 2)(f)), beelden: 150 },
      { naam: 'Om en om', tekst: 'Ga zo door, om en om van links en van rechts. Dan blijft de platting plat.', ...stap((f) => opRij(2, 8)(f)), beelden: 420 },
      { naam: 'Klaar', tekst: 'Zo krijg je platte knopen onder elkaar, met aan elke kant een nette rand.', ...stap((f) => halve({ n: 8, kijk: glad(f) })), beelden: 40 },
    ],
  },
  spiraalplatting: {
    label: 'Spiraalplatting leggen om een stok', staand: true, r: [0.5, 0.5], kleuren: ['b', 'c'], eind: ['eind', 'eind'], voor: 110, groeit: true, paal: { y: 0, z: 0, r: POOL }, kader: [0, -0.2, 19, 19], strak: [0, 0.2, 15, 15],
    begin: 'Je begint net als bij de bootsmansplatting: aan elke kant van de stok een koord.',
    stappen: [
      { naam: 'Halve knoop', tekst: 'Leg het linkerkoord voor de stok langs, onder het rechterkoord door. Haal dat achterlangs en van achter naar voren door de lus links. Trek aan.', ...stap((f) => opRij(0, 1, true)(f)), beelden: 170 },
      { naam: 'Weer links', tekst: 'Wissel niet van kant. Neem weer het koord dat nu links hangt en doe precies hetzelfde.', ...stap((f) => opRij(1, 2, true)(f)), beelden: 150 },
      { naam: 'Steeds zo', tekst: 'Begin elke keer links. De knopen gaan vanzelf om de stok draaien. Draai je werk mee.', ...stap((f) => opRij(2, 9, true)(f)), beelden: 460 },
      { naam: 'Klaar', tekst: 'De randen lopen nu als een wenteltrap om de stok.', ...stap((f) => halve({ n: 9, kijk: glad(f), spiraal: true })), beelden: 40 },
    ],
  },
  kroonplatting: {
    label: 'Kroonplatting leggen met vier strengen', r: [0.5, 0.5, 0.5, 0.5, 0.26, 0.26], kleuren: ['a', 'b', 'c', 'garen', 'garen', 'garen'], eind: ['eind', 'eind', 'eind', 'eind', 'dicht', 'dicht'], voor: 60, groeit: true, boven: 0.85, kader: [0, -0.6, 18, 15], strak: [0, -1.4, 16, 13.33],
    begin: 'Bind vier strengen aan elkaar met een dun touwtje. Houd ze vast en leg ze open, als een kruis. Je kijkt er schuin bovenop.',
    stappen: [
      { naam: 'Eerste', tekst: 'Leg de gele streng opzij, over het begin van de blauwe heen.', ...stap((f) => kroon({ k: f })), beelden: 45 },
      { naam: 'Rond', tekst: 'Leg de blauwe over de gele en langs de rode. Leg dan de rode over de blauwe en langs de witte.', ...stap((f) => kroon({ k: 1 + 2 * f })), beelden: 90 },
      { naam: 'Door de bocht', tekst: 'Leg de witte over de rode. Steek hem door de bocht van de gele.', ...stap((f) => kroon({ k: 3 + f })), beelden: 80 },
      { naam: 'Trek aan', tekst: 'Trek de vier strengen een voor een aan. Dit is één kroon.', ...stap((f) => kroon({ k: 4, t: glad(f) })), beelden: 45 },
      { naam: 'Nog een', tekst: 'Leg er een nieuwe kroon bovenop, dezelfde kant op. Doe dat steeds weer: zo groeit een ronde platting.', ...stap((f) => kronen(1, 3, f)), beelden: 300 },
      { naam: 'Ga door', tekst: 'Trek elke kroon meteen aan, dan wordt de platting overal even dik.', ...stap((f) => kronen(3, 6, f)), beelden: 225 },
      { naam: 'Klaar', tekst: 'De platting is rond. De strengen draaien er schuin omheen.', ...stap((f) => kroon({ n: 6, kijk: glad(f) })), beelden: 40 },
    ],
  },
  'kroonplatting-recht': {
    label: 'Rechte kroonplatting leggen met vier strengen', r: [0.5, 0.5, 0.5, 0.5, 0.26, 0.26], kleuren: ['a', 'b', 'c', 'garen', 'garen', 'garen'], eind: ['eind', 'eind', 'eind', 'eind', 'dicht', 'dicht'], voor: 60, groeit: true, boven: 0.85, kader: [0, -0.6, 18, 15], strak: [0, -1.4, 16, 13.33],
    begin: 'Bind vier strengen aan elkaar met een dun touwtje. Houd ze vast en leg ze open, als een kruis. Je kijkt er schuin bovenop.',
    stappen: [
      { naam: 'Eerste kroon', tekst: 'Leg een kroon, tegen de klok in: geel over blauw, blauw over rood, rood over wit. Steek wit door de bocht van geel en trek aan.', ...stap((f) => kronen(0, 1, f, true)), beelden: 230 },
      { naam: 'Andere kant', tekst: 'Leg de tweede kroon de andere kant op, met de klok mee: geel over wit, wit over rood, rood over blauw.', ...stap((f) => kroon({ n: 1, k: 3 * f, wissel: true })), beelden: 135 },
      { naam: 'Door de bocht', tekst: 'Steek blauw door de bocht van geel. Trek de vier strengen een voor een aan.', ...stap((f) => kroon({ n: 1, k: 3 + klem(f / 0.68), t: deel(f, 0.68, 1), wissel: true })), beelden: 120 },
      { naam: 'Om en om', tekst: 'Wissel elke kroon van kant: tegen de klok in, met de klok mee, en weer terug.', ...stap((f) => kronen(2, 6, f, true)), beelden: 400 },
      { naam: 'Klaar', tekst: 'De platting is vierkant. De strengen lopen recht omhoog en draaien niet mee.', ...stap((f) => kroon({ n: 6, kijk: glad(f), wissel: true })), beelden: 40 },
    ],
  },
};
