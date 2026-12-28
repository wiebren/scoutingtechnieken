// The splices, step by step: the eindsplits. Each step gives the shape of all strands at a point f (0..1) of it.
// See ./splitsbasis.js for how a strand is led under another one.
import { D, GR, P, PI, R0, TEGEN, af, cos, een, glad, klem, knip, legDirect, lengte, meng, min, mengP, plus, ronder, sin, steek, verdeel, vlecht, vloei, vorming, wikkel } from './splitsbasis.js';

const DRIE = [0, 1, 2];
/** On from the end of a line, bending towards direction `u` within `boog`, `l` long. */
export function staart(p, u, l, boog = 2.6, zak = 0) {
  const t0 = een(min(p.at(-1), p.at(-2))); const uit = [...p]; let q = p.at(-1);
  for (let x = 0; x < l; x += 0.25) { const g = glad(x / boog); const t = een(mengP(t0, plus(u, [0, -zak * (x / l), 0]), g)); q = plus(q, t, 0.25); uit.push(q); }
  return uit;
}
/** A part of a step: 0 before a, 1 after b. */
export const deel = (f, a, b) => klem((f - a) / (b - a));

// ---- eindsplits: the rope stands up, the end at the top; the tucks go down ----
const VRIJ = 26;                                  // the length of a strand that is unlaid
const TOP = -0.7;                                 // the top of the rope that stays laid, in s
const ONDER = 28;
const E = vlecht('over');
/** [r, angle, s] to the picture; `rho`: how far the rope has been turned in the hand, or the splice as it is now (eStand). */
const inE = (rho) => (rho.plek ? rho.plek : ([r, a, s]) => [r * cos((a + rho) * GR), -s, r * sin((a + rho) * GR)]);
/** Where round n of the tucks ends; the first one begins at the side of the crown. */
const RONDE = [-1.5, 2 * D, 4 * D, 6 * D];
const KORT = 0.18; const RUIM = 0.16;            // a tight round is this much shorter than the strands lie by themselves, one that is not tight yet this much longer
const SCHEEF = (360 / P) * (1 - TEGEN) / 2;       // and the lay changes this much: then both ways slant the same
const ZAK = [0.88, 20]; const ZAK_BIJ = [-1.05, 0.68];  // the first pull brings the crown down onto the first tucks: between these places this much of the length goes, and it turns this much more
/**
 * The splice with the ends led in up to round `in` and pulled tight up to round `strak` (1.5: halfway round 2). Pulled
 * tight, a round gets shorter, the tucked strands lie close to the rope, and the rope untwists there until the tucked
 * strands go round as steeply as its own: the crown turns along, the rope below stays as it is.
 */
const eStand = (rho, led, strak) => {
  const ST = 0.1; const S0 = -4; const N = Math.round((ONDER - S0) / ST) + 2; const [hoek, hoog, wijd] = [[0], [0], []];
  for (let i = 0; i < N; i++) {
    const s = S0 + i * ST; let [los, vast] = [0, 0];
    for (let n = 1; n <= 3; n++) { const w = glad((s - RONDE[n - 1]) / 1.2 + 0.5) - glad((s - RONDE[n]) / 1.2 + 0.5); const t = klem(strak - n + 1); los += w * klem(led - n + 1) * (1 - t); vast += w * t; }
    const zak = klem(strak) * (glad((s - ZAK_BIJ[0]) / 0.8 + 0.5) - glad((s - ZAK_BIJ[1]) / 0.8 + 0.5));
    wijd.push(los); hoek.push(hoek[i] - (SCHEEF * vast + ZAK[1] * zak) * ST); hoog.push(hoog[i] + (RUIM * los - KORT * vast * (1 - zak) - ZAK[0] * zak) * ST);
  }
  const op = (l, s) => { const x = Math.min(N - 1.001, Math.max(0, (s - S0) / ST)); const i = Math.floor(x); return meng(l[i], l[i + 1], x - i); };
  return { rho, wijd: (s) => op(wijd, s), plek: ([r, a, s]) => { const g = (a + rho + op(hoek, s) - hoek[N]) * GR; return [r * cos(g), -s - op(hoog, s), r * sin(g)]; } };
};
/** The crown, in [r, angle back from where the strand comes up, height above the top of the rope]: pulled tight, and still
 *  loose. Each strand comes up at the outside, over the end of the one before it, across the top, and out under the bend of
 *  the next one: the same crown as in the kroonplatting, with three strands. */
const KROON = [[0.6, -18, -0.3], [0.64, 0, 0.02], [0.8, 5.5, 0.21], [1.49, -9.1, 0.95], [1.67, -0.6, 1.91], [1.23, 23.2, 2.4], [0.83, 61.9, 2.29], [0.69, 125.6, 1.6], [1.21, 156.1, 1.14], [1.54, 159, 0.56], [1.58, 153.4, -0.39], [1.54, 150, -1.1]];
const KROON_LOS = [[0.6, -18, -0.3], [0.64, 0, 0.02], [0.82, 4.5, 0.34], [1.92, -7.7, 1.33], [2.6, 17.7, 3.1], [2.14, 41.3, 3.65], [1.25, 82.6, 3.22], [1.08, 150.6, 2.18], [1.74, 162.2, 1.43], [2.09, 158.6, 0.74], [2.15, 151, -0.09], [2.24, 150, -1]];
const eHoek = (k) => 120 * k + (360 * TOP) / P;
const kroon = (k, los) => KROON.map((q, i) => { const [r, a, h] = mengP(q, KROON_LOS[i], los); return [r, eHoek(k) - a, TOP - h]; });
/** The crown and what is tucked, up to `tot`, in the picture; `los`: how loose the crown still is. */
const eWeg = (k, rho, tot, los = 0) => {
  const i = (k + 1) % 3; const p = kroon(k, los); const draai = Math.round((p.at(-1)[1] - E.streng(i, D / 2)[1]) / 360) * 360;
  for (let s = D / 2; s < tot + 0.01; s += D / 6) { const [r, a, z] = E.streng(i, s); p.push([r + los * 0.7 + (rho.wijd ? 0.45 * rho.wijd(s) * klem(r - 1) : 0), a + draai, z]); }
  return vloei(p.map(inE(rho)), 5);
};
const naarBuiten = (p, uit, neer) => { const q = p.at(-1); const m = Math.hypot(q[0], q[2]) || 1; return een([(q[0] / m) * uit, -neer, (q[2] / m) * uit]); };
/** The whole of strand k with `n` tucks done (0, 1, 2, 3), its end sticking out; `trek` 0..1: it is being pulled up. */
const eKlaar = (k, rho, n, los = 0, trek = 0) => { const p = eWeg(k, rho, n ? 2 * n * D : D * 0.62, los); const lijn = staart(p, n ? naarBuiten(p, 0.85, 0.5 - 1.3 * trek) : naarBuiten(p, 0.3 + 0.7 * los, 1), VRIJ);
  if (!los) return lijn; const rond = ronder(lijn, 30, (i) => i < 8); return lijn.map((q, i) => mengP(q, rond[i], los)); };   // loose: in round bends
