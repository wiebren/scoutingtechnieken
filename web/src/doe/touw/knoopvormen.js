// What the hands do to lay each knot, step by step. A step is `vorm(f)`: the shape of the rope at point f (0..1) of
// it, as control points [x, y, z] in rope diameters (y up, z towards you), and `anker`, the point the hands hold: the
// rope slides past everything else. `hand`: where to show a hand (points of the shape). The last step, `trek`, pulls
// the knot tight. What goes over what follows the drawings in ../../plaatjes/touw.js, where it has been checked.
import { PADEN } from '../../plaatjes/touw.js';

const { PI, cos, sin } = Math;
const meng = (a, b, f) => a + (b - a) * f;
const glad = (x) => x * x * (3 - 2 * x);
const klem = (x) => Math.min(1, Math.max(0, x));

/** A loose knot of the drawings in diameters, round (mx, my). */
const los = (p, mx, my, hoog = (z) => 0.62 * z) => p.map(([x, y, z = 0]) => [(x - mx) / 11, (my - y) / 11, hoog(z)]);

/** The end leads: the rope lies along the path up to `u` (0..1 of its control points) and its tip is there. */
const tot = (p, u) => {
  const q = klem(u) * (p.length - 1); const i = Math.min(p.length - 2, Math.floor(q)); const f = q - i;
  const uit = p.slice(0, i + 1); if (f > 0.02 || i === 0) uit.push(p[i].map((v, k) => meng(v, p[i + 1][k], Math.max(f, 0.05))));
  return { p: uit, anker: uit.length - 1 };
};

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
      { naam: 'Lusje', tekst: 'Maak een klein lusje in het staande part. Het deel naar het eind toe ligt bovenop.', houd: 'tip', vorm: paalLus, hand: [11], beelden: 60 },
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
      { naam: 'Eerste lus', tekst: 'Maak een lus in het touw. Het deel dat verder loopt, ligt bovenop.', vorm: (f) => lussen({ h1: HOOG, f1: f, f2: null }), hand: ['anker'], beelden: 50 },
      { naam: 'Tweede lus', tekst: 'Maak ernaast nog een lus, precies dezelfde kant op.', vorm: (f) => lussen({ h1: HOOG, h2: HOOG, x2: 9, f2: f }), hand: ['tweede'], beelden: 50 },
      { naam: 'Onder elkaar', tekst: 'Schuif de tweede lus onder de eerste. Leg hem er niet bovenop, want dan houdt de steek niet.', vorm: (f) => lussen({ h1: HOOG + 0.5 * klem(f * 2), h2: HOOG - 1.9 * klem(f * 2), x2: 9 * (1 - klem(f * 1.6 - 0.6)) }), hand: ['tweede'], beelden: 55 },
      { naam: 'Over de paal', tekst: 'Schuif de twee lussen samen over de bovenkant van de paal.', vorm: (f) => lussen({ h1: HOOG * (1 - f) + 0.5 + 0.7 * f, h2: HOOG * (1 - f) - 1.9 + 0.7 * f, x2: 0 }), hand: ['anker', 'tweede'], beelden: 50 },
      { naam: 'Trek aan', tekst: 'Trek aan beide einden. Het schuine stuk ligt over de twee einden heen.', trek: { schuif: 0.5 }, beelden: 50 },
    ],
  },
  trompetsteek: {
    label: 'Trompetsteek leggen', kader: [0, 0, 38, 21], strak: [0, 0, 32, 17.7],
    begin: 'Je hebt geen eind nodig: je maakt deze steek midden in het touw. Pak het touw op twee plekken vast.',
    stappen: [
      { naam: 'Drie parten', tekst: 'Leg het touw in een S: drie parten naast elkaar.', vorm: (f) => ({ p: ess(PI * f), anker: 8 }), hand: [4, 12], beelden: 60 },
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
      { naam: 'Onder\u00addoor', tekst: 'Steek hem onder de twee slagen door, terug naar je vingertoppen.', vorm: (f) => vlinder(1, f), hand: ['anker'], beelden: 60 },
      { naam: 'Trek aan', tekst: 'Schuif alles van je hand. Trek aan de lus en aan de twee einden.', trek: { pen: [[0, 10.5, 1.2]] }, beelden: 50 },
    ],
  },
};
