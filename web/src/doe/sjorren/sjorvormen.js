// The sjorringen, step by step, for the player of the knots (../touw/knoop.js). How the rope lies is worked out
// beforehand (./standen/, made by scripts/sjorstanden.mjs); here it grows from its end along that way, a little
// loose, and is then pulled tight. Lengths are in rope diameters, y up, z towards you.
import { bindsel, wigHoeken } from './dingen.js';
const { hypot } = Math;
const meng = (a, b, f) => a + (b - a) * f;
const klem = (x) => Math.min(1, Math.max(0, x));
const glad = (x) => { const v = klem(x); return v * v * (3 - 2 * v); };
const deel = (f, a, b) => klem((f - a) / (b - a));
const paren = (l) => { const uit = []; for (let i = 0; i < l.length; i += 3) uit.push([l[i] / 100, l[i + 1] / 100, l[i + 2] / 100]); return uit; };

/** The shapes, one after another; `beeld(f)` of a step gives { p: the nodes, van, tot: from where to where the rope goes, hand? }. */
function* legSjorring(sjorring) {
  const { stappen, h } = sjorring; const maak = ({ p, van, tot, dingen, bij = [], weg }) => { const alle = [{ p, van, tot }, ...bij]; return { x: alle.map((t) => Float32Array.from(t.p.flat())), h: alle.map(() => h), van: alle.map((t) => t.van * h), tot: alle.map((t) => t.tot * h), dingen, weg }; };
  const grens = []; stappen.forEach((s, i) => grens.push((grens[i - 1] ?? 0) + s.beelden)); const eerst = stappen[0].beeld(0);
  const uit = { beelden: [maak(eerst)], grens, nul: sjorring.kleuren.map(() => 0), fout: stappen.map(() => 0), handen: [[]] }; yield uit;
  for (const s of stappen) for (let b = 1; b <= s.beelden; b++) { const r = s.beeld(b / s.beelden); uit.beelden.push(maak(r)); uit.handen.push(b < s.beelden ? r.hand ?? [] : []); yield uit; }
  return uit;
}

/** Away from the poles at q: the nearer pole counts most. */
function weg(q, palen) {
  const uit = [0, 0, 0];
  for (const { p, v } of palen) { const d = q.map((w, c) => w - p[c]); const l = d[0] * v[0] + d[1] * v[1] + d[2] * v[2]; const u = d.map((w, c) => w - l * v[c]); const a = hypot(...u) || 1; for (let c = 0; c < 3; c++) uit[c] += u[c] / a ** 4; }
  const a = hypot(...uit) || 1; return uit.map((w) => w / a);
}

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
 * many nodes, how far] of a crossing that is lifted for the end.
 * `van`: the node where the short end starts now, `los0`: how loose the rope is there; `staart`: how many nodes of the long
 * end still stick out straight past u; `vastOp`: [node, its place], for as long as the rope grows at its start.
 */
function stand({ los, bij, vast, buiten, vrij, terug, h }, { u, samen, ruim = 0, over = 60, op = [], van = 0, los0 = 0, staart = 0, vastOp }) {
  const k = Math.max(0, bij.findLastIndex((v) => v < samen)); const [A, B] = [los[k], los[k + 1] ?? vast]; const g = deel(samen, bij[k], bij[k + 1] ?? 1);
  const p = vast.map((_, i) => {
    const b = A[i].map((v, c) => meng(v, B[i][c], g));
    let r = vrij[i] * (i <= u ? ruim * glad((i - u + over) / over) : ruim); if (los0) r += terug[i] * los0 * glad((van + over - i) / over); for (const [m, w, ver] of op) r += ver * glad(1 - Math.abs(i - m) / w);
    return b.map((v, c) => v + r * buiten[i][c]);
  });
  const e = Math.min(p.length - 1, Math.ceil(u)); const v = [0, 1, 2].map((c) => meng(p[e - 1][c] - p[Math.max(0, e - 2)][c], p[e][c] - p[e - 1][c], u - e + 1));
  const l = hypot(...v) || 1; for (let i = e + 1; i < p.length; i++) for (let c = 0; c < 3; c++) p[i][c] = p[e][c] + (v[c] / l) * h * (i - e);
  // the nodes equally far apart, so the lines of the strands stay as they are
  const s = [0]; for (let i = 1; i < p.length; i++) s.push(s[i - 1] + hypot(...p[i].map((w, c) => w - p[i - 1][c])));
  const langs = (n) => { const i = Math.min(p.length - 2, Math.floor(n)); return meng(s[i], s[i + 1], n - i); }; const schuif = vastOp ? vastOp[1] - langs(vastOp[0]) : 0;
  const uit = [p[0]]; let j = 1; let a = 0; let d = hypot(...p[1].map((w, c) => w - p[0][c]));
  for (let i = 1; i < p.length + 40; i++) { const w = Math.max(0, i * h - schuif); while (j < p.length - 1 && a + d < w) { a += d; j++; d = hypot(...p[j].map((x, c) => x - p[j - 1][c])); } const f = (w - a) / d; uit.push(p[j - 1].map((x, c) => x + f * (p[j][c] - x))); }
  const i0 = Math.floor(van); return { p: uit, van: (langs(van) + schuif) / h, tot: (langs(u) + schuif) / h + staart, tip: p[e], tip0: p[i0].map((v, c) => meng(v, p[i0 + 1][c], van - i0)), langs };
}