/** Strand k unlaid down to `u` above the top of the rope. */
const eVrij = (k, u, rho) => {
  const p = []; const A = (h) => 120 * k + (360 * (TOP - h)) / P;
  for (let h = 0; h < u; h += 0.25) p.push([R0, A(h), TOP - h]);
  let [r, h] = [R0, u]; for (let x = 0; x < VRIJ + 1; x += 0.25) { p.push([r, A(u), TOP - h]); const t = GR * meng(4, 34, glad(x / 9)); r += 0.25 * sin(t); h += 0.25 * cos(t); }
  return p.map(inE(rho));
};
/** Tuck n (1, 2, 3) of strand k: under the next strand of the rope. */
const eSteek = (k, rho, n, f) => {
  const m = 2 * n - 1; const weg = eKlaar(k, rho, n); const oud = eKlaar(k, rho, n - 1);
  const a = lengte(eWeg(k, rho, E.kruis(m - 1))); const e = lengte(eWeg(k, rho, E.kruis(m) - 0.42 * D)); const v = naarBuiten(eWeg(k, rho, E.kruis(m - 1)), 1, 0.1);
  const g = glad(deel(f, 0, 0.42)); const q = (VRIJ - e) * glad(deel(f, 0.42, 1));
  return g < 1 ? vorming(knip(oud, VRIJ)[0], steek(weg, VRIJ, a, e, v, 0), g, v.map((c) => c * 2.6), a / VRIJ) : steek(weg, VRIJ, a, e, v, q);
};
/** All strands: the rope below, and the end of each strand by `eind(k)`; `op(i, m)`: which strands of the rope are lifted. */
const eBeeld = (rho, eind, op, hand) => {
  const p = DRIE.map((k) => {
    const touw = []; for (let s = ONDER; s > TOP + 0.3; s -= 0.25) touw.push(inE(rho)(E.touw(k, s, op)));
    return [...touw, ...knip(eind(k), VRIJ)[0]];
  });
  return { p, hand };
};
const nul = () => 0;
const STOMP = 0.55;
const eGekort = (k, rho) => eKlaar(k, rho, 3);
/** The angle to turn the rope to, so tuck 1 of strand k is in front. */
const R1 = (k) => 118 - (E.streng((k + 1) % 3, E.kruis(1))[1]);
const R_KROON = R1(0) - 0;
const over = (f, a, b) => glad(deel(f, a, b));
/** How far the strand of the rope is lifted while an end is led under it (0..1 of a tuck): a little more than it stays. */
const open = (g) => over(g, 0.04, 0.34) * (1 + 0.35 * (1 - over(g, 0.6, 1)));
const tip = (p) => [p.at(-1)];

/** A strand laid from `p` into the shape `q`: it takes that shape from its foot on, and the rest of it swings along
 *  straight; `hoog`: held up on the way, over what lies there. */
