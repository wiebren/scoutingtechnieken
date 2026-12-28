// The takelingen, step by step: light twine wound round the end of a rope of three strands. The gewone takeling with a
// loop that pulls the end under the turns, and the zeilmakerstakeling with a needle, whose twine also goes along the
// grooves of the rope. See ./splitsbasis.js; the rope lies along x with its end at the right.
import { deel, staart } from './splitsvormen.js';
import { GR, P, PI, R0, cos, een, glad, klem, knip, legDirect, lengte, meng, omhul, sin, steek, verdeel, vloei, buiging, wikkel } from './splitsbasis.js';

const DRIE = [0, 1, 2]; const G = 0.13;              // half the thickness of the twine
const EIND = 5; const draaiX = (g) => ([x, y, z]) => [x, y * cos(g * GR) - z * sin(g * GR), y * sin(g * GR) + z * cos(g * GR)];
const strengHoek = (j, x) => 120 * j + (360 * x) / P;
const touw = DRIE.map((j) => { const p = []; for (let x = -16; x < EIND - 0.4; x += 0.2) p.push([x, R0 * cos(strengHoek(j, x) * GR), R0 * sin(strengHoek(j, x) * GR)]); return p; });
const bollen = (x) => DRIE.map((j) => { const a = strengHoek(j, Math.min(x, EIND)) * GR; return [R0 * cos(a), R0 * sin(a), 0.5]; });
/** On the rope at x and the side n (0 up, 90 to the front), `op` twine thicknesses above it. */
const opTouw = (x, n, op = 0) => { const r = R0 + 0.5 + G * (1 + 2 * op); return [x, r * cos(n * GR), r * sin(n * GR)]; };
/** On from the last point, straight on the way the twine is wound. */
const raak = (p, n, zin, l, dx) => { const v = p.at(-1); const uit = [...p]; for (let k = 0.5; k < l; k += 0.5) uit.push([v[0] + dx * k, v[1] - zin * sin(n * GR) * k, v[2] + zin * cos(n * GR) * k]); return uit; };

