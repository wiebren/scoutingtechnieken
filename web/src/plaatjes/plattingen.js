// The drawings of the plattingen and of what is made with them (the fluitkoord), in the look of the knots (./touw.js).
// The strands come from the animations, by scripts/plattingstanden.mjs.
import { r1, svg, tekst } from './basis.js';
import STAND from './plattingstanden.js';

/** A stand as strands of a drawing: `dik` the rope, the middle at [cx, cy]; `op`: lying down instead of standing up; `dun`: from this one on it is the
 *  thread that holds the others together. */
const strengen = (stand, { dik, cx, cy, soorten, op, dun = 9, ...rest }) => stand.map((p, i) => ({
  p: p.map(([x, y, z]) => (op ? [r1(cx - y * dik), r1(cy - x * dik), z] : [r1(cx + x * dik), r1(cy - y * dik), z])),
  soort: soorten[i], dik: i >= dun ? dik * 0.52 : dik, streng: true, dicht: i >= dun, begin: 'staand', eind: 'staand', ...rest,
}));

/** @param binnen `knoopBinnen` of ./touw.js: a drawing without its <svg> */
export function plattingen(binnen) {
  const teken = (w, h, titel, delen) => svg(w, h, titel, binnen({ strengen: delen, labels: [] }));
  const stok = (cx, dik, h) => ({ p: [[cx, -10, 0], [cx, h + 10, 0]], soort: 'paal', dik: 2.2 * dik });
  return {
    'touw-boerenplatting': () => teken(300, 120, 'Boerenplatting: drie strengen gevlochten. Om de beurt gaat de buitenste over de middelste heen.',
      strengen(STAND.boerenplatting, { dik: 17, cx: 150, cy: 60, soorten: ['a', 'b', 'c', 'garen', 'garen'], op: true, dun: 3, eind: 'eind' })),
    'touw-bootsmansplatting': () => teken(300, 200, 'Bootsmansplatting: platte knopen onder elkaar om een stok. Het blauwe koord ligt steeds voor, het rode gaat steeds achter de stok langs.',
      [stok(150, 14.5, 200), ...strengen(STAND.bootsmansplatting, { dik: 14.5, cx: 150, cy: 88, soorten: ['b', 'c'] })]),
    'touw-spiraalplatting': () => teken(300, 200, 'Spiraalplatting: halve knopen onder elkaar om een stok, steeds van dezelfde kant gelegd. De randen draaien als een wenteltrap om de stok.',
      [stok(150, 14.5, 200), ...strengen(STAND.spiraalplatting, { dik: 14.5, cx: 150, cy: 88, soorten: ['b', 'c'] })]),
    'touw-kroonplatting': () => teken(300, 236, 'Gedraaide kroonplatting: kronen van vier strengen op elkaar, allemaal dezelfde kant op. De strengen draaien schuin omhoog. Elke streng ligt over de volgende en gaat onder de bocht van de vorige door.',
      strengen(STAND.kroonplatting, { dik: 13.5, cx: 150, cy: 104, soorten: ['a', 'b', 'c', 'garen', 'garen', 'garen'], dun: 4, eind: 'eind' })),
    'touw-kroonplatting-recht': () => teken(300, 226, 'Rechte kroonplatting: kronen van vier strengen op elkaar, om en om de ene en de andere kant op. De strengen lopen recht omhoog en de platting is vierkant.',
      strengen(STAND['kroonplatting-recht'], { dik: 13.5, cx: 150, cy: 104, soorten: ['a', 'b', 'c', 'garen', 'garen', 'garen'], dun: 4, eind: 'eind' })),
    'touw-fluitkoord': () => fluitkoord(binnen),
  };
}

/** The part of a strand between two heights. */
const tussen = (stand, laag, hoog) => stand.map((p) => p.filter(([, y]) => y > laag && y < hoog));