const leggen = (p, q, g, hoog = 0, n = 160) => {
  if (g >= 1) return q;
  const [a, b] = [verdeel(p, n), verdeel(q, n)]; const kant = (l) => l.slice(1).map((v, i) => een(min(v, l[i]))); const [u, v] = [kant(a), kant(b)];
  const bocht = [0]; for (let i = 1; i < v.length; i++) bocht.push(bocht.at(-1) + Math.acos(Math.min(1, v[i][0] * v[i - 1][0] + v[i][1] * v[i - 1][1] + v[i][2] * v[i - 1][2])));
  const tot = g * bocht.at(-1); let x = bocht.findIndex((w) => w > tot); if (x < 1) x = bocht.length - 1;
  const voor = een(mengP(v[x - 1], v[x], klem((tot - bocht[x - 1]) / (bocht[x] - bocht[x - 1] || 1)))); const mee = glad(g * 2.5); const uit = [b[0]]; const h = lengte(b) / (n - 1);
  for (let i = 0; i < v.length; i++) uit.push(plus(uit.at(-1), een(mengP(u[i], i < x ? v[i] : een(plus(voor, [0, 1, 0], hoog * sin(PI * g) * glad(((i - x) * h) / 2.5))), mee)), h));
  return uit;
};
const KROON_RIJ = [0, 2, 1];                      // each over the one before; the last also under the first
const HOOG = 3; const E_DOOR = 0;                 // the last one: how high it is held on its way over, and where its tip waits
const SCHUIN = 0.75;                              // the crown is seen from above, this far
/** The picture seen more from above. */
const kantel = (b, t) => { const [c, q] = [cos(t), sin(t)]; const w = ([x, y, z]) => [x, 1 + (y - 1) * c - z * q, (y - 1) * q + z * c]; return { ...b, p: b.p.map((p) => p.map(w)), hand: (b.hand ?? []).map(w) }; };
/** The strand laid out to the side, waiting for its turn: its foot already as in the loose crown. */
const eUit = (k) => { const p = vloei(kroon(k, 1).slice(0, 4).map(inE(R_KROON)), 5); const q = p.at(-1); const m = Math.hypot(q[0], q[2]); return knip(staart(p, [q[0] / m, 0.12, q[2] / m], VRIJ), VRIJ)[0]; };
/** The same movement with the tip going at an even speed; `vorm(g)`: the strand at g. */
const gelijk = (vorm, n = 60) => {
  let ver = null; const maak = () => { let vorige = vorm(0).at(-1); ver = [0]; for (let i = 1; i <= n; i++) { const q = vorm(i / n).at(-1); ver.push(ver.at(-1) + af(q, vorige) + 0.02); vorige = q; } };
  return (f) => { if (!ver) maak(); const doel = klem(f) * ver[n]; let i = 1; while (i < n && ver[i] < doel) i++; return vorm((i - 1 + (doel - ver[i - 1]) / (ver[i] - ver[i - 1])) / n); };
};
const eLeg = KROON_RIJ.map((k, nr) => {
  const doel = () => knip(eKlaar(k, R_KROON, 0, 1), VRIJ)[0]; let uit = null; const van = () => { uit ??= [eUit(k), doel()]; return uit; };
  if (nr < 2) return gelijk((g) => leggen(...van(), g));
  // the last one: a bight over the top, its tip in front of the opening under the bend of the first; then through it
  const tot = (n) => lengte(vloei(kroon(k, 1).slice(0, n).map(inE(R_KROON)), 5)); const a = tot(6); const e = meng(tot(7), tot(8), E_DOOR); const op = [0, 1, 0]; let lus = null;
  const [heen, door] = [gelijk((g) => leggen(van()[0], (lus ??= steek(van()[1], VRIJ, a, e, op, 0)), g, HOOG)), (g) => steek(van()[1], VRIJ, a, e, op, (VRIJ - e) * g)];
  return (g) => (g < 0.5 ? heen(glad(g / 0.5)) : door(glad((g - 0.5) / 0.5)));
});
const eKroonLeg = (f) => {
  const rho = R_KROON; const los = over(f, 0, 0.12); const beurt = [[0.13, 0.34], [0.36, 0.57], [0.59, 1]].map(([a, b]) => deel(f, a, b)); const nr = beurt[2] ? 2 : beurt[1] ? 1 : 0;
  const vormK = (k) => { const i = KROON_RIJ.indexOf(k); return los < 1 ? leggen(knip(eVrij(k, 0, rho), VRIJ)[0], eUit(k), los) : beurt[i] ? eLeg[i](i < 2 ? glad(beurt[i]) : beurt[i]) : eUit(k); };
  return kantel(eBeeld(rho, vormK, nul, beurt[nr] > 0 && beurt[nr] < 1 ? tip(knip(vormK(KROON_RIJ[nr]), VRIJ)[0]) : []), SCHUIN * los);
};
const T_IN = 0.74;                                // after this part of a round the ends are pulled up
const eTrek = (g) => sin(PI * klem(g / 0.9)) ** 0.7;
const eRonde = (f0) => {
  const f = klem(f0 / T_IN); const aan = deel(f0, T_IN, 1);
  if (aan) { const st = eStand(R1(2), 1, glad(aan)); return eBeeld(st, (j) => eKlaar(j, st, 1, 0, eTrek(aan)), (i, m) => (m <= 1 ? 1 : 0)); }
  const k = Math.min(2, Math.floor(f * 3)); const g = f * 3 - k; const draai = over(g, 0, 0.22); const h = deel(g, 0.22, 1);
  const rho = eStand(k ? meng(R1(k - 1), R1(k - 1) - 120, draai) : R1(0), glad(f * 3), 0);
  const op = (i, m) => { const j = (i + 2) % 3; return m <= 1 ? (j < k ? 1 : j === k ? (m ? open(h) : 1) : m ? 0 : 1) : 0; };
  const eind = (j) => (j < k ? eKlaar(j, rho, 1) : j === k && h > 0 ? eSteek(k, rho, 1, h) : eKlaar(j, rho, 0));
  return kantel(eBeeld(rho, eind, op, h > 0 && h < 1 ? tip(knip(eind(k), VRIJ)[0]) : []), k ? 0 : SCHUIN * (1 - draai));
};
const eVerder = (f) => {
  const n = f <= 0.5 ? 2 : 3; const f1 = f <= 0.5 ? f * 2 : f * 2 - 1; const g = klem(f1 / T_IN); const aan = deel(f1, T_IN, 1);
  const st = eStand(R1(2), n - 1 + glad(g), n - 1 + glad(aan)); const op = (i, m) => (m < 2 * n - 2 ? 1 : m < 2 * n ? open(g) : 0);
  return eBeeld(st, (j) => (aan ? eKlaar(j, st, n, 0, eTrek(aan)) : eSteek(j, st, n, g)), op);
};
const HEEL = DRIE.map(() => false); const VOL = [...HEEL, true, true, true, true, true, true];
const met = (b, extra = [], weg = VOL) => ({ ...b, p: [...b.p, ...extra], weg });
/** What is left of each strand after cutting, and the piece that falls. */
const eAf = (val) => {
  const rho = eStand(R1(2), 3, 3); const b = eBeeld(rho, (k) => eGekort(k, rho), () => 1); const l0 = lengte(eWeg(0, rho, 6 * D)) + STOMP;
  const stomp = []; const stuk = [];
  DRIE.forEach((k) => { const vast = b.p[k].length; const [q, r] = knip(knip(eGekort(k, rho), VRIJ)[0], l0); const touw = b.p[k].slice(0, vast - knip(eGekort(k, rho), VRIJ)[0].length); stomp.push([...touw, ...q]); stuk.push(r.map(([x, y, z]) => [x * (1 + 0.15 * val), y - 24 * val * val, z])); });
  return { b, stomp, stuk };
};
const EXTRA = eAf(0);
const eMet = (vorm) => (f) => met(vorm(f), [...EXTRA.stomp, ...EXTRA.stuk]);