/**
 * The pieces of the steps of a sjorring, from what scripts/sjorstanden.mjs made of it: `mast` ties the first knot with the
 * short end, `slagen`, `woel` and `slot` go on with the long one. Parts of the rope: the first knot, the slagen, the
 * woelslagen, the last knot.
 */
function maak({ deel: D, h, onder, stap: [nSlag, nWoel], lang, til, samen: bij, palen, ...staat }) {
  const vast = paren(staat.vast); const los = staat.los.length ? staat.los.map((l) => paren(l).map((q, i) => q.map((v, c) => v + vast[i][c]))) : [vast];
  const buiten = vast.map((q) => weg(q, palen)); const w = { los, bij: bij.length ? bij : [0], vast, h, buiten, vrij: ruimteOm(vast, buiten) }; const eind = vast.length - 1;
  // the first knot is made with the short end, so there the rope that lies already is what comes after it
  const tot = D[1] + 34; w.terug = vast.map(() => 0); ruimteOm(vast.slice(0, tot).reverse(), buiten.slice(0, tot).reverse()).reverse().forEach((v, i) => { w.terug[i] = v; });
  const T = (i) => (nWoel ? 1 - 0.55 * ((nWoel - i) / nWoel) ** 1.45 * (i ? 1 : 1 / 0.55) : 1);      // how far the slagen have come together after i woelslagen
  const LANG = D[1] + lang; const STAART = 84;     // the long end sticks out from here, so far, until it is used
  const zet = (o) => { const s = stand(w, o); return { p: s.p, van: s.van, tot: s.tot, hand: o.pak ? [o.pak === 'kort' ? s.tip0 : s.tip] : [] }; };
  const thuis = [D[1], stand(w, { u: LANG, samen: 0 }).langs(D[1])];
  /** The first knot, made with the short end: it goes round, and at last under the crossing. */
  const mast = (f) => {
    const g = deel(f, 0, 0.8); const t = glad(deel(f, 0.8, 1)); const van = meng(D[1] - 12, 0, meng(g, glad(g), 0.5));
    return zet({ u: LANG, samen: 0, staart: STAART, van, los0: 0.2 * (1 - t) * klem(g * 8), vastOp: thuis, pak: t > 0 && 'kort',
      op: [[onder[0][0], til, 1.5 * glad((onder[0][1] + 34 - van) / 22) * (1 - t)]] });
  };
  /** From node a to b, and then pulled tight; the slagen come together from `s0` to `s1`. */
  const slag = (a, b, { s0 = 0, s1 = 0, ruim = 0.8, op } = {}) => (f) => {
    const g = deel(f, 0, 0.8); const t = glad(deel(f, 0.8, 1)); const u = meng(a, b, meng(g, glad(g), 0.5));
    return zet({ u, samen: meng(s0, s1, t), ruim: ruim * (1 - t) * klem(g * 8), op: op?.(u, t), staart: Math.max(0, STAART - 5 * (u - LANG)), pak: t > 0 });
  };
  const elk = (n, doe) => (f) => { const i = Math.min(n - 1, Math.max(0, Math.floor(f * n - 1e-9))); return doe(i)(klem(f * n - i)); };
  const w0 = 1 + nSlag; const s0 = w0 + nWoel;
  const woelslag = (i) => slag(D[w0 + i], D[w0 + i + 1], { s0: T(i), s1: T(i + 1) });
  return {
    mast, anker: thuis[1], h, palen,
    slagen: elk(nSlag, (i) => slag(D[1 + i] + (i ? 0 : lang), D[2 + i])), woel: elk(nWoel, (i) => woelslag(i)), woelslag,
    // the crossing is lifted while the end goes under it, and pulled tight again
    slot: slag(D[s0], eind, { s0: 1, s1: 1, ruim: 0.4, op: (u, t) => [[onder[1][0], 26, 1.5 * glad((u - onder[1][1] + 40) / 25) * (1 - t)]] }),
  };
}

