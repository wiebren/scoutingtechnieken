// The sjorringen, step by step, for the player of the knots (../touw/knoop.js). How the rope lies is worked out
// beforehand (./sjorstanden.js, made by scripts/sjorstanden.mjs); here it grows from its end along that way, a little
// loose, and is then pulled tight. Lengths are in rope diameters, y up, z towards you.
import STANDEN from './sjorstanden.js';

const { hypot } = Math;
const meng = (a, b, f) => a + (b - a) * f;
const klem = (x) => Math.min(1, Math.max(0, x));
const glad = (x) => { const v = klem(x); return v * v * (3 - 2 * v); };
const deel = (f, a, b) => klem((f - a) / (b - a));
const paren = (l) => { const uit = []; for (let i = 0; i < l.length; i += 3) uit.push([l[i] / 100, l[i + 1] / 100, l[i + 2] / 100]); return uit; };

/** The shapes, one after another; `beeld(f)` of a step gives { p: the nodes, tot: how far the rope goes, hand? }. */
function* legSjorring(sjorring) {
  const { stappen, h } = sjorring; const maak = ({ p, tot }) => ({ x: [Float32Array.from(p.flat())], h: [h], tot: [tot * h] });
  const grens = []; stappen.forEach((s, i) => grens.push((grens[i - 1] ?? 0) + s.beelden)); const eerst = stappen[0].beeld(0);
  const uit = { beelden: [maak(eerst)], grens, nul: [0], fout: stappen.map(() => 0), handen: [[]] }; yield uit;
  for (const s of stappen) for (let b = 1; b <= s.beelden; b++) { const r = s.beeld(b / s.beelden); uit.beelden.push(maak(r)); uit.handen.push(b < s.beelden ? r.hand ?? [] : []); yield uit; }
  return uit;
}

/** Away from the poles at q: the nearer pole counts most. */
function weg(q, palen) {
  const uit = [0, 0, 0];
  for (const { p, v } of palen) { const d = q.map((w, c) => w - p[c]); const l = d[0] * v[0] + d[1] * v[1] + d[2] * v[2]; const u = d.map((w, c) => w - l * v[c]); const a = hypot(...u) || 1; for (let c = 0; c < 3; c++) uit[c] += u[c] / a ** 4; }
  const a = hypot(...uit) || 1; return uit.map((w) => w / a);
}

/** A point that lies in a pole, moved to its side. */
const eruit = (q, palen) => palen.reduce((a, { p, v, r }) => { const d = a.map((w, c) => w - p[c]); const l = d[0] * v[0] + d[1] * v[1] + d[2] * v[2]; const u = d.map((w, c) => w - l * v[c]); const m = hypot(...u) || 1; return m < r + 0.5 ? a.map((w, c) => w + u[c] * ((r + 0.5) / m - 1)) : a; }, q);
/** Per node whether the rope can lie loose there (1), or the rope that lies there already is in the way (0). */
function ruimteOm(p, buiten) {
  const dicht = p.map((q, i) => { const b = q.map((v, c) => v + 0.8 * buiten[i][c]); for (let j = 0; j < i - 8; j++) { const x = p[j][0] - b[0]; if (x < 1 && x > -1 && hypot(x, p[j][1] - b[1], p[j][2] - b[2]) < 1) return true; } return false; });
  let ver = 99; const af = dicht.map((d) => { ver = d ? 0 : ver + 1; return ver; }); ver = 99;
  for (let i = p.length - 1; i >= 0; i--) { ver = dicht[i] ? 0 : ver + 1; af[i] = glad(Math.min(af[i], ver) / 14); }
  return af;
}

/**
 * A sjorring at one moment. `u`: the node where the rope ends now; `samen`: how far the woelslagen have pulled the slagen
 * together (0..1); `ruim`: how loose the last bit still is, `over`: how many nodes long that bit is; `op`: [node, half how
 * many nodes, how far] of a crossing that is lifted for the end; `kort`: up to this node the short end is still straight.
 */
function stand({ los, bij, vast, buiten, vrij, h, palen }, { u, samen, ruim = 0, over = 60, op = [], kort = 0 }) {
  const k = Math.max(0, bij.findLastIndex((v) => v < samen)); const [A, B] = [los[k], los[k + 1] ?? vast]; const g = deel(samen, bij[k], bij[k + 1] ?? 1);
  const p = vast.map((_, i) => {
    const b = A[i].map((v, c) => meng(v, B[i][c], g));
    let r = vrij[i] * (i <= u ? ruim * glad((i - u + over) / over) : ruim); for (const [m, w, ver] of op) r += ver * glad(1 - Math.abs(i - m) / w);
    return b.map((v, c) => v + r * buiten[i][c]);
  });
  // the short end, as far as it has not been wound round the rope yet: straight on from there
  if (kort > 0) { const m = Math.ceil(kort); const g = m - kort; const v = [0, 1, 2].map((c) => meng(p[m][c] - p[m + 1][c], p[m - 1][c] - p[m][c], g)); const l = hypot(...v) || 1; for (let i = m - 1; i >= 0; i--) for (let c = 0; c < 3; c++) p[i][c] = p[m][c] + (v[c] / l) * h * (m - i); for (let i = 0; i < m; i++) p[i] = eruit(p[i], palen); }
  const e = Math.min(p.length - 1, Math.ceil(u)); const v = p[e].map((w, c) => w - p[e - 1][c]);
  const l = hypot(...v) || 1; for (let i = e + 1; i < p.length; i++) for (let c = 0; c < 3; c++) p[i][c] = p[e][c] + (v[c] / l) * h * (i - e);
  // the nodes equally far apart, so the lines of the strands stay as they are
  let s = 0; for (let i = 1; i <= e; i++) s += hypot(...p[i].map((w, c) => w - p[i - 1][c])) * (i === e ? u - e + 1 : 1);
  const uit = [p[0]]; let j = 1; let a = 0; let d = hypot(...p[1].map((w, c) => w - p[0][c]));
  for (let i = 1; i < p.length + 40; i++) { const w = i * h; while (j < p.length - 1 && a + d < w) { a += d; j++; d = hypot(...p[j].map((x, c) => x - p[j - 1][c])); } const f = (w - a) / d; uit.push(p[j - 1].map((x, c) => x + f * (p[j][c] - x))); }
  return { p: uit, tot: s / h, tip: p[e] };
}