export const eindsplits = {
  label: 'Een eindsplits maken', wat: 'de splits', leg: legDirect, strengen: true, boven: 0.3, greepMaat: 0.7, kader: [0, 2, 25, 32], kaders: [[0, 2, 25, 32], [0, 2, 25, 32], [0, -1, 20, 25.6], [0, -2, 18, 23.04], [0, -4, 20, 25.6], [0, -5, 19, 24.32], [0, -5, 16, 20.48]],
  r: Array(9).fill(0.5),
  kleuren: [...'abcabcabc'], tip: [...DRIE.map(() => [false, true]), ...DRIE.map(() => [false, true]), ...DRIE.map(() => [true, true])], kaal: [false, false, false, true, true, true, true, true, true],
  begin: 'Dit is het eind van een touw met drie strengen. Hier heeft elke streng een eigen kleur.',
  stappen: [
    { naam: 'Draai uit', tekst: 'Draai aan het eind de strengen een stukje uit elkaar.', beeld: eMet((f) => eBeeld(R_KROON, (k) => eVrij(k, (1 - glad(f)) * 14, R_KROON), nul)), beelden: 70 },
    { naam: 'Kruisknoop', tekst: 'Leg ze in een kruisknoop: geel opzij, rood over geel heen, en blauw over rood heen. Steek blauw dan door de bocht van geel.', beeld: eMet(eKroonLeg), beelden: 260 },
    { naam: 'Trek strak', tekst: 'Trek de drie strengen om de beurt aan, tot de kruisknoop strak op het touw zit.', beeld: eMet((f) => kantel(eBeeld(R_KROON, (k) => eKlaar(k, R_KROON, 0, 1 - glad(f)), nul), SCHUIN)), beelden: 60 },
    { naam: 'Steek in', tekst: 'Steek elke streng terug in het touw, tegen de slag in: over een streng, onder de volgende door. Draai het touw steeds een stukje verder. Trek dan alle drie de strengen omhoog aan.', beeld: eMet(eRonde), beelden: 280 },
    { naam: 'Nog twee keer', tekst: 'Doe dat met alle drie de strengen nog twee keer. Trek ze na elke ronde omhoog aan. Ze lopen dan net zo schuin als het touw, maar de andere kant op.', beeld: eMet(eVerder), beelden: 210 },
    { naam: 'Knip af', tekst: 'Knip de eindjes af, maar laat een klein puntje zitten. Rol de splits tussen je handen.', beeld: (f) => { const { b, stomp, stuk } = eAf(deel(f, 0.15, 0.85)); return { p: [...b.p, ...stomp, ...stuk], weg: [true, true, true, false, false, false, f > 0.85, f > 0.85, f > 0.85] }; }, beelden: 60 },
  ],
};

// ---- the other two splices: a rope along x, and strands that are led to it and tucked in ----
const draaiX = (g) => ([x, y, z]) => [x, y * cos(g * GR) - z * sin(g * GR), y * sin(g * GR) + z * cos(g * GR)];
/**
 * The same as eStand, for a splice that stays where its tucks begin: the rope beyond it turns and comes closer instead.
 * `ronde`: where the rounds end, in s; `w`: [r, angle, s] to the picture. Gives (led, strak) => { w, wijd }.
 */
const standen = (ronde, w) => (led = 0, strak = 0) => {
  if (!led && !strak) return { w, wijd: () => 0 };
  const ST = 0.1; const N = 260; const [hoek, langs, wijd] = [[0], [0], []];
  for (let i = 0; i < N; i++) {
    const s = i * ST; let [los, vast] = [0, 0];
    for (let n = 1; n <= 3; n++) { const q = glad((s - ronde[n - 1]) / 1.2 + 0.5) - glad((s - ronde[n]) / 1.2 + 0.5); const t = klem(strak - n + 1); los += q * klem(led - n + 1) * (1 - t); vast += q * t; }
    wijd.push(los); hoek.push(hoek[i] - SCHEEF * vast * ST); langs.push(langs[i] + (RUIM * los - KORT * vast) * ST);
  }
  const op = (l, s) => { const x = Math.min(N - 1.001, Math.max(0, s / ST)); const i = Math.floor(x); return meng(l[i], l[i + 1], x - i); };
  return { w: ([r, a, s]) => w([r, a + op(hoek, s), s + op(langs, s)]), wijd: (s) => op(wijd, s) };
};
/**
 * One side of a splice. `V`: the weave; `wereld`: [r, angle, s] to the picture; `as`: the way the tucks go; `begin(i)`: the
 * line that brings strand i to the rope, from its first free point on; all of it for the splice as `st` (standen()) has it now; `s0`: where it comes into the weave.
 */
const kant = ({ V, eerste, as, begin, s0, vrij, los }) => (st) => {
  const wereld = st.w;
  const under = (n) => eerste + 2 * (n - 1);                         // the crossing where tuck n goes under
  const weg = (i, tot) => { const p = begin(i, wereld); const bij = (s) => { const [r, a, z] = V.streng(i, s); p.push(wereld([r + 0.45 * st.wijd(s) * klem(r - 1), a, z])); }; for (let s = s0; s < tot - 0.05; s += D / 6) bij(s); bij(tot); return vloei(p, 5); };
  const uit = (p, r, a) => { const q = p.at(-1); const m = Math.hypot(q[1], q[2]) || 1; return een([as * a, (q[1] / m) * r, (q[2] / m) * r]); };
  const na = (n) => (under(n) + 0.5) * D + D / 2;
  /** Strand i with n tucks done, the rest of it free; `trek` 0..1: it is being pulled up. */
  const klaar = (i, n, trek = 0) => { if (!n) return los(i, wereld); const p = weg(i, na(n)); return staart(p, uit(p, 0.85, 0.5 - 1.3 * trek), vrij); };
  const steekIn = (i, n, f) => {
    const doel = klaar(i, n); const m = under(n); const plek = (s) => lengte(weg(i, s));
    const a = n === 1 ? lengte(vloei(begin(i, wereld).slice(0, -1), 5)) : plek(V.kruis(m - 1)); const e = plek(V.kruis(m) - 0.42 * D);
    const v = uit([wereld(V.streng(i, V.kruis(m) - 0.42 * D))], 1, -0.1); const g = glad(deel(f, 0, 0.42));
    return g < 1 ? vorming(knip(klaar(i, n - 1), vrij)[0], steek(doel, vrij, a, e, v, 0), g, plus(v.map((c) => c * 3), [-as * 1.4, 0, 0]), a / vrij) : steek(doel, vrij, a, e, v, (vrij - e) * glad(deel(f, 0.42, 1)));
  };
  return { klaar, steekIn, lengteVast: (i) => lengte(weg(i, na(3))) };
};
/** How far the strand of the rope is lifted for strand i at crossing m; `n(i)`: the tucks done, plus nu() of the one in hand. */
const lift = (eerste, n) => (i, m) => { const k = n(i); const klaarNu = Math.floor(k + 1e-6); const nr = Math.max(1, Math.ceil((m - eerste) / 2) + 1); return nr <= klaarNu ? 1 : nr === klaarNu + 1 ? (k - klaarNu) / DEEL : 0; };
const DEEL = 0.7; const nu = (g) => DEEL * open(g);
/** The tucks done by a point of a step: strand by strand the first time, all of them together after that. */
const rij = (f, volgorde) => { const w = klem(f) * 3; const nr = Math.min(2, Math.floor(w)); return { k: volgorde[nr], nr, g: w - nr }; };