// ---- gewone takeling ----
const N1 = 66; const N2 = 98;                        // the sides the two legs of the loop lie on
const X0 = 4.1; const SPOED = -0.265; const SLAGEN = 8; 
// the turns are done with the twine hanging down behind the rope (KLAAR); on its way to the loop it goes on round, to VERDER
const KLAAR = SLAGEN * 360 + N2 - 262; const VERDER = KLAAR + 80; const LINKS = X0 + (SPOED * VERDER) / 360;
const TIP = 0.75; const TREK = 2.15; const KORT = 10.2;
/** The turns; `d`: how far the loop has been pulled under them. Where it hooks the other end there is one layer more. */
const slagen = (d) => ({ x0: X0, spoed: SPOED, n0: N2, q: G, draai: -1, vorm: (x) => { const dik = glad(1.6 - Math.abs(x - TIP - d - 0.4) / 0.6); return [...bollen(x), ...[N1, (N1 + N2) / 2, N2, N1 - 12].map((n, i) => [...opTouw(x, n, i === 3 ? -0.3 + 0.3 * dik : 1.1 * dik).slice(1), G])]; } });
const wind = slagen(0);
/** From the first turn back: the leg of the loop, its tip, the other leg and the short end; `d`: how far it has been pulled. */
const lus = (d, gaat = 0) => {
  const t = TIP + d; const p = [[X0, ...omhul(slagen(d).vorm(X0), G, N2)], opTouw(X0 - 0.12, N2 + 3, 0.1)]; const hoog = (x) => gaat * glad(1 - Math.abs(x - t - 0.55) / 0.8);
  for (let x = X0 - 0.5; x > t + 0.5; x -= 0.3) p.push(opTouw(x, N2));
  p.push(opTouw(t + 0.3, N2), opTouw(t + 0.08, N2 - 6), opTouw(t, (N1 + N2) / 2), opTouw(t + 0.08, N1 + 6, gaat * 0.5), opTouw(t + 0.3, N1, gaat * 0.9));
  for (let x = t + 0.6; x < EIND + 0.1; x += 0.3) p.push(opTouw(x, N1, hoog(x)));
  return knip(staart(vloei(p, 4), een([0.8, -0.35, 0.35]), 8, 2, 0.8), KORT)[0].toReversed();
};
const WIND = wikkel(wind, KLAAR); const LANG = lengte(WIND) + 11.6;
/** The long end from VERDER on: up through the loop, the way it was wound, over the lower leg and under the upper one. */
const doorLus = (d) => {
  const t = TIP + d; const k = klem(d / 1.2); const h = meng(t + 0.62, t + 0.5, k); const u = glad((h - LINKS + 0.25) / 0.5); // u: the twine has to go in under the turns
  return staart(vloei([wikkel(slagen(d), VERDER).at(-1), opTouw(LINKS - 0.05, 154, 0.05), opTouw(LINKS - 0.1, meng(124, 128, u), 0.1), opTouw(meng((LINKS - 0.1 + h) / 2, LINKS - 0.08, u), N2 + meng(12, 13, u), meng(0.6, 0, u)), ...(u > 0 ? [opTouw(meng((LINKS - 0.1 + 3 * h) / 4, LINKS + 0.12, u), N2 + meng(5, 3, u), meng(0.85, 0, u))] : []), opTouw(h, N2, 1), opTouw(t + 0.42, 84, 0.7), opTouw(t + 0.45, N1, 0), opTouw(meng(t + 0.4, LINKS - 0.1, k), meng(48, 56, k), 0), opTouw(meng(t + 0.25, LINKS - 0.45, k), meng(32, 48, k), 0.6)], 6), een([-0.5, 0.75, 0.3]), 10, 1.6, 0.4);
};
/** Like steek(), for twine that comes from behind the rope: what is not through yet hangs below the rope in a bight, the way
 *  back up left of the way down, and never in the rope. */