// The whole traditional Dutch whistle lanyard standing up, from the plaited neck loop down to the whistle, with the length
// of each part. Drawn after the sheet by Theo Slijkerman (knoopenzo.nl).
function fluitkoord(binnen) {
  const X = 158; const D = 4.4; const CM6 = 50; const wit = { soort: 'garen', streng: true, fijn: true, begin: 'staand', eind: 'staand' };
  const Y = [58, 1, 2, 3, 4].map((v, i) => 58 + i * CM6); let uit = '';
  const groep = (delen) => { uit += binnen({ strengen: delen, labels: [] }); };
  const koord = (p, dik = 3.4) => ({ ...wit, p: p.map(([x, y, z = 0]) => [r1(x), r1(y), z]), dik });
  /** Loose strands from places `a` at the top to places `b` below, side by side. */
  const los = (y0, y1, a, b) => a.map((x, i) => koord([[X + x, y0 - 3, 0], [X + x, y0 + 3, 0], [X + (x + b[i]) / 2, (y0 + y1) / 2, 0], [X + b[i], y1 - 3, 0], [X + b[i], y1 + 3, 0]]));
  // 1: one plait laid in a loop round the neck; its two ends come together here
  const vlecht = (kant) => {
    const [x0, y0, x1, y1] = [X + kant * 62, -8, X + kant * 5, Y[0] + 6]; const l = Math.hypot(x1 - x0, y1 - y0); const [ux, uy] = [(x1 - x0) / l, (y1 - y0) / l]; const d = 4;
    return [0, 1, 2].map((i) => koord(Array.from({ length: Math.round(l / 1.1) }, (_, k) => {
      const s = k * 1.1; const h = (s / (1.02 * d * 6)) * 2 * Math.PI + (i * 2 * Math.PI) / 3; const o = 1.12 * d * Math.sin(h);
      return [x0 + ux * s - uy * o, y0 + uy * s + ux * o, -0.56 * Math.sin(2 * h) + (kant > 0 ? 3 * Math.max(0, (s - l + 22) / 22) : 0)];
    }), d));
  };
  groep(los(Y[1], Y[2], [-4.5, -1.5, 1.5, 4.5], [-3.4, -1.1, 1.1, 3.4]));
  groep(los(Y[3], Y[4], [-3.4, -1.1, 1.1, 3.4], [-4, -1.4, 1.4, 4]));
  groep([...vlecht(-1), ...vlecht(1)]);
  /** A platting from y0 on over 6 cm: the strands of a stand from `hoog` down to `laag`, over cords in the middle. */
  const stuk = (stand, y0, laag, hoog, kern) => {
    const dik = CM6 / (hoog - laag);
    groep([...kern.map((x) => koord([[X + x, y0, -0.2], [X + x, y0 + CM6, -0.2]], 4)), ...tussen(stand, laag - 0.4, hoog + 0.4).map((p) => ({ ...wit, dik: r1(dik), p: p.map(([x, y, z]) => [r1(X + x * dik), r1(y0 + (hoog - y) * dik), z]) }))]);
  };
  stuk(STAND.bootsmansplatting, Y[0], -4.4, 7.6, [-2, 2]);
  stuk(STAND.kroonzij, Y[2], -16.6, -3.1, []);
  stuk(STAND.spiraallang, Y[4], 4.4, 23.2, [-1.5, 1.5]);
  // 5: the strands doubled into the loop, sewn and whipped over 5 cm; the ends run into the whipping from above
  const T0 = Y[4] + CM6 + 34; const T1 = T0 + (CM6 * 5) / 6;
  groep(los(Y[4] + CM6, T0, [-6, -3.6, -1.2, 1.2, 3.6, 6], [-3.6, -2.2, -0.8, 0.8, 2.2, 3.6]));
  groep([koord([[X - 2.4, T1 - 6], [X - 2.4, T1 + 24]]), koord([[X + 2.4, T1 - 6], [X + 2.4, T1 + 24]])]);
  const slagen = []; for (let y = T0 + 1.4; y < T1; y += 2.75) slagen.push(koord([[X - 6.2, y - 0.5], [X, y], [X + 6.2, y + 0.5]], 2.75));
  uit += binnen({ strengen: slagen.map((s) => ({ ...s, streng: false, effen: true })), labels: [] });
  // 6: the loop round the whistle's ring with a leeuwerikskop
  const R = T1 + 33; const ring = (d) => `<path d="${d}" class="tw-metaal-lijn"/>`;
  uit += ring(`M${X - 7} ${R}a7 7 0 1 1 14 0a7 7 0 1 1 -14 0`);
  groep([koord([[X - 2.4, T1 + 16, 0], [X - 2.4, R - 14, 0], [X - 2.6, R - 7, -1], [X - 4, R - 1, 0], [X - 6, R - 5, 1], [X - 5, R - 10.5, 1.5], [X, R - 11.5, 1.6], [X + 5, R - 10.5, 1.5], [X + 6, R - 5, 1], [X + 4, R - 1, 0], [X + 2.6, R - 7, -1], [X + 2.4, R - 14, 0], [X + 2.4, T1 + 16, 0]])]);
  uit += `<path d="M${X - 6.6} ${R + 2}a7 7 0 0 0 13.2 0" class="tw-metaal-lijn"/>`;
  const F = R + 12;
  uit += `<path d="M${X - 8} ${F}h16v52h-16z" class="tw-metaal"/><rect x="${X - 10}" y="${F - 5}" width="20" height="7" rx="2" class="tw-metaal"/><path d="M${X - 6} ${F + 52}h12v3h-12z" class="tw-metaal"/><rect x="${X - 9}" y="${F + 55}" width="18" height="6" rx="2.5" class="tw-metaal"/>`;
  uit += `<rect x="${X - 4.5}" y="${F + 36}" width="9" height="3.4" class="tw-metaal-binnen"/><path d="M${X - 4.5} ${F + 7}v24" class="tw-metaal-licht-lijn"/>`;
  // the lengths, on the left; the names, on the right
  const lijn = (d, klasse) => `<path d="${d}" class="${klasse}"/>`;
  const maat = (y0, y1, t) => lijn(`M70 ${r1(y0)}h8M74 ${r1(y0)}V${r1(y1)}M70 ${r1(y1)}h8`, 'lijn stil') + tekst(64, r1((y0 + y1) / 2 + 4), t, { maat: 11, anker: 'end', klasse: 'stil' });
  for (const y of Y) uit += maat(y, y + CM6, '6 cm'); uit += maat(T0, T1, '5 cm');
  const naam = (y, breed, n, t) => lijn(`M${X + breed} ${r1(y)}H200`, 'tw-wijs') + tekst(204, r1(y + 4), `${n}  ${t}`, { maat: 11, anker: 'start' });
  uit += naam(46, 16, 1, 'vlecht in een lus') + naam(Y[0] + 25, 17, 2, 'bootsmansplatting') + naam(Y[2] + 25, 12, 3, 'ronde kroonplatting') + naam(Y[4] + 25, 15, 4, 'spiraalplatting') + naam((T0 + T1) / 2, 9, 5, 'lus met takeling') + naam(R - 9, 10, 6, 'leeuwerikskop');
  return svg(330, Math.ceil(F + 68), 'Het traditionele fluitkoord van boven naar beneden: 1 één vlecht in een lus om je hals, 2 een bootsmansplatting, 3 een ronde kroonplatting, 4 een spiraalplatting, 5 de dubbele lus met een takeling, 6 met een leeuwerikskop aan de fluit. Tussen de plattingen hangen de strengen los. De plattingen en de losse stukken zijn elk zo’n 6 cm, de takeling 5 cm.', uit);
}