/** Round n of all strands together, at g of it: led in, and then pulled up. [the round, led, strak, how far it is led in, the pull] */
const ronde = (n, f) => { const g = klem(f / T_IN); const aan = deel(f, T_IN, 1); return { n, g, aan, led: n - 1 + glad(g), strak: n - 1 + glad(aan) }; };
const kap = (p, l, val) => { const [q, r] = knip(p, l); return [q, r.map(([x, y, z]) => [x, y - 24 * val * val, z])]; };

// ---- oogsplits: the end is bent round to an eye, and tucked into the standing part, that goes off to the left ----
const O = vlecht('onder'); const O_VRIJ = 18; const OOG = 21.23; const O_HOEK = 44;
const O_S0 = 0.42; const O_OPEN = 0.76;
/** The middle line of the eye and what comes after it, from where the splice begins; `dicht`: how far it has been bent. */
const oogLijn = (dicht) => {
  const [b, l1, l3] = [28 * GR, 3.5, 1.25]; const l2 = OOG - l1 - l3; const draai = 205 * GR + b; const uit = []; let [x, y, h] = [0, 0, 0]; const d = 0.05;
  for (let u = 0; u <= OOG + O_VRIJ + 2; u += d) {
    uit.push([x, y, h]); const s = u / l1; const w = (u - l1) / l2;
    h += dicht * (u < l1 ? (-b * 30 * s * s * (1 - s) ** 2) / l1 : w < 1 ? (draai * 6 * w * (1 - w)) / l2 : 0) * d; x += cos(h) * d; y += sin(h) * d;
  }
  return (u) => { const i = Math.min(uit.length - 1, Math.max(0, Math.round(u / d))); return uit[i]; };
};
/** A place next to the middle line at u: `r` from it at `hoek`, seen along the line. */
const bijLijn = (lijn, u, r, hoek) => { const [x, y, h] = lijn(u); const a = hoek * GR; const n = r * sin(a); return [x - n * sin(h), y + n * cos(h), r * cos(a)]; };
const oogHoek = (j, u) => 120 * j - 60 * u + O_HOEK;
const oWereld = ([r, a, s]) => [-s, r * sin((a + O_HOEK) * GR), r * cos((a + O_HOEK) * GR)];
/** The strands of the rope: j is tucked as strand O_NAAR[j]. */
const O_NAAR = (() => { const m = [0, 1, 2]; const wijs = (g) => (((g % 360) + 360) % 360); return m.map((j) => { const h = wijs(oogHoek(j, OOG)); const doel = h > 60 && h < 120 ? 90 : h > 180 && h < 270 ? 210 : 330; return m.find((i) => Math.abs(wijs(O.streng(i, D / 2)[1] + O_HOEK - doel + 180) - 180) < 5); }); })();
const dichtOog = oogLijn(1);
/** Where the unlaid strand on top, in front and at the back goes on its way to the rope, in [x, r, angle: 0 in front, 90 on top]. */
const O_WEG = { 90: [[1.1, 1.95, 91], [0.3, 1.45, 94]], 330: [[1.7, 2.35, 48], [0.95, 2.1, 12], [0.25, 1.6, -18]], 210: [[1.7, 2.35, 132], [0.95, 2.15, 178], [0.35, 1.75, 212]] };
const oBegin = (i) => {
  const j = O_NAAR.indexOf(i); const h = ((Math.round((O.streng(i, D / 2)[1] + O_HOEK) / 10) * 10 % 360) + 360) % 360;
  return [bijLijn(dichtOog, OOG, R0, oogHoek(j, OOG)), bijLijn(dichtOog, OOG + 0.5, 0.75, oogHoek(j, OOG)), ...O_WEG[h].map(([x, r, a]) => [x, r * sin(a * GR), r * cos(a * GR)])];
};
/** The three strands unlaid from u on, spread out. */
const oVrij = (lijn, j, u, wijd = 1) => {
  const p = []; for (let s = OOG; s < u; s += 0.25) p.push(bijLijn(lijn, s, R0, oogHoek(j, s)));
  let [r, s] = [R0, Math.max(u, OOG)]; const h = oogHoek(j, s); for (let x = 0; x < O_VRIJ + 1; x += 0.25) { p.push(bijLijn(lijn, s, r, h)); const t = GR * wijd * 30 * glad(x / 8); r += 0.25 * sin(t); s += 0.25 * cos(t); }
  return p;
};
/** The strands of the closed eye before they are tucked: one over the rope, one in front of it and one behind it. */
const oLos = (i) => { const p = vloei(oBegin(i).slice(0, -1), 5); const q = p.at(-1); const m = Math.hypot(q[1], q[2]); return staart(p, een([-1, (0.4 * q[1]) / m, (0.4 * q[2]) / m]), O_VRIJ); };
/** What is fast to the end of the closed eye, when the eye is still more open. */
const meeOog = (lijn) => { const [x0, y0, h0] = dichtOog(OOG); const [x1, y1, h1] = lijn(OOG); const [c, s] = [cos(h1 - h0), sin(h1 - h0)]; return ([x, y, z]) => [x1 + c * (x - x0) - s * (y - y0), y1 + s * (x - x0) + c * (y - y0), z]; };
const oStand = standen([-0.5, D, 3 * D, 5 * D], oWereld); const O_LOS = oStand();
const oKant = kant({ V: O, eerste: 0, as: -1, begin: oBegin, s0: O_S0, vrij: O_VRIJ, los: (i) => oLos(i) });
const oBeeld = (rho, lijn, eind, n = () => 0, hand = [], st = O_LOS) => {
  const op = lift(0, n); const w = draaiX(rho); const p = DRIE.map((j) => {
    const touw = []; for (let s = 26; s > 0; s -= 0.25) touw.push(st.w(O.touw(j, s, op)));
    for (let u = 0; u < OOG - 0.1; u += 0.25) touw.push(bijLijn(lijn, u, R0, oogHoek(j, u)));
    return [...touw, ...knip(eind(j), O_VRIJ)[0]].map(w);
  });
  return { p, hand: hand.map(w) };
};
const O_RIJ = [90, 330, 210].map((g) => DRIE.find((i) => (((Math.round((O.streng(i, D / 2)[1] + O_HOEK) / 10) * 10) % 360) + 360) % 360 === g));   // the middle one first, then in front, then at the back
const O_DRAAI = [38, 0, -165];
const oRonde = (f0) => {
  const f = klem(f0 / T_IN); const aan = deel(f0, T_IN, 1); const st = oStand(glad(f), glad(aan)); const zij = oKant(st);
  if (aan) return oBeeld(O_DRAAI[2], dichtOog, (j) => zij.klaar(O_NAAR[j], 1, eTrek(aan)), () => 1, [], st);
  const { k, nr, g } = rij(f, O_RIJ); const draai = glad(deel(g, 0, 0.22)); const rho = nr ? meng(O_DRAAI[nr - 1], O_DRAAI[nr], draai) : O_DRAAI[0] * draai; const h = deel(g, 0.2, 1);
  const klaar = (i) => O_RIJ.indexOf(i) < nr; const strand = (i) => (klaar(i) ? zij.klaar(i, 1) : i === k && h > 0 ? zij.steekIn(i, 1, h) : zij.klaar(i, 0));
  return oBeeld(rho, dichtOog, (j) => strand(O_NAAR[j]), (i) => (klaar(i) ? 1 : i === k ? nu(h) : 0), h > 0 && h < 1 ? [knip(strand(k), O_VRIJ)[0].at(-1)] : [], st);
};
const oVerder = (f) => {
  const { n, g, aan, led, strak } = f <= 0.5 ? ronde(2, f * 2) : ronde(3, f * 2 - 1); const st = oStand(led, strak); const zij = oKant(st);
  return oBeeld(O_DRAAI[2] * (1 - glad(f * 3.4)), dichtOog, (j) => (aan ? zij.klaar(O_NAAR[j], n, eTrek(aan)) : zij.steekIn(O_NAAR[j], n, g)), () => (aan ? n : n - 1 + nu(g)), [], st);
};
const oAf = (val) => { const st = oStand(3, 3); const zij = oKant(st); const b = oBeeld(0, dichtOog, (j) => zij.klaar(O_NAAR[j], 3), () => 3, [], st); const s = DRIE.map((j) => kap(b.p[j], lengte(b.p[j]) - O_VRIJ + zij.lengteVast(O_NAAR[j]) + STOMP, val)); return { b, stomp: s.map((q) => q[0]), stuk: s.map((q) => q[1]) }; };
const O_EXTRA = oAf(0); const metAf = (extra) => (vorm) => (f) => { const b = vorm(f); const n = b.p.length; return { ...b, p: [...b.p, ...extra.stomp, ...extra.stuk], weg: [...(b.weg ?? Array(n).fill(false)), ...Array(extra.stomp.length * 2).fill(true)] }; };
const oMet = metAf(O_EXTRA);
const O_KLEUR = [0, 1, 2, 0, 1, 2, 0, 1, 2].map((j) => 'acb'[O_RIJ.indexOf(O_NAAR[j])]);          // in the order they are tucked: yellow, red, blue
export const oogsplits = {
  label: 'Een oogsplits maken', wat: 'de splits', leg: legDirect, strengen: true, greepMaat: 0.7, kader: [0, 3, 32, 25.6], kleuren: O_KLEUR, r: Array(9).fill(0.5),
  kaders: [[-1, 5, 34, 27.2], [-1, 5, 34, 27.2], [-1, 2, 31, 24.8], [-1, -1, 28, 22.4], [-1, 1, 27, 21.6], [-0.5, 1, 25, 20]],
  tip: [...DRIE.map(() => [false, true]), ...DRIE.map(() => [false, true]), ...DRIE.map(() => [true, true])], kaal: [false, false, false, true, true, true, true, true, true],
  begin: 'Links gaat het touw verder: dat is het staande part. Rechts is het eind.',
  stappen: [
    { naam: 'Draai uit', tekst: 'Draai aan het eind de strengen een stukje uit elkaar. Zet de uiteinden vast met een takeling of tape.', beeld: oMet((f) => { const l = oogLijn(O_OPEN); return oBeeld(0, l, (j) => oVrij(l, j, OOG + (1 - glad(f)) * 11)); }), beelden: 60 },
    { naam: 'Buig het oog', tekst: 'Buig het eind om, tot het oog zo groot is als je wilt.', beeld: oMet((f) => { const l = oogLijn(meng(O_OPEN, 1, glad(f))); return oBeeld(0, l, (j) => vorming(knip(oVrij(l, j, OOG), O_VRIJ)[0], knip(oLos(O_NAAR[j]), O_VRIJ)[0].map(meeOog(l)), glad(f))); }), beelden: 50 },
    { naam: 'Steek in', tekst: 'Steek de middelste streng (geel) onder een streng van het staande part door, tegen de slag in. Steek dan rood en blauw elk onder de volgende. Voor blauw draai je de splits om. Trek ze daarna alle drie aan, naar het oog toe.', beeld: oMet(oRonde), beelden: 310 },
    { naam: 'Nog twee keer', tekst: 'Vlecht verder met alle drie de strengen: over een streng, onder de volgende door. Doe dat nog twee keer of meer. Trek ze na elke ronde aan, naar het oog toe.', beeld: oMet(oVerder), beelden: 210 },
    { naam: 'Knip af', tekst: 'Knip de eindjes af, maar laat een klein puntje zitten. Rol de splits tussen je handen.', beeld: (f) => { const v = deel(f, 0.15, 0.85); const { b, stomp, stuk } = oAf(v); return { p: [...b.p, ...stomp, ...stuk], weg: [true, true, true, false, false, false, ...Array(3).fill(v >= 1)] }; }, beelden: 60 },
  ],
};

