// Makes src/doe/sjorren/sjorstanden.js, how the rope of each sjorring lies, for the animations, and
// src/plaatjes/sjorstanden.js, the finished sjorring for the drawings. Run it again after a
// change here or in ./sjorleggen.mjs:  node scripts/sjorstanden.mjs
import { writeFileSync } from 'node:fs';
import { GR, cos, glad, leg, meet, meng, mengP, reeks, sin, verdeel } from './sjorleggen.mjs';

const H = 0.35;                                   // between two nodes
const R = 2.6; const A = R + 0.5; const ZB = 2 * R;   // a pole, rope on it, and the balk in front of the staande paal
const PALEN = [{ p: [0, 0, 0], v: [0, 1, 0], r: R }, { p: [0, 0, ZB], v: [1, 0, 0], r: R }];
/** On the staande paal: 0 in front, 90 right. On the balk: 0 in front, 90 on top. */
const opPaal = (g, y, r = A) => [r * sin(g * GR), y, r * cos(g * GR)];
const opBalk = (g, x, r = A) => [x, r * sin(g * GR), ZB + r * cos(g * GR)];
const plat = (t, b = 0.28) => glad(Math.min(t, 1 - t) / b);
/** A mastworp, from the end that lies first: a turn at a, over it to b, a turn there that goes under the crossing. */
const mastworp = (op, a, b, zin, van = 0) => [
  ...reeks(van, 300, 30, (g) => op(zin * g, a)),
  ...reeks(300, 420, 14, (g, t) => op(zin * g, meng(a, b, glad(t)), A + 0.95 * plat(t))).slice(1),
  ...reeks(420, 720, 30, (g) => op(zin * g, b)).slice(1)];

const [YA, YB, YC] = [-(A + 2), -(A + 1), -A];    // the mastworp on the staande paal, and the way from there
const N = 3; const SX = (i) => A + (N - 1 - i); const YO = (i) => -(A + 0.5 + i); const YT = (i) => A + i; const RO = A + 0.87;
const hoek = (a, b, bol, [sx, sy]) => reeks(0, 1, 8, (t) => { const q = mengP(a, b, t); const u = bol * sin(Math.PI * t); return [q[0] + sx * u, q[1] + sy * u, q[2]]; }).slice(1, -1);

function kruis() {
  // the short end, from its tip: along the first slag in front of the balk, once round the rope, under the crossing
  const om = (g, z, x, y = -A) => [x + 1.02 * cos(g * GR), y + 1.02 * sin(g * GR), z];
  const begin = [...reeks(35, -70, 9, (g) => opBalk(g, SX(0) + 1.02)), om(360, 5.1, 5), om(315, 4.7, 4.9), om(270, 4.3, 4.7), om(225, 3.9, 4.5), om(180, 3.5, 4.4), om(135, 3.1, 4.2), om(90, 2.6, 4), om(45, 2.1, 3.8), om(0, 1.7, 3.6), [4.3, -4, 1.4], [3.8, -4.8, 1.6], opPaal(45, YA), opPaal(20, YA)];
  const mast = [...begin, ...mastworp(opPaal, YA, YB, -1), ...reeks(720, 990, 26, (g, t) => opPaal(-g, meng(YB, YC, glad(t / 0.35)))).slice(1)];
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
  const XA = A + 5.3; const af = [[XA - 0.6, -A - 1.2, R], ...reeks(230, 180, 5, (g) => opBalk(g, XA)), ...mastworp((g, x, r) => opBalk(180 - g, x, r), XA, XA + 1, 1).slice(1).map((q) => q)];
  // its crossing comes in front: half a turn on
  const mw = [...reeks(180, 0, 16, (g) => opBalk(g, XA)), ...mastworp((g, x, r) => opBalk(-g, x, r), XA, XA + 1, 1).slice(1), ...reeks(0, -75, 6, (g) => opBalk(g, XA + 1)).slice(1)];
  const e = mw.at(-1); const slot = [...af.slice(0, 5), ...mw, [e[0] + 0.3, e[1] - 1.4, e[2] - 0.2], [e[0] + 0.7, e[1] - 2.8, e[2]], [e[0] + 1.1, e[1] - 4, e[2] + 0.2]];
  // where the end goes under a crossing: [the node of the crossing, the node under it]
  const onder = [[opPaal(-360, (YA + YB) / 2, A + 0.95), opPaal(0, YB)], [opBalk(0, XA + 0.5, A + 0.95), opBalk(0, XA + 1)]];
  return { palen: PALEN, delen: [mast, ...slag, ...woel, slot], onder };
}

const SAMEN = [0, 0.15, 0.3, 0.45, 0.6, 0.8];     // how far the slagen have come together, see sjorvormen.js
const heel = (l) => l.flat().map((v) => Math.round(v * 100));
const bij = (p, q) => p.reduce((b, a, i) => { const d = Math.hypot(...a.map((v, c) => v - q[c])); return d < b[0] ? [d, i] : b; }, [9])[1];
/** The finished sjorring seen as in the animation (`blik`), for a drawing: `dik` px is one rope, (cx, cy) the middle. The
 *  poles, from back to front, and the rope in layers: behind both, between them, in front. */