/**
 * The pieces of a sjorring that is made with both ends of the rope, from its middle (scripts/sjortwee.mjs). `plan`: per
 * step the moves, each [node of one end, node of the other end, how far the slagen have come together].
 */
function maakTwee(naam, { h, palen, midden, start, plan, stok, ...staat }) {
  const vast = paren(staat.vast); const los = staat.los.length ? staat.los.map((l) => paren(l).map((q, i) => q.map((v, c) => v + vast[i][c]))) : [vast]; const n = vast.length;
  // when each node was laid, so the rope lies loose only where nothing that was there before is in the way
  const tijd = vast.map(() => 0); let nu = start; let nr = 1; for (const [a, b] of plan.flat()) { for (let i = a; i < nu[0]; i++) tijd[i] = nr + (nu[0] - i) / (nu[0] - a); for (let i = nu[1] + 1; i <= b; i++) tijd[i] = nr + (i - nu[1]) / (b - nu[1]); nu = [a, b]; nr++; }
  const buiten = vast.map((q) => weg(q, palen)); const dicht = vast.map((q, i) => { const b = q.map((v, c) => v + 0.8 * buiten[i][c]); return vast.some((w, j) => Math.abs(i - j) > 8 && tijd[j] < tijd[i] && Math.abs(w[0] - b[0]) < 1 && hypot(w[0] - b[0], w[1] - b[1], w[2] - b[2]) < 1); });
  const vrij = vast.map(() => 0); for (const [i0, i1, d] of [[0, n, 1], [n - 1, -1, -1]]) { let ver = 99; for (let i = i0; i !== i1; i += d) { ver = dicht[i] ? 0 : ver + 1; vrij[i] = d > 0 ? ver : glad(Math.min(vrij[i], ver) / 14); } }
  const w = { los, bij: staat.samen.length ? staat.samen : [0], vast, h, buiten, vrij: vrij.map((v, i) => (i >= midden ? v : 0)), terug: vrij.map((v, i) => (i < midden ? v : 0)) };
  const RUIM = stok ? 0 : 0.7; const wiggen = naam === 'steigersjorring';
  const staafje = stok && bindsel(palen, stok.hoogte.at(-1), stok.r); let garen;
  if (stok) { const s = [0]; staafje.forEach((q, i) => { if (i) s.push(s[i - 1] + hypot(...q.map((v, c) => v - staafje[i - 1][c]))); }); let j = 1; garen = Array.from({ length: Math.floor(s.at(-1) / h) + 1 }, (_, i) => { while (s[j] < i * h) j++; const f = (i * h - s[j - 1]) / (s[j] - s[j - 1]); return staafje[j - 1].map((v, c) => v + f * (staafje[j][c] - v)); }); }
  const hoog = (s) => { const x = s * (stok.hoogte.length - 1); const i = Math.min(stok.hoogte.length - 2, Math.floor(x)); return meng(stok.hoogte[i], stok.hoogte[i + 1], x - i); };
  /** `ding`: { wig: [how far the two wedges are in], stok: how far the stick is in, draai: how far it is turned, bind: how far it is tied }. */
  const zet = (u, samen, ruim = [0, 0], pak = [], ding = {}) => {
    const s = stand(w, { u: u[1], van: u[0], samen, los0: ruim[0], ruim: ruim[1], vastOp: [midden, midden * h] }); const uit = { p: s.p, van: s.van, tot: s.tot, hand: pak.map((k) => (k ? s.tip : s.tip0)) };
    if (wiggen) uit.dingen = (ding.wig ?? [0, 0]).map((f) => ({ p: [0, meng(17, -3.4, f), 0], draai: 0, weg: !f }));
    if (stok) { const d = ding.draai ?? 0; uit.dingen = [{ p: [meng(26, 0, ding.stok ?? 0), hoog(d), 0], draai: (d * stok.TH * Math.PI) / 180, weg: !ding.stok }]; uit.bij = [{ p: garen, van: 0, tot: Math.max(2, (ding.bind ?? 0) * (garen.length - 1)) }]; uit.weg = [false, !ding.bind]; }
    return uit;
  };
  const stukken = []; nu = start;
  plan.forEach((zetten) => {
    const van = nu; const lijst = zetten.map((z, i) => [zetten[i - 1] ?? van, z]); nu = zetten.at(-1) ?? nu;
    if (!lijst.length) { stukken.push(null); return; }
    stukken.push((f) => {
      const i = Math.min(lijst.length - 1, Math.max(0, Math.floor(f * lijst.length - 1e-9))); const x = klem(f * lijst.length - i); const [a, b] = lijst[i]; const g = deel(x, 0, 0.82); const t = glad(deel(x, 0.82, 1)); const m = meng(g, glad(g), 0.5); const r = RUIM * (1 - t) * klem(g * 8);
      return zet([meng(a[0], b[0], m), meng(a[1], b[1], m)], meng(a[2], b[2], t), [a[0] === b[0] ? 0 : r, a[1] === b[1] ? 0 : r], t > 0 ? [0, 1].filter((k) => a[k] !== b[k]) : []);
    });
  });
  const eind = nu;
  if (wiggen) stukken[3] = (f) => zet(eind, 0, [0, 0], [], { wig: [glad(deel(f, 0, 0.48)), glad(deel(f, 0.52, 1))] });
  if (stok) { stukken[2] = (f) => zet(eind, 0, [0, 0], [], { stok: glad(f) || 1e-6 }); stukken[3] = (f) => zet(eind, f, [0, 0], [], { stok: 1, draai: f }); stukken[4] = (f) => zet(eind, 1, [0, 0], [], { stok: 1, draai: 1, bind: f }); }
  return { ...stukken, anker: midden * h, h, palen, ...(wiggen && { dingen: [1, -1].map((k) => ({ soort: 'wig', hoeken: wigHoeken(0, k) })) }),
    ...(stok && { dingen: [{ soort: 'stok', r: stok.r, l: [-4, 12] }], kleuren: ['a', 'b'], r: [0.5, 0.4], tip: [[true, true], [true, true]] }) };
}