// ---- korte splits: two ropes with their ends in each other; the right half is the left one turned half round ----
const K = vlecht('over'); const K_VRIJ = 15.5;
const kWereld = ([r, a, s]) => [s, r * cos(a * GR), r * sin(a * GR)]; const om = ([x, y, z]) => [-x, -y, z];
/** Strand i, laid along the other rope but not tucked; `wijd`: how far the ends stand out. */
const kLos = (i, wijd = 0, w = kWereld) => {
  const p = []; for (let s = 0; s < 1.31; s += 0.13) { const [, a] = K.streng(i, s); p.push(w([meng(1.02, 1.66, glad(s / 1.3)), a, s])); }
  const q = p.at(-1); return staart(p, een([1, (q[1] / 1.66) * (0.05 + wijd), (q[2] / 1.66) * (0.05 + wijd)]), K_VRIJ);
};
const kStand = standen([-0.5, 2 * D, 4 * D, 6 * D], kWereld); const K_LOS = kStand();
const kKant = kant({ V: K, eerste: 1, as: 1, begin: (i, w) => [0, 0.17].map((s) => w(K.streng(i, s * D))), s0: D / 3, vrij: K_VRIJ, los: (i, w) => kLos(i, 0, w) });
/** Rope A, that comes from the left, as if its ends go to the right: strand i, and its free end. `samen`: the ropes are against each other. */
const kTouw = (i, op, samen, st, van = 21) => { const p = []; for (let s = van; s > 0.12; s -= 0.25) { const [r, a, z] = K.touw((4 - i) % 3, s, op); p.push(om(st.w([r + samen * (1.02 - R0) * (s < D / 2 ? (1 + cos((2 * PI2 * s) / D)) / 2 : 0), a, z]))); } return p; };
const PI2 = Math.PI;
/** Both ropes: `a(i)`, `b(i)`: the free ends, each as if it goes to the right; `na`, `nb`: the tucks done with them, and `sa`, `sb`: how the rope lies there (kStand()). */
const kBeeld = ({ rho = 0, a, b, na = () => 0, nb = () => 0, sa = K_LOS, sb = K_LOS, plekA = (q) => q, plekB = (q) => q, samen = 1, hand = [], garen = K_GAREN0 }) => {
  const w = draaiX(rho); const heel = (eind, op, st) => (i) => [...kTouw(i, lift(1, op), samen, st), ...knip(eind(i), K_VRIJ)[0]];
  // the strands of a rope are lifted for the ends of the other one
  return { p: [...DRIE.map((i) => heel(a, nb, sb)(i).map(plekA).map(w)), ...DRIE.map((i) => heel(b, na, sa)(i).map(om).map(plekB).map(w)), garen.map(w)], hand: hand.map(w) };
};
/** The ends unlaid down to u from the end of the rope, as if the rope comes from the left and ends at x = 0. */
const kVrij = (i, u, wijd, r0 = R0) => {
  const p = []; const h = (s) => 180 - 120 * ((4 - i) % 3) + (360 * s) / P; for (let s = 0; s < u; s += 0.25) p.push(kWereld([r0, h(s), s]));
  let [r, s] = [r0, u]; for (let x = 0; x < K_VRIJ + 1; x += 0.25) { p.push(kWereld([r, h(u), s])); const t = GR * wijd * glad(x / 7); r += 0.25 * sin(t); s += 0.25 * cos(t); }
  return p;
};
// the twine that holds the ends of rope A down on rope B for a while
const K_GR = 0.2; const K_LIG = DRIE.map((i) => kLos(i));
const K_BIND = { x0: 3.4, spoed: 0.43, n0: 90, q: K_GR, vorm: (x) => K_LIG.map((p) => { const [, y, z] = p.find((q) => q[0] >= x); return [y, z, 0.5]; }) };
const K_SLAG = 4 * 360; const K_GLANG = 2.5 + lengte(wikkel(K_BIND, K_SLAG)) + 2.2;
const kGaren = (tot, schuif = 0) => {
  const p = wikkel(K_BIND, tot); const [q, v] = [p[0], p.at(-1)]; const n = (K_BIND.n0 + tot) * GR; const kop = [0, 1, 2, 3, 4, 5].map((k) => [q[0] - 0.02 * k, q[1] + 0.5 * k, q[2] + 0.02 * k]).toReversed();
  const eind = []; for (let k = 1; k < 120; k++) eind.push([v[0] + 0.03 * k, v[1] - sin(n) * k, v[2] + cos(n) * k]);
  return knip([...kop, ...p.slice(1), ...eind], K_GLANG)[0].map(([x, y, z]) => [x, y - schuif, z]);
};
const K_GAREN0 = kGaren(0, 40);
const kHoek = (i, kantB) => { const a = K.streng(i, K.kruis(1))[1]; return kantB ? 55 - (180 - a) : 55 - a; };
const kRonde = (f0, kantB) => {
  const f = klem(f0 / T_IN); const aan = deel(f0, T_IN, 1); const st = kStand(glad(f), glad(aan)); const zij = kKant(st);
  if (aan) return { rho: kHoek(2, kantB), eind: (i) => zij.klaar(i, 1, eTrek(aan)), n: () => 1, st, hand: [] };
  const { k, nr, g } = rij(f, DRIE); const vorige = nr ? kHoek(nr - 1, kantB) : 0; const doel = kHoek(k, kantB); const rho = vorige + (((doel - vorige + 540) % 360) - 180) * glad(deel(g, 0, 0.22)); const h = deel(g, 0.2, 1);
  const eind = (i) => (i < k ? zij.klaar(i, 1) : i === k && h > 0 ? zij.steekIn(i, 1, h) : zij.klaar(i, 0)); const n = (i) => (i < k ? 1 : i === k ? nu(h) : 0);
  const punt = h > 0 && h < 1 ? [knip(eind(k), K_VRIJ)[0].at(-1)] : [];
  return { rho, eind, n, st, hand: kantB ? punt.map(om) : punt };
};
const kVerder = (g3, van) => { const n = Math.min(3, van + Math.floor(g3)); const { g, aan, led, strak } = ronde(n, Math.min(1, g3 - (n - van))); const st = kStand(led, strak); const zij = kKant(st);
  return { eind: (i) => (aan ? zij.klaar(i, n, eTrek(aan)) : zij.steekIn(i, n, g)), n: () => (aan ? n : n - 1 + nu(g)), st }; };