const omlaag = (weg, L, a, e, door) => {
  const [vast, rest] = knip(weg, a); const [tussen, verder] = knip(rest, e - a); const q = Math.min(door, L - e); const l = L - a - q; const recht = verdeel(tussen, 60);
  const lijn = (H) => recht.map(([x, y, z], i) => {
    const s = i / 59; const h = H * klem(sin(PI * s)) ** 0.8; const v = [x - Math.min(0.5 * H, 2.1) * sin(PI * s ** 1.7), y - h, z + 0.12 * h]; const straal = Math.hypot(v[1], v[2]); const m = R0 + 0.5 + G;
    return straal < m && H > 0 ? [v[0], (v[1] * m) / straal, (v[2] * m) / straal] : v;
  });
  let [laag, hoog] = [0, l]; for (let i = 0; i < 18; i++) { const h = (laag + hoog) / 2; if (lengte(lijn(h)) < l) laag = h; else hoog = h; }
  return [...vast, ...lijn(laag).slice(1), ...(q > 0.02 ? knip(verder, q)[0].slice(1) : [])];
};
const garenTot = (tot, d, gaat, vrij) => [...lus(d, gaat).slice(0, -1), ...knip([...wikkel(slagen(d), tot).slice(0, -1), ...(vrij ?? raak(wikkel(wind, tot).slice(-1), N2 - tot, -1, 90, -0.03))], LANG)[0]];
const L_VRIJ = LANG - lengte(WIND);
const tBeeld = (garen, hand = []) => ({ p: [...touw, garen], hand });
const TOTAAL = KORT + LANG;
/** Cut on both sides of the turns: what stays, and the two pieces that fall. */
const tAf = (val) => {
  const p = knip(garenTot(VERDER, TREK, 1, doorLus(TREK)), TOTAAL)[0]; const eerst = p.findIndex((q) => q[0] < X0 + 0.42);
  const a = lengte(p.slice(0, eerst + 1)); let i = p.length - 1; while (p[i][0] < LINKS - 0.42) i--; const b = lengte(p.slice(0, i + 1)); const [x, r] = knip(p, a); const [m, y] = knip(r, b - a); const valt = (q, g) => q.map(([u, v, z]) => [u + g * val, v - 13 * val * val, z + 0.4 * val]);
  return { heel: p, stomp: m, stuk: [valt(x, 0.6), valt(y, -0.5)] };
};
const T0 = tAf(0); const extraT = (vorm) => (f) => { const b = vorm(f); return { ...b, p: [...b.p, T0.stomp, ...T0.stuk], weg: [false, false, false, false, true, true, true] }; };
const KLEUR = ['a', 'a', 'a'];
export const takeling = {
  label: 'Een takeling leggen', wat: 'de takeling', leg: legDirect, strengen: true, greepMaat: 0.32, fijn: 0.2, kader: [2.6, 0, 13, 9.75], strak: [2.6, 0, 11.4, 8.55],
  kleuren: [...KLEUR, 'garen', 'garen', 'garen', 'garen'], r: [0.5, 0.5, 0.5, G, G, G, G], tip: [...DRIE.map(() => [false, true]), ...Array(4).fill([true, true])], kaal: Array(7).fill(true),
  begin: 'Leg een lus van het garen in de lengte op het touw, vlak bij het eind. De lus wijst van het eind af. Het korte eindje steekt voorbij het eind.',
  stappen: [
    { naam: 'Wikkel', tekst: 'Wikkel het lange stuk strak om het touw en over de lus heen, naar de lus toe. Stop als de wikkeling zo breed is als het touw dik is. Het puntje van de lus blijft vrij en het garen hangt naar beneden.', beeld: extraT((f) => tBeeld(garenTot(Math.max(0.01, KLAAR * meng(f, glad(f), 0.6)), 0, 0))), beelden: 190 },
    { naam: 'Door de lus', tekst: 'Haal het garen onder het touw langs naar je toe, dezelfde kant op als je wikkelde. Steek het van onder naar boven door de lus.', beeld: extraT((f) => {
      const weg = [...wikkel(wind, VERDER).slice(Math.ceil(KLAAR / 6), -1), ...doorLus(0)]; weg.unshift(WIND.at(-1)); const e = lengte(weg.slice(0, weg.length - doorLus(0).length)) + 2; const a = 0.6; const g = glad(deel(f, 0, 0.45));
      const vrij = g < 1 ? buiging(knip(raak(WIND.slice(-1), N2 - KLAAR, -1, 12, -0.03), L_VRIJ)[0], omlaag(weg, L_VRIJ, a, e, 0), g) : omlaag(weg, L_VRIJ, a, e, (L_VRIJ - e) * glad(deel(f, 0.45, 1)));
      return tBeeld(garenTot(KLAAR, 0, glad(deel(f, 0.1, 0.4)), vrij), f > 0 && f < 1 ? [vrij.at(-1)] : []);
    }), beelden: 90 },
    { naam: 'Trek aan', tekst: 'Trek aan het korte eindje. De lus trekt het garen mee, tot halverwege onder de wikkeling.', beeld: extraT((f) => { const p = garenTot(VERDER, TREK * glad(f), 1, doorLus(TREK * glad(f))); return tBeeld(p, f > 0 && f < 1 ? [p[3]] : []); }), beelden: 70 },
    { naam: 'Knip af', tekst: 'Knip de eindjes af, vlak bij de wikkeling. Klaar.', beeld: (f) => { const v = deel(f, 0.15, 0.85); const { heel, stomp, stuk } = tAf(v); return { p: [...touw, heel, stomp, ...stuk], weg: [false, false, false, true, false, v >= 1, v >= 1] }; }, beelden: 60 },
  ],
};