function tekening(p, palen, { blik: [a, b], dik, cx, cy }) {
  const oog = [sin(a) * cos(b), sin(b), cos(a) * cos(b)]; const rechts = [cos(a), 0, -sin(a)]; const op = [oog[1] * rechts[2] - oog[2] * rechts[1], oog[2] * rechts[0] - oog[0] * rechts[2], oog[0] * rechts[1] - oog[1] * rechts[0]];
  const inn = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2]; const r1 = (v) => Math.round(v * 10) / 10;
  const plek = (q) => [r1(cx + dik * inn(q, rechts)), r1(cy - dik * inn(q, op)), r1(dik * inn(q, oog))];
  const voor = (q, { p: m, v }) => { const d = q.map((w, c) => w - m[c]); const l = inn(d, v); return inn(d.map((w, c) => w - l * v[c]), oog) > 0; };
  const laag = p.map((q) => palen.reduce((l, paal, i) => (voor(q, paal) ? i + 1 : l), 0)); const lagen = palen.map(() => []).concat([[]]);
  for (let i = 0; i < p.length;) { let j = i; while (j < p.length && laag[j] === laag[i]) j++; const stuk = [Math.max(0, i - 1), Math.min(p.length - 1, j)]; const punten = []; for (let k = stuk[0]; k < stuk[1]; k += 2) punten.push(plek(p[k])); punten.push(plek(p[stuk[1]])); if (punten.length > 1) lagen[laag[i]].push({ p: punten, ...(i === 0 && { begin: 'eind' }), ...(j === p.length && { eind: 'eind' }) }); i = j; }
  return { dik, palen: palen.map(({ p: m, v, r }) => ({ p: [-1, 1].map((k) => plek(m.map((w, c) => w + k * 40 * v[c])).slice(0, 2)), dik: r1(2 * r * dik) })), lagen };
}
const BLIK = { kruissjorring: { blik: [0.35, 0.17], dik: 11.4, cx: 158, cy: 146 } };

const uit = {}; const tekeningen = {};
for (const [naam, maak] of Object.entries({ kruissjorring: kruis })) {
  const { palen, delen, onder } = maak(); const { p, deel } = verdeel(delen, H); const wv = deel[1 + N]; const t0 = Date.now();
  const los = leg(p.slice(0, wv), { palen, h: H, keer: 160, trek: () => 0.35 });
  const vast = leg([...los, ...p.slice(wv)], { palen, h: H, keer: 500, houd: (i) => (i > deel[1 + 2 * N] + 30 ? 0.06 : 0.004), trek: (i) => (i >= wv - 20 && i < deel[1 + 2 * N] ? 1 : 0.35) });
  const na = leg(vast, { palen, h: H, keer: 60, houd: 0.06, trek: () => 0.5 });
  // on the way from loose to tight: the slagen between the two, the woelslagen as far round them as they need
  const staten = SAMEN.map((f) => {
    const begin = na.map((q, i) => { if (i < wv) return mengP(los[i], q, f); const l = Math.hypot(q[0], q[1]) || 1; const v = 0.8 * (1 - f) * glad((deel[1 + 2 * N] + 10 - i) / 30); return [q[0] + (v * q[0]) / l, q[1] + (v * q[1]) / l, q[2]]; });
    return leg(begin, { palen, h: H, keer: 120, houd: 0.08, trek: () => 0.35 });
  });
  staten.forEach((s, i) => console.log('samen', SAMEN[i], JSON.stringify(meet(s, { palen, h: H }).zelf)));
  const f = (x) => JSON.stringify(x, (k, v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v));
  console.log(naam, p.length, 'nodes', Date.now() - t0, 'ms', deel, '\nlos', f(meet(los, { palen, h: H })), '\nvast', f(meet(na, { palen, h: H })));
  tekeningen[naam] = tekening(na, palen, BLIK[naam]);
  uit[naam] = { deel, h: H, onder: onder.map((l) => l.map((q) => bij(p, q))), samen: SAMEN, los: staten.map((l) => heel(l).map((v, i) => v - heel(na)[i])), vast: heel(na) };
}
writeFileSync(new URL('../src/doe/sjorren/sjorstanden.js', import.meta.url),
  `// Made by scripts/sjorstanden.mjs, do not change by hand: the nodes of the rope of each sjorring, in hundredths of its\n// thickness. vast: all of it, pulled tight; los: how much further the nodes are\n// while the slagen have only come together for the part \`samen\`; deel: the node where each part starts.\nexport default {\n${Object.entries(uit).map(([k, v]) => `  ${k}: ${JSON.stringify(v)},`).join('\n')}\n};\n`);
writeFileSync(new URL('../src/plaatjes/sjorstanden.js', import.meta.url),
  `// Made by scripts/sjorstanden.mjs, do not change by hand: the finished sjorringen for the drawings (./sjorren.js).\nexport default {\n${Object.entries(tekeningen).map(([k, v]) => `  ${k}: ${JSON.stringify(v)},`).join('\n')}\n};\n`);