const DRIEN = () => 3; const K_VAST = kStand(3, 3); const K_ZIJ = kKant(K_VAST); const klaar3 = (i) => K_ZIJ.klaar(i, 3); const kVol = (g) => glad(g);
const kEindhoek = (kantB) => kHoek(2, kantB);
const kAf = (val) => {
  const b = kBeeld({ a: klaar3, b: klaar3, na: DRIEN, nb: DRIEN, sa: K_VAST, sb: K_VAST, rho: 0 }); const s = [0, 1, 2, 3, 4, 5].map((t) => kap(b.p[t], lengte(b.p[t]) - K_VRIJ + K_ZIJ.lengteVast(t % 3) + STOMP, val));
  return { b, stomp: s.map((q) => q[0]), stuk: s.map((q) => q[1]) };
};
const kMet = metAf(kAf(0)); const GEEN = [false, false, false, false, false, false, true]; const WEL = Array(7).fill(false);
const K_APART = 5.6;
export const korteSplits = {
  label: 'Een korte splits maken', wat: 'de splits', leg: legDirect, strengen: true, greepMaat: 0.7, kader: [0, 0, 34, 23.8],
  kleuren: [...'abcabc', 'garen', ...'abcabcabcabc'], r: [...Array(6).fill(0.5), 0.2, ...Array(12).fill(0.5)],
  kaders: [[0, 0, 34, 23.8], [0, 0, 34, 23.8], [0, 0, 32, 22.4], [0, 0, 30, 21], [0, 0, 28, 19.6], [0, 0, 28, 19.6], [0, 0, 28, 19.6], [0, 0, 27, 18.9]],
  tip: [...Array(6).fill([false, true]), [true, true], ...Array(6).fill([false, true]), ...Array(6).fill([true, true])], kaal: [...Array(7).fill(false), ...Array(12).fill(true)],
  begin: 'Hier liggen twee even dikke touwen met drie strengen. Elke streng heeft een eigen kleur. Je gaat ze aan elkaar zetten.',
  stappen: [
    { naam: 'Draai uit', tekst: 'Draai aan beide einden de strengen uit elkaar.', beeld: kMet((f) => { const e = (i) => kVrij(i, (1 - glad(f)) * 12, 22); return { ...kBeeld({ a: e, b: e, samen: 0, plekA: ([x, y, z]) => [x - 4, y + K_APART, z], plekB: ([x, y, z]) => [x + 4, y - K_APART, z] }), weg: GEEN }; }), beelden: 60 },
    { naam: 'In elkaar', tekst: 'Schuif de einden in elkaar, zo dat de strengen om en om liggen. Druk ze stevig tegen elkaar.', beeld: kMet((f) => {
      const [weg, op, naar, dicht] = [glad(deel(f, 0, 0.28)), glad(deel(f, 0.2, 0.45)), glad(deel(f, 0.42, 0.78)), glad(deel(f, 0.74, 1))]; const dx = 4 + 8 * weg - 12 * naar; const dy = K_APART * (1 - op); const samen = glad(deel(f, 0.45, 0.65));
      const e = (i) => vorming(knip(kVrij(i, 0, meng(22, 50, op), meng(R0, 1.02, samen)), K_VRIJ)[0], knip(kLos(i), K_VRIJ)[0], dicht);
      return { ...kBeeld({ a: e, b: e, samen, plekA: ([x, y, z]) => [x - dx, y + dy, z], plekB: ([x, y, z]) => [x + dx, y - dy, z] }), weg: GEEN };
    }), beelden: 100 },
    { naam: 'Bind vast', tekst: 'Bind een stukje vliegertouw om het rechter touw, over de strengen die daar liggen. Dan kan er niets verschuiven.', beeld: kMet((f) => ({ ...kBeeld({ a: kLos, b: kLos, garen: kGaren(K_SLAG * deel(f, 0.25, 1), 40 * (1 - glad(deel(f, 0, 0.25)))) }), weg: f ? WEL : GEEN })), beelden: 80 },
    { naam: 'Steek links in', tekst: 'Steek links elke streng in het andere touw: tegen de slag in, over een streng en onder de volgende door. Trek ze dan alle drie aan, naar het midden toe.', beeld: kMet((f) => { const r = kRonde(f, true); return { ...kBeeld({ rho: r.rho, a: kLos, b: r.eind, nb: r.n, sb: r.st, hand: r.hand, garen: kGaren(K_SLAG) }), weg: WEL }; }), beelden: 290 },
    { naam: 'Nog twee keer', tekst: 'Doe dat aan deze kant nog twee keer met alle drie de strengen. Trek ze na elke ronde aan.', beeld: kMet((f) => { const r = kVerder(f * 2, 2); return { ...kBeeld({ rho: kEindhoek(true), a: kLos, b: r.eind, nb: r.n, sb: r.st, garen: kGaren(K_SLAG) }), weg: WEL }; }), beelden: 210 },
    { naam: 'Nu rechts', tekst: 'Haal het vliegertouw weg. Steek nu rechts alle strengen in, ook drie keer. Trek weer na elke ronde aan.', beeld: kMet((f) => {
      const los = deel(f, 0, 0.24); const g3 = 3 * deel(f, 0.24, 1); const r = kVerder(g3, 1); const rho = kEindhoek(true) * (1 - kVol(deel(f, 0.02, 0.24)));
      return { ...kBeeld({ rho, a: g3 > 0 ? r.eind : kLos, b: klaar3, na: g3 > 0 ? r.n : () => 0, sa: g3 > 0 ? r.st : K_LOS, nb: DRIEN, sb: K_VAST, garen: kGaren(K_SLAG * (1 - deel(los, 0, 0.8)), 40 * glad(deel(los, 0.75, 1))) }), weg: los < 1 ? WEL : GEEN };
    }), beelden: 340 },
    { naam: 'Knip af', tekst: 'Knip de eindjes af, maar laat kleine puntjes zitten. Rol de splits tussen je handen.', beeld: (f) => { const v = deel(f, 0.15, 0.85); const { b, stomp, stuk } = kAf(v); return { p: [...b.p, ...stomp, ...stuk], weg: [...Array(7).fill(true), ...Array(6).fill(false), ...Array(6).fill(v >= 1)] }; }, beelden: 60 },
  ],
};
export const SPLITSEN = { eindsplits, oogsplits, 'korte-splits': korteSplits };