// ---- zeilmakerstakeling: with a needle ----
const Z0 = 1.35; const ZS = 0.265; const ZN = 8; const ZR = Z0 + ZS * ZN; const NAALD = 2.4;
/** The groove between strand j and the next one at x, as a side (0 up, 90 to the front). */
const groef = (j, x) => strengHoek(j, x) + 60;
const zHoog = R0 + 0.5 + G;                          // twine on the rope
const op = (x, r, n) => [x, r * cos(n * GR), r * sin(n * GR)];
/** Under strand j from the groove before it to the groove after it (`zin` 1) at x. */
const onder = (j, x, zin = 1) => { const a = strengHoek(j, x); return [[1.02, -60], [0.62, -57], [0.2, -45], [0.1, 0], [0.2, 45], [0.62, 57], [1.02, 60]].map(([r, d]) => op(x, r, a + zin * d)); };
const zWind = { x0: Z0, spoed: ZS, n0: 0, q: G, draai: 1, vorm: (x) => [...bollen(x), [...op(x, zHoog - 0.02, zKort).slice(1), G]] };
/** The stitch it starts with comes out in the groove after strand 0; the short end goes under the turns, along x. */
const Z_IN = Z0 - 0.22; const zKort = groef(2, Z_IN) - 30;
const zUit = groef(0, Z_IN);
zWind.n0 = zUit + 26; const Z_TOT = (() => { let g = ZN * 360; const doel = groef(0, ZR + 0.2) - 24; while ((((zWind.n0 + g - doel) % 360) + 360) % 360 > 6) g += 3; return g; })();
const zWikkel = (tot) => wikkel(zWind, tot);
/** How far from the middle the turns lie at the side n: they go straight from strand to strand, so closer in at a groove. */
const opWikkel = (x, n) => { const b = bollen(x); let r = 9; for (let d = -80; d <= 80; d += 4) { const f = (n + d) * GR; r = Math.min(r, (Math.max(...b.map(([y, z, s]) => y * cos(f) + z * sin(f) + s)) + G) / cos(d * GR)); } return r; };
const IN_GROEF = 0.8;                                // twine pulled into the groove, beside the turns
/** Along the groove after strand j, over the turns, from the one side to the other; `strak` 0..1: how tight it lies. */
const langs = (j, naarLinks, strak) => { const p = []; const [a, b] = [Z0 - 0.24, ZR + 0.24]; for (let i = 0; i <= 12; i++) { const x = naarLinks ? meng(b, a, i / 12) : meng(a, b, i / 12); const h = glad(Math.min(i, 12 - i) / 1.6); const los = meng(zHoog, zHoog + 2 * G + 0.02, h); const vast = meng(IN_GROEF, opWikkel(x, groef(j, x)) + 2.15 * G, glad(Math.min(i, 12 - i) / 1.1)); p.push(op(x, meng(los, vast, strak), groef(j, x))); } return p; };
const X_L = Z0 - 0.3; const X_R = ZR + 0.3;
/** The way of the twine, in parts that go on from each other: the stitch it starts with, the turns, and then three times
 *  along a groove and under the next strand. */