const MASTWORP = 'Trek hem strak. Het korte eind laat je nu uitsteken: je sjort met het lange eind.';
/** Per sjorring: `kader` what is in view, `blikken` from where you look at the start and after every step, and the steps:
 *  a name, the text, which piece (see maak()) and how many shapes it takes. */
const SJORRINGEN = {
  kruissjorring: {
    label: 'Een kruissjorring leggen', begin: 'Je hebt een staande paal, met de dwarsbalk ervoor.',
    kader: [1, 0, 24, 21], blikken: [[0.35, -0.26], [0.35, -0.26], [0.35, 0.17], [0.35, 0.17], [0.35, 0.17]],
    stappen: [
      ['Maak vast', `Maak met het korte eind een mastworp om de staande paal, net onder de dwarsbalk. ${MASTWORP}`, 'mast', 120],
      ['Slagen', 'Leg met het lange eind drie slagen: voor de dwarsbalk langs en achter de staande paal om. Op de dwarsbalk komt elke slag aan de binnenkant van de vorige, op de staande paal aan de buitenkant. Trek elke slag strak.', 'slagen', 240],
      ['Woelen', 'Woel drie keer: sla het touw tussen de palen door, buiten om de slagen heen. Trek elke woelslag hard aan. Zo trek je de slagen samen.', 'woel', 230],
      ['Maak af', 'Maak het af met een mastworp om de dwarsbalk, vlak naast de laatste woelslag. Trek hem goed aan. Klaar.', 'slot', 100],
    ],
  },
  vorksjorring: {
    label: 'Een vorksjorring leggen', begin: 'Je hebt twee palen naast elkaar, met een klein stukje ruimte ertussen.',
    kader: [0, 0, 24, 21], blikken: [[0.2, 0.12], [0.2, 0.12], [0.2, 0.12], [0.2, 0.12], [0.2, 0.12]],
    stappen: [
      ['Maak vast', `Maak met het korte eind een mastworp om één paal. ${MASTWORP}`, 'mast', 120],
      ['Slagen', 'Leg met het lange eind zeven slagen om beide palen, strak naast elkaar. Trek elke slag goed aan.', 'slagen', 350],
      ['Woelen', 'Woel twee keer: sla het touw tussen de palen door, om alle slagen heen. Trek elke woelslag hard aan.', 'woel', 160],
      ['Maak af', 'Maak het af met een mastworp om de andere paal, aan de andere kant van de slagen dan waar je begon. Zet daarna de palen uit elkaar.', 'slot', 110],
    ],
  },
  rondsjorring: {
    label: 'Een rondsjorring leggen', begin: 'Je hebt twee palen die tegen elkaar aan liggen.',
    kader: [0, 0, 24, 21], blikken: [[0.2, 0.12], [0.2, 0.12], [0.2, 0.12], [0.2, 0.12]],
    stappen: [
      ['Maak vast', `Maak met het korte eind een mastworp om beide palen samen. ${MASTWORP}`, 'mast', 130],
      ['Slagen', 'Leg met het lange eind een flink aantal slagen om beide palen, strak naast elkaar. Trek elke slag goed aan.', 'slagen', 400],
      ['Maak af', 'Maak het af met twee halve steken om beide palen: samen zijn ze een mastworp. Trek ze goed aan. Klaar.', 'slot', 120],
    ],
  },
  diagonaalsjorring: {
    label: 'Een diagonaalsjorring leggen', begin: 'Je hebt twee palen die elkaar schuin kruisen.',
    kader: [-1, 0, 28, 24.5], blikken: [[0.15, 0.15], [0.15, 0.15], [0.15, 0.1], [0.15, 0.1], [0.15, 0.1]],
    stappen: [
      ['Timmersteek', 'Leg een timmersteek: haal het korte eind door de grootste hoeken om beide palen, om het lange eind heen, en draai het een paar keer om zichzelf. Trek aan het lange eind: de lus trekt dicht en houdt de palen tegen elkaar.', 'mast', 150],
      ['Slagen', 'Leg met het lange eind drie slagen naast de timmersteek, door de grootste hoeken. Leg er dan drie de andere kant op, door de kleinste hoeken. Trek elke slag strak.', 'slagen', 480],
      ['Woelen', 'Woel twee keer: sla het touw tussen de palen door, buiten om de slagen heen. Trek elke woelslag hard aan.', 'woel', 180],
      ['Maak af', 'Maak het af met een mastworp om een van de palen, vlak naast de woelslagen. Trek hem goed aan. Klaar.', 'slot', 110],
    ],
  },
  'halve-kruissjorring': {
    label: 'Een halve kruissjorring leggen', begin: 'Je hebt een staande paal, met de dwarsbalk ervoor.',
    kader: [-2, 3.5, 27, 23.6], blikken: [[0.3, 0.15], [0.3, 0.15], [0.3, 0.15], [0.3, 0.15], [0.3, 0.15]],
    stappen: [
      ['Maak vast', `Maak met het korte eind een mastworp om de staande paal, boven de dwarsbalk. ${MASTWORP}`, 'mast', 120],
      ['Slagen', 'Ga met het lange eind links achter de dwarsbalk naar beneden en ervoor weer omhoog. Ga achter de staande paal langs naar rechts, daar voor de balk naar beneden en erachter weer omhoog. Ga dan voor de staande paal langs terug naar links, boven de balk. Doe dit drie keer en trek elke slag strak.', 'slagen', 360],
      ['Woelen', 'Woel twee keer: sla het touw tussen de balk en de paal door, om de slagen heen. Trek elke woelslag hard aan.', 'woel', 180],
      ['Maak af', 'Maak het af met een mastworp om de dwarsbalk. Trek hem goed aan. Klaar.', 'slot', 100],
    ],
  },
  woelen: {
    label: 'Woelen, slag voor slag', begin: 'De slagen van deze kruissjorring liggen er al, maar nog een beetje los.',
    kader: [1, 0, 24, 21], blikken: [[0.35, 0.17], [0.35, 0.17], [0.35, 0.17], [0.35, 0.17]],
    stappen: [
      ['Eén', 'Sla het touw tussen de palen door, om de slagen heen. Trek het hard aan: de slagen schuiven naar elkaar toe.', (s) => s.woelslag(0), 110],
      ['Twee', 'Leg de tweede woelslag naast de eerste, niet eroverheen. Trek weer hard aan.', (s) => s.woelslag(1), 100],
      ['Drie', 'Nog een keer. De slagen staan nu strak. Maak daarna de sjorring af met een mastworp.', (s) => s.woelslag(2), 100],
    ],
  },
  steigersjorring: {
    label: 'Een steigersjorring leggen', begin: 'Je hebt twee palen strak naast elkaar. Neem het midden van het touw.',
    kader: [0.5, 5, 26, 23], blikken: [[0.3, 0.15], [0.3, 0.15], [0.3, 0.15], [0.3, 0.15], [0.3, 0.15]],
    stappen: [
      ['Maak vast', 'Leg met het midden van het touw een mastworp om beide palen. Aan elke kant houd je een even lang eind over.', 0, 100],
      ['Slagen', 'Sla het ene eind om beide palen. Sla dan het andere eind er andersom overheen, zodat het de vorige slag vastklemt. Ga zo om de beurt door. Aan de voorkant kruisen de einden elkaar, aan de achterkant liggen ze naast elkaar.', 1, 540],
      ['Knoop', 'Knoop de twee einden aan elkaar met een platte knoop. Trek hem goed aan.', 2, 110],
      ['Wiggen', 'Sla aan de voorkant en aan de achterkant een wig tussen de palen en het touw, van boven naar beneden. Nu staat alles strak. Klaar.', 3, 140],
    ],
  },
  'japanse-kruissjorring': {
    label: 'Een Japanse kruissjorring leggen', begin: 'Je hebt een staande paal, met de dwarsbalk ervoor. Neem het midden van het touw.',
    kader: [0, 1.5, 28, 24.5], blikken: [[0.3, -0.35], [0.3, -0.35], [0.3, 0.15], [0.3, 0.15], [0.3, 0.15]],
    stappen: [
      ['Midden', 'Leg het midden van het touw achter de staande paal, onder de dwarsbalk.', 0, 50],
      ['Slagen', 'Haal het linker eind schuin over de balk naar rechts. Pak nu beide einden samen. Sla ze achter de paal langs en links voor de balk naar beneden. Ga zo nog een keer rond.', 1, 480],
      ['Woelen', 'Haal de einden uit elkaar. Woel met het ene eind linksom en met het andere rechtsom, tussen de balk en de paal door. Trek hard aan.', 2, 170],
      ['Knoop', 'Knoop de einden aan elkaar met een platte knoop. Klaar.', 3, 100],
    ],
  },
  'filipijnse-diagonaalsjorring': {
    label: 'Een Filipijnse diagonaalsjorring leggen', begin: 'Je hebt twee palen die elkaar schuin kruisen. Neem het midden van het touw.',
    kader: [0, 1, 29, 25.4], blikken: [[0.15, 0.15], [0.15, 0.15], [0.15, 0.15], [0.15, 0.15], [0.15, 0.15]],
    stappen: [
      ['Lus', 'Leg het midden van het touw als een lus over de palen. Haal beide einden door de grootste hoeken om de palen heen en steek ze door de lus. Trek ze terug: zo trek je de palen naar elkaar toe.', 0, 170],
      ['Slagen', 'Houd de einden naast elkaar. Leg een slag door de grootste hoeken, en dan twee slagen door de kleinste hoeken.', 1, 420],
      ['Woelen', 'Haal de einden uit elkaar. Woel met het ene eind linksom en met het andere rechtsom, tussen de palen door. Trek hard aan.', 2, 170],
      ['Knoop', 'Knoop de einden aan elkaar met een platte knoop. Klaar.', 3, 100],
    ],
  },
  polypedestrasjorring: {
    label: 'Een polypedestrasjorring leggen', begin: 'Je kijkt van boven op de koppen van vier palen. Ze vormen een vierkant, met ruimte ertussen.',
    kader: [0, 1, 34, 29.6], blikken: [[0.25, 1.32], [0.25, 1.32], [0.25, 1.32], [0.25, 1.32], [0.25, 1.32], [0.25, 1.32]],
    stappen: [
      ['Maak vast', 'Leg een mastworp om de eerste paal. Zet hem vast met een platte knoop: die zie je hier niet.', 0, 110],
      ['Eén rondje', 'Ga een keer om elke paal heen, buitenom. In het midden zie je een vierkant.', 1, 200],
      ['Nog twee', 'Ga nog twee keer op dezelfde manier rond. Nu liggen er drie slagen om elke paal.', 2, 340],
      ['Woelen', 'Woel drie keer om het bundeltje naast de eerste paal, van de paal naar het midden. Leg een extra slag om de volgende paal en woel daar ook drie keer. Bij de laatste paal woel je van het midden naar de paal toe.', 3, 800],
      ['Maak af', 'Maak het af met een mastworp om de laatste paal. Klaar.', 4, 110],
    ],
  },
  slingersjorring: {
    label: 'Een slingersjorring leggen', begin: 'Je hebt twee palen die een eind uit elkaar staan.',
    kader: [0, 0.5, 32, 28], blikken: [[0.2, 0.2], [0.2, 0.2], [0.2, 0.2], [0.2, 0.2], [0.2, 0.2]],
    stappen: [
      ['Timmersteek', 'Leg een timmersteek om de ene paal: haal het korte eind om het lange heen, en draai het een paar keer om zichzelf.', 0, 130],
      ['Slagen', 'Ga vanuit de timmersteek recht naar de andere paal. Leg zo drie slagen om beide palen, van hoog bij de ene naar laag bij de andere.', 1, 420],
      ['Slingeren', 'Ga eerst nog om de paal heen. Slinger het touw dan om de slagen heen, als een spiraal. Trek bij elke slinger hard aan: zo worden de slagen één strakke bundel.', 2, 320],
      ['Maak af', 'Maak het af met twee halve steken om de andere paal. Klaar.', 3, 110],
    ],
  },
  woelsjorring: {
    label: 'Een woelsjorring leggen', begin: 'De vloer ligt op de ligger. Daarbovenop ligt de opsluitrib.',
    kader: [1, 6, 33, 29], blikken: [[0.35, 0.2], [0.35, 0.2], [0.35, 0.2], [0.35, 0.2], [0.35, 0.2], [0.35, 0.2]],
    stappen: [
      ['Lus', 'Sla het touw twee keer om de ligger en de opsluitrib heen. Laat de lus boven de rib ruim.', 0, 180],
      ['Knoop', 'Knoop de einden onder aan de ligger aan elkaar met een platte knoop.', 1, 90],
      ['Stok erin', 'Steek een stok door de lus, boven op de rib. Dat is het woelhout.', 2, 60],
      ['Draai', 'Draai het woelhout rond. De lus draait op en wordt korter. Ga door tot het woelhout strak tegen de rib zit: de rib zit dan stevig op de vloer.', 3, 150],
      ['Zet vast', 'Bind het woelhout met een touwtje aan de rib, zodat het niet terugdraait. Klaar.', 4, 110],
    ],
  },
  achtsjorring: {
    label: 'Een achtsjorring leggen', begin: 'Je hebt drie palen naast elkaar, met een klein stukje ruimte ertussen.',
    kader: [0, 0, 28, 24.5], blikken: [[0.15, 0.12], [0.15, 0.12], [0.15, 0.12], [0.15, 0.12], [0.15, 0.12]],
    stappen: [
      ['Maak vast', `Maak met het korte eind een mastworp om een van de buitenste palen. ${MASTWORP}`, 'mast', 120],
      ['Slagen', 'Ga met het lange eind om en om over en onder de palen door, en dan weer terug. Zo ontstaan er achten. Leg er zes en trek elke slag aan.', 'slagen', 480],
      ['Woelen', 'Woel twee keer tussen de eerste en de middelste paal, om de slagen heen. Woel daarna twee keer tussen de middelste en de laatste paal. Trek elke woelslag hard aan.', 'woel', 320],
      ['Maak af', 'Maak het af met een mastworp om de andere buitenste paal. Trek hem goed aan. Dan kun je de driepoot overeind zetten.', 'slot', 110],
    ],
  },
};

/** What the player needs for a sjorring; `standen` is its file in ./standen/. */
export function sjorring(naam, standen) {
  const { stappen, kader, ...rest } = SJORRINGEN[naam]; const stuk = standen.plan ? maakTwee(naam, standen) : maak(standen);
  return {
    ...rest, kader, strak: kader, wat: 'de sjorring', leg: legSjorring, palen: stuk.palen, h: stuk.h, anker: stuk.anker, kleuren: stuk.kleuren ?? ['a'], r: stuk.r ?? [0.5], tip: stuk.tip ?? [[true, true]], dingen: stuk.dingen,
    stappen: stappen.map(([naam, tekst, beeld, beelden]) => ({ naam, tekst, beeld: typeof beeld === 'function' ? beeld(stuk) : stuk[beeld], beelden })),
  };
}