const RP = 2.6;
const kruisPalen = [{ p: [0, 0, 0], v: [0, 1, 0], r: RP }, { p: [0, 0, 2 * RP], v: [1, 0, 0], r: RP }];

function maakKruis() {
  const { deel: D, h, onder, samen: bij, ...staat } = STANDEN.kruissjorring; const vast = paren(staat.vast); const los = staat.los.map((l) => paren(l).map((q, i) => q.map((v, c) => v + vast[i][c])));
  const buiten = vast.map((q) => weg(q, kruisPalen)); const w = { los, bij, vast, h, buiten, vrij: ruimteOm(vast, buiten), palen: kruisPalen }; const eind = vast.length - 1;
  const T = [0.45, 0.8, 1];                        // how far the slagen have come together after each woelslag
  const zet = (o) => { const s = stand(w, o); return { p: s.p, tot: s.tot, hand: o.pak ? [s.tip] : [] }; };
  /** From node a to b, and then pulled tight; the slagen come together from `s0` to `s1`. */
  const slag = (a, b, { s0 = 0, s1 = 0, ruim = 0.8, op, kort = 0 } = {}) => (f) => {
    const g = deel(f, 0, 0.8); const t = glad(deel(f, 0.8, 1)); const u = meng(a, b, meng(g, glad(g), 0.5));
    return zet({ u, samen: meng(s0, s1, t), ruim: ruim * (1 - t) * klem(g * 8), op: op?.(u, t), kort, pak: t > 0 });
  };
  /** The crossing is lifted while the end goes under it, and pulled tight again. */
  const til = (k) => (u, t) => [[onder[k][0], 26, 1.5 * glad((u - onder[k][1] + 40) / 25) * (1 - t)]];
  return { til, D, eind, T, slag, zet };
}

export const SJORRINGEN = {
  get kruissjorring() {
    const { D, eind, T, slag, zet, til } = maakKruis(); const KORT = 52; const drie = (a, b, i) => meng(a, b, i / 3);
    const inDrie = (f, doe) => { const i = Math.min(2, Math.floor(f * 3 - 1e-9)); return doe(Math.max(0, i), klem(f * 3 - Math.max(0, i))); };
    return {
      label: 'Een kruissjorring leggen', wat: 'de sjorring', leg: legSjorring, palen: kruisPalen, h: STANDEN.kruissjorring.h, kleuren: ['a'], r: [0.5], tip: [[true, true]],
      kader: [1, 0, 24, 21], strak: [1, 0, 24, 21], blikken: [[0.35, -0.26], [0.35, -0.26], [0.35, -0.26], [0.35, 0.17], [0.35, 0.17], [0.35, 0.17]],
      begin: 'Je hebt een staande paal, met de dwarsbalk ervoor.',
      stappen: [
        { naam: 'Maak vast', tekst: 'Maak een mastworp om de staande paal, net onder de dwarsbalk. Trek hem strak.', beeld: slag(KORT + 8, D[1], { kort: KORT, ruim: 0.4, op: til(0) }), beelden: 100 },
        { naam: 'Kort eind', tekst: 'Draai het korte eind om het lange stuk heen. Zo gaat het mee in de slagen.', beeld: (f) => { const g = glad(deel(f, 0, 0.3)); const u = meng(D[1], D[1] + 34, g); return zet({ u, samen: 0, ruim: 0.4 * g, kort: KORT * (1 - glad(deel(f, 0.3, 1))) }); }, beelden: 70 },
        { naam: 'Slagen', tekst: 'Leg drie slagen: voor de dwarsbalk langs en achter de staande paal om. Op de dwarsbalk komt elke slag aan de binnenkant van de vorige, op de staande paal aan de buitenkant. Trek elke slag strak.', beeld: (f) => inDrie(f, (i, g) => slag(D[1 + i] + (i ? 0 : 34), D[2 + i])(g)), beelden: 240 },
        { naam: 'Woelen', tekst: 'Woel drie keer: sla het touw tussen de palen door, buiten om de slagen heen. Trek elke woelslag hard aan. Zo trek je de slagen samen.', beeld: (f) => inDrie(f, (i, g) => slag(D[4 + i], D[5 + i], { s0: i ? T[i - 1] : 0, s1: T[i] })(g)), beelden: 230 },
        { naam: 'Maak af', tekst: 'Maak het af met een mastworp om de dwarsbalk, vlak naast de laatste woelslag. Trek hem goed aan. Klaar.', beeld: slag(D[7], eind, { s0: 1, s1: 1, ruim: 0.4, op: til(1) }), beelden: 100 },
      ],
    };
  },
};