const rijg = (...l) => l.flatMap((p, i) => (i ? p.slice(1) : p));
const Z_KORT = [1.9, 1.5, 1.1, 0.7, 0.35, 0].map((d) => op(Z_IN + 0.12 + d, zHoog, zKort));
const Z_START = vloei([...Z_KORT, op(Z_IN + 0.02, zHoog - 0.02, zKort + 14), ...onder(0, Z_IN)], 6);
const W1 = rijg(Z_START, vloei([Z_START.at(-1), zWikkel(0.01)[0]], 4)); const W2 = rijg(W1, zWikkel(Z_TOT));
const Z_STEKEN = (() => {
  let klaar = W2; return DRIE.map((k) => {
    // `naarGroef` and `onderdoor` as they are laid, and pulled tight (`vast`)
    const links = k !== 1; const x = links ? X_L - (k ? 0.24 : 0) : X_R; const eind = klaar.at(-1);
    const leg = (strak) => {
      const begin = k ? [] : [op(X_R - 0.05, meng(zHoog, 0.95, strak), groef(0, X_R) - 10)]; const naarGroef = vloei([eind, ...begin, ...langs(k, links, strak)], 6);
      const o = onder(k + 1, x); if (strak) { o[0] = op(x, meng(1.02, IN_GROEF, strak), groef(k, x)); o[6] = op(x, meng(1.02, IN_GROEF, strak), groef(k + 1, x)); }
      return { naarGroef, onderdoor: vloei([naarGroef.at(-1), ...o], 6) };
    };
    const { naarGroef, onderdoor } = leg(0); const vast = leg(1);
    const s = { klaar, naarGroef, onderdoor, leg, vast, x, uitN: groef(k, x), inN: groef(k + 1, x), dx: links ? -0.5 : 0.5 }; klaar = rijg(klaar, vast.naarGroef, vast.onderdoor); return s;
  });
})();
const W6 = (() => { const s = Z_STEKEN[2]; return rijg(s.klaar, s.vast.naarGroef, s.vast.onderdoor); })();
const Z_LANG = lengte(W6) + 3.4;
/** The free end from the last point: away from the rope at the side n. */
const vrijUit = (p, n, dx, l = 40) => staart(p, een([dx, cos(n * GR), sin(n * GR)]), l, 1.4);
/** Twine and needle: the needle is the last bit of the line. */
const zBeeld = (rho, lijn, hand) => {
  const w = draaiX(rho); const [g, rest] = knip(lijn, Z_LANG); const n = knip(rest, NAALD)[0];
  return { p: [...touw, g, n].map((p) => p.map(w)), hand: hand ? [w(g.at(-1))] : [] };
};
// how the rope is turned, so that what happens is in front: per stitch first the groove, then the strand it goes under
const RH1 = 80 - strengHoek(0, Z_IN); const RHO = DRIE.map((k) => [85 - groef(k, (X_L + X_R) / 2), 85 - strengHoek(k + 1, Z_STEKEN[k].x)]);
/** Twine that is still on its way to the groove stays outside the rope and the turns. */
const erbuiten = (p) => p.map((q, i) => {
  if (!i || q[0] > EIND) return q; const h = glad(Math.min(q[0] - X_L, X_R - q[0]) / 0.45); const r = Math.hypot(q[1], q[2]); const m = zHoog + (2 * G + 0.02) * h;
  return r >= m || r < 0.01 ? q : [q[0], (q[1] * m) / r, (q[2] * m) / r];
});
/** Stitch k: the twine is laid in the groove, and led under the next strand with the needle. `oud`: the free end before that. */
const zSteek = (k, f, oud, rho0) => {
  const s = Z_STEKEN[k]; const [a, b] = [glad(deel(f, 0, 0.32)), glad(deel(f, 0.36, 0.62))]; const L = Z_LANG + NAALD - lengte(s.klaar);
  const [r1, r2] = RHO[k]; const rho = meng(meng(rho0, r1, a), r2, b); const inGroef = vrijUit(s.naarGroef, s.uitN, s.dx * 1.6);
  if (b <= 0) return { rho, lijn: rijg(s.klaar, (a > 0 && a < 1 ? erbuiten : (p) => p)(buiging(knip(oud, L)[0], knip(inGroef, L)[0], a, 400))) };
  // all of it through: a last pull, and the twine lies tight in the groove
  if (f > 0.84) { const t = s.leg(glad(deel(f, 0.84, 1))); return { rho, lijn: rijg(s.klaar, knip(vrijUit(rijg(t.naarGroef, t.onderdoor), s.inN, s.dx * 0.7), L)[0]) }; }
  const weg = vrijUit(rijg(s.naarGroef, s.onderdoor), s.inN, s.dx * 0.7); const e = lengte(s.naarGroef) + 0.22; const st = (q) => steek(weg, L, e - 0.6, e, een([s.dx * 0.5, cos(s.uitN * GR), sin(s.uitN * GR)]), q);
  return { rho, lijn: rijg(s.klaar, b < 1 ? buiging(knip(inGroef, L)[0], st(0), b, 200) : st((L - e) * glad(deel(f, 0.62, 0.84)))) };
};
const zVrij = (k) => { const s = Z_STEKEN[k]; return vrijUit(rijg(s.vast.naarGroef, s.vast.onderdoor).slice(-3), s.inN, s.dx * 0.7).slice(2); };
const zWindBeeld = (f, rho) => { const tot = Math.max(0.01, Z_TOT * meng(f, glad(f), 0.6)); const p = zWikkel(tot); return zBeeld(rho, [...W1, ...p.slice(1, -1), ...raak(p.slice(-1), zWind.n0 + tot, 1, 110, 0.03)]); };
const zAf = (val) => {
  const lijn = knip(rijg(W6, zVrij(2)), Z_LANG)[0]; const [m, r] = knip(lijn, lengte(W6) + 0.22); const w = draaiX(RHO[2][1]);
  return { stomp: m.map(w), stuk: r.map(w).map(([x, y, z]) => [x - 0.4 * val, y - 13 * val * val, z + 0.4 * val]) };
};
const Z_AF = zAf(0); const zMet = (vorm) => (f) => { const b = vorm(f); return { ...b, p: [...b.p, Z_AF.stomp, Z_AF.stuk], weg: [false, false, false, false, false, true, true] }; };
const zStap = (f, k, oud, rho0) => { const { rho, lijn } = zSteek(k, f, oud, rho0); return zBeeld(rho, lijn, f > 0.3 && f < 1); };
export const zeilmakerstakeling = {
  label: 'Een genaaide takeling maken', wat: 'de takeling', leg: legDirect, strengen: true, greepMaat: 0.32, fijn: 0.2, kader: [2.4, 0, 14, 10.5], strak: [2.6, 0, 10.4, 7.8],
  kleuren: [...KLEUR, 'garen', 'ring', 'garen', 'garen'], r: [0.5, 0.5, 0.5, G, 0.1, G, G], tip: [...DRIE.map(() => [false, true]), ...Array(4).fill([true, true])], kaal: Array(7).fill(true),
  begin: 'Je hebt geslagen touw nodig, en een naald met garen. Steek de naald onder een streng door en laat een kort eindje over.',
  stappen: [
    { naam: 'Wikkel', tekst: 'Wikkel het garen strak om het touw en over het korte eindje heen, naar het eind van het touw toe.', beeld: zMet((f) => zWindBeeld(f, RH1)), beelden: 190 },
    { naam: 'In de groef', tekst: 'Leg het garen in een groef tussen twee strengen, schuin over de wikkeling heen. Steek de naald dan onder de volgende streng door. Trek hard aan, tot het garen strak in de groef ligt.', beeld: zMet((f) => zStap(f, 0, raak(W2.slice(-1), zWind.n0 + Z_TOT, 1, 110, 0.03), RH1)), beelden: 175 },
    { naam: 'Alle groeven', tekst: 'Leg het garen door de volgende groef terug, en steek weer onder een streng door. Trek elke keer strak aan. Ga zo door tot er in elke groef garen ligt.', beeld: zMet((f) => (f <= 0.5 ? zStap(f * 2, 1, zVrij(0), RHO[0][1]) : zStap(f * 2 - 1, 2, zVrij(1), RHO[1][1]))), beelden: 320 },
    { naam: 'Knip af', tekst: 'Knip het garen af, vlak bij het touw. Klaar.', beeld: (f) => { const v = deel(f, 0.15, 0.85); const { stomp, stuk } = zAf(v); const b = zBeeld(RHO[2][1], [...rijg(W6, zVrij(2))]); return { p: [...b.p, stomp, stuk], weg: [false, false, false, true, true, false, v >= 1] }; }, beelden: 60 },
  ],
};
export const TAKELINGEN = { takeling, zeilmakerstakeling };
