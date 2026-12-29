// Drawings for sjorren en pionieren: the sjorringen, takels, ankers and materiaal, simple and finished (no steps);
// the bouwwerken themselves are 3D pieces in ../doe/sjorren/. Rope and wood look like the knots in ./touw.js (a
// rope with edge, body and core; poles as wood with a grain), in their own classes in ./sjorren.css. A turn over a
// pole is drawn after the pole, a turn behind it before: that is all the over and under there is.
// See ../plaatjes.js and ./basis.js.
import { r1, svg, tekst } from './basis.js';
import { fout, goed } from './vuur.js';
import HAAKSTANDEN from './haakstanden.js';
import STANDEN from './sjorstanden.js';
import * as takels from './takels.js';
import { knoop, opgeschotenBos, sjorBinnen, stukTouw } from './touw.js';

const graad = (g) => (g * Math.PI) / 180;
const P = (x, y) => `${r1(x)} ${r1(y)}`;
/** A path through points [[x, y], ...]. */
const lijn = (pts) => `M${pts.map(([x, y]) => P(x, y)).join('L')}`;

/** A piece of rope along a path `d`: edge, body and core. */
function touw(d, dik = 6, { rond = false } = {}) {
  const kap = rond ? ' stroke-linecap="round"' : ' stroke-linecap="butt"';
  return `<path d="${d}" class="sj-touw-rand" stroke-width="${dik}"${kap}/><path d="${d}" class="sj-touw-lijf" stroke-width="${r1(dik - 2.2)}"${kap}/>`
    + `<path d="${d}" class="sj-touw-kern" stroke-width="${r1(dik * 0.26)}"${kap}/>`;
}
/** A rope end: rounded, with a whipping just behind it. */
function eind(x, y, hoek = 0, dik = 6) {
  return `<g transform="translate(${P(x, y)}) rotate(${hoek})"><circle r="${r1(dik / 2)}" class="sj-touw-vul"/>`
    + `<path d="M-4 ${-dik / 2}V${dik / 2}" class="sj-touw-rand" stroke-width="1.3"/></g>`;
}

/** A pole from (x1, y1) to (x2, y2), d thick, with a grain line; `kop1`/`kop2` show the sawn end. A second
 *  thickness `d2` makes it taper towards the second end. */
function paal(x1, y1, x2, y2, d = 24, { kop1 = false, kop2 = false, d2 = d } = {}) {
  const l = Math.hypot(x2 - x1, y2 - y1); const ux = (x2 - x1) / l; const uy = (y2 - y1) / l;
  const n1x = -uy * d / 2; const n1y = ux * d / 2; const n2x = -uy * d2 / 2; const n2y = ux * d2 / 2;
  let uit = `<path d="M${P(x1 + n1x, y1 + n1y)}L${P(x2 + n2x, y2 + n2y)}L${P(x2 - n2x, y2 - n2y)}L${P(x1 - n1x, y1 - n1y)}Z" class="sj-hout"/>`;
  for (const [f, s] of [[0.35, 8], [-0.4, 20]]) {
    uit += `<path d="M${P(x1 + n1x * f + ux * s, y1 + n1y * f + uy * s)}L${P(x2 + n2x * f - ux * s, y2 + n2y * f - uy * s)}" class="sj-nerf"/>`;
  }
  const hoek = r1((Math.atan2(uy, ux) * 180) / Math.PI);
  if (kop1) uit += `<ellipse cx="${r1(x1)}" cy="${r1(y1)}" rx="${r1(d * 0.16)}" ry="${r1(d / 2)}" transform="rotate(${hoek} ${P(x1, y1)})" class="sj-kop"/>`;
  if (kop2) uit += `<ellipse cx="${r1(x2)}" cy="${r1(y2)}" rx="${r1(d2 * 0.16)}" ry="${r1(d2 / 2)}" transform="rotate(${hoek} ${P(x2, y2)})" class="sj-kop"/>`;
  return uit;
}
/** The end of a pole seen from above: the cut with its year rings. */
const kopVanBoven = (cx, cy, r) => `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(r)}" class="sj-kop"/>`
  + `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(r * 0.62)}" class="sj-jaar"/><circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(r * 0.28)}" class="sj-jaar"/>`;

/** A mastworp on a standing pole at x (pole d wide), its two turns at y and y + 8, the crossing over them. */
function mastworpStaand(x, y, d, { staart = 1 } = {}) {
  const l = x - d / 2 - 2; const r = x + d / 2 + 2;
  let uit = touw(lijn([[l, y], [r, y + 3]])) + touw(lijn([[l, y + 9], [r, y + 12]]));
  uit += touw(lijn([[l + 3, y + 11], [r - 3, y + 1]]));
  if (staart) uit += touw(`M${P(r, y + 11)}Q${P(r + 10, y + 14)} ${P(r + 12 * staart, y + 26)}`, 6, { rond: true }) + eind(r + 12 * staart, y + 26, 70);
  return uit;
}
/** The same on a lying pole at y, its turns at x and x + 9. */
function mastworpLiggend(x, y, d, { staart = true } = {}) {
  const t = y - d / 2 - 2; const b = y + d / 2 + 2;
  let uit = touw(lijn([[x, t], [x + 3, b]])) + touw(lijn([[x + 9, t], [x + 12, b]]));
  uit += touw(lijn([[x + 11, t + 3], [x + 1, b - 3]]));
  if (staart) uit += touw(`M${P(x + 11, b)}Q${P(x + 14, b + 10)} ${P(x + 24, b + 14)}`, 6, { rond: true }) + eind(x + 24, b + 14, 20);
  return uit;
}
/** A platte knoop as a small symbol at (x, y), its two ends leaving to the lower right. */
function platteKnoop(x, y) {
  return touw(`M${P(x - 18, y - 4)}H${x + 2}c7 0 7 9 0 9H${x - 18}`, 5, { rond: true })
    + touw(`M${P(x + 18, y + 4)}H${x - 2}c-7 0 -7 -9 0 -9H${x + 18}`, 5, { rond: true })
    + touw(lijn([[x + 1, y - 4], [x + 3, y - 4]]), 5);
}

/** A name with a thin line to what it names; `anker` as text-anchor. */
function wijs(x, y, t, nx, ny, anker = 'middle', maat = 10.5) {
  const sy = ny > y ? y + 4 : y - 11;
  const sx = anker === 'start' ? x - 3 : anker === 'end' ? x + 3 : x;
  return `<path d="M${P(sx, sy)}L${P(nx, ny)}" class="sj-wijs"/><circle cx="${r1(nx)}" cy="${r1(ny)}" r="2" class="sj-wijs-punt"/>`
    + tekst(x, y, t, { maat, anker });
}
/** An arrow from (x1, y1) to (x2, y2); `kracht` makes it red (a force). */
function pijl(x1, y1, x2, y2, { kracht = false } = {}) {
  const l = Math.hypot(x2 - x1, y2 - y1); const ux = (x2 - x1) / l; const uy = (y2 - y1) / l;
  const k = kracht ? ' kracht' : '';
  return `<path d="M${P(x1, y1)}L${P(x2 - ux * 5, y2 - uy * 5)}" class="sj-pijl${k}"/>`
    + `<path d="M${P(x2 - ux * 10 - uy * 5, y2 - uy * 10 + ux * 5)}L${P(x2, y2)}L${P(x2 - ux * 10 + uy * 5, y2 - uy * 10 - ux * 5)}Z" class="sj-pijlpunt${k}"/>`;
}
/** Ground from y down, w wide, with its surface line. */
const grond = (y, w, h = 80) => `<rect x="0" y="${y}" width="${w}" height="${h}" class="sj-grond"/><path d="M0 ${y}H${w}" class="sj-maaiveld"/>`;
/** A number in a circle, for steps in a drawing. */
const nummer = (x, y, n) => `<circle cx="${x}" cy="${y}" r="9" class="sj-nummer"/>` + tekst(x, y + 4, String(n), { maat: 11, klasse: 'vet' });

// ---- sjorringen ----


/** The kruissjorring, finished, with what each part is: the last shape of its animation (../doe/sjorren/sjorvormen.js). */
function kruissjorring() {
  return svg(340, 300, 'Kruissjorring: een staande paal met een dwarsbalk ervoor. Begin met een mastworp om de staande paal, net onder de balk. Leg drie slagen voor de balk langs en achter de paal om; die liggen om de mastworp heen. Woel drie keer tussen de palen door, om de slagen heen, zodat ze samengetrokken worden. Eindig met een mastworp om de balk', sjorBinnen(STANDEN.kruissjorring, [
    { t: 'begin: mastworp,', x: 62, y: 270, naar: [140, 200] }, { t: 'binnen de slagen', x: 62, y: 284 }, { t: '3 slagen', x: 34, y: 54, naar: [84, 130] },
    { t: '3 keer woelen', x: 274, y: 40, naar: [204, 84] }, { t: 'eind: mastworp', x: 292, y: 262, naar: [224, 164] }]));
}

/** The other sjorringen that have an animation: the same, with their own names for the parts. */
const klaar = (naam, titel, labels) => () => svg(340, 300, titel, sjorBinnen(STANDEN[naam], labels));
const GELEGD = {
  'sj-vorksjorring': klaar('vorksjorring', 'Vorksjorring: twee palen naast elkaar met een klein stukje ruimte ertussen. Begin met een mastworp om één paal. Leg zeven slagen om beide palen, woel twee keer tussen de palen door om de slagen heen, en eindig met een mastworp om de andere paal, aan de andere kant van de slagen', [
    { t: 'begin: mastworp', x: 44, y: 270, naar: [116, 237] }, { t: '7 slagen', x: 38, y: 92, naar: [82, 130] }, { t: '2 keer woelen', x: 298, y: 236, naar: [172, 184] }, { t: 'eind: mastworp', x: 296, y: 30, naar: [252, 58] }]),
  'sj-rondsjorring': klaar('rondsjorring', 'Rondsjorring: twee palen tegen elkaar aan. Begin met een mastworp om beide palen, leg een flink aantal slagen strak naast elkaar, en eindig met twee halve steken om beide palen. Je woelt niet', [
    { t: 'begin: mastworp', x: 46, y: 276, naar: [106, 246] }, { t: 'veel slagen', x: 38, y: 100, naar: [96, 140] }, { t: '2 halve steken', x: 290, y: 34, naar: [234, 72] }]),
  'sj-achtsjorring': klaar('achtsjorring', 'Achtsjorring: drie palen naast elkaar. Begin met een mastworp om een buitenste paal, leg zes slagen in achten om en om over en onder de palen, woel twee keer in elke spleet, en eindig met een mastworp om de andere buitenste paal', [
    { t: 'begin: mastworp', x: 43, y: 276, naar: [96, 220] }, { t: '6 slagen', x: 34, y: 92, naar: [84, 138] }, { t: '2 keer woelen', x: 298, y: 236, naar: [202, 190] }, { t: 'in elke spleet', x: 298, y: 250 }, { t: 'eind: mastworp', x: 299, y: 36, naar: [246, 76] }]),
  'sj-steigersjorring': klaar('steigersjorring', 'Steigersjorring: twee palen strak naast elkaar. Een mastworp met het midden van het touw, dan slagen met om de beurt het ene en het andere eind, die aan de voorkant over elkaar kruisen. De einden zijn aan de zijkant vastgeknoopt met een platte knoop. Tussen de palen en het touw zit een wig, van boven naar beneden ingeslagen', [
    { t: 'platte knoop', x: 294, y: 56, naar: [216, 92] }, { t: 'wig: van boven', x: 46, y: 36 }, { t: 'naar beneden', x: 46, y: 50, naar: [146, 100] }, { t: 'slagen kruisen', x: 294, y: 196, naar: [200, 152] }, { t: 'aan de voorkant', x: 294, y: 210 }, { t: 'begin: mastworp', x: 46, y: 262, naar: [130, 212] }]),
  'sj-japanse-kruissjorring': klaar('japanse-kruissjorring', 'Japanse kruissjorring: een staande paal met een dwarsbalk ervoor. Het midden van het touw ligt achter de paal, onder de balk. Een eind gaat schuin over de balk; daarna liggen de slagen met beide einden naast elkaar. De einden woelen elk een andere kant op en zijn boven de balk vastgeknoopt met een platte knoop', [
    { t: 'eind: platte knoop', x: 290, y: 40, naar: [166, 72] }, { t: 'één eind schuin', x: 292, y: 112 }, { t: 'over de balk', x: 292, y: 126, naar: [160, 172] }, { t: 'slagen met', x: 32, y: 90 }, { t: 'twee einden', x: 32, y: 104, naar: [76, 160] }, { t: 'woelen: elk een kant op', x: 65, y: 288, naar: [110, 252] }]),
  'sj-filipijnse-diagonaalsjorring': klaar('filipijnse-diagonaalsjorring', 'Filipijnse diagonaalsjorring: twee palen die schuin kruisen. Het begint met een lus om beide palen, met de einden erdoorheen gestoken. De slagen liggen met beide einden naast elkaar. De einden woelen elk een andere kant op en zijn vastgeknoopt met een platte knoop', [
    { t: 'eind: platte knoop', x: 260, y: 24, naar: [178, 58] }, { t: 'slagen met', x: 307, y: 179, naar: [250, 164] }, { t: 'twee einden', x: 307, y: 193 }, { t: 'begin: lus', x: 72, y: 288, naar: [132, 212] }, { t: 'woelen: elk een kant op', x: 196, y: 288, naar: [196, 236] }]),
  'sj-polypedestrasjorring': klaar('polypedestrasjorring', 'Polypedestrasjorring, van boven gezien: vier palen in een vierkant. Het touw ligt drie keer buitenom elke paal. Naast elke paal zijn drie woelslagen om het bundeltje gelegd, tussen de paal en het midden. Het eindigt met een mastworp om de laatste paal', [
    { t: '3 slagen', x: 306, y: 276, naar: [244, 246] }, { t: 'om elke paal', x: 306, y: 290 }, { t: '3 keer woelen', x: 194, y: 22 }, { t: 'bij elke paal', x: 194, y: 36, naar: [190, 128] }, { t: 'eind: mastworp', x: 44, y: 30, naar: [104, 100] }]),
  'sj-slingersjorring': klaar('slingersjorring', 'Slingersjorring: twee palen een eind uit elkaar. Een timmersteek om de ene paal, drie slagen om beide palen, het touw als een spiraal om die slagen geslingerd, en twee halve steken om de andere paal', [
    { t: 'begin: timmersteek', x: 182, y: 266, naar: [244, 180] }, { t: '3 slagen', x: 122, y: 236, naar: [102, 186] }, { t: 'eromheen geslingerd', x: 170, y: 40, naar: [168, 142] }, { t: 'eind: 2 halve steken', x: 62, y: 18, naar: [66, 148] }]),
  'sj-woelsjorring': klaar('woelsjorring', 'Woelsjorring: een vloer van dunne palen op een ligger, met de opsluitrib erbovenop. Een lus touw ligt twee keer om rib en ligger en is onderaan dichtgeknoopt met een platte knoop. Boven op de rib is de lus opgedraaid met een stok, het woelhout. Dat is met een touwtje aan de rib gebonden', [
    { t: 'woelhout', x: 304, y: 40, naar: [268, 86] }, { t: 'opgedraaide lus', x: 62, y: 30, naar: [156, 72] }, { t: 'opsluitrib', x: 34, y: 78, naar: [44, 98] }, { t: 'vloer', x: 38, y: 262, naar: [38, 184] }, { t: 'ligger', x: 312, y: 252, naar: [300, 216] }, { t: 'platte knoop', x: 78, y: 280, naar: [146, 238] }]),
  'sj-diagonaalsjorring': klaar('diagonaalsjorring', 'Diagonaalsjorring: twee palen die schuin kruisen. Begin met een timmersteek om beide palen, leg er drie slagen naast en drie slagen de andere kant op, woel twee keer tussen de palen door, en eindig met een mastworp om een van de palen', [
    { t: 'begin: timmersteek', x: 164, y: 290, naar: [143, 212] }, { t: '2 × 3 slagen', x: 305, y: 140, naar: [258, 142] }, { t: '2 keer woelen', x: 170, y: 30, naar: [170, 74] }, { t: 'eind: mastworp', x: 44, y: 292, naar: [73, 214] }]),
  'sj-halve-kruissjorring': klaar('halve-kruissjorring', 'Halve kruissjorring: een staande paal met een dwarsbalk ervoor. Begin met een mastworp om de paal, boven de balk. De slagen gaan links en rechts om de balk, en boven de balk om en om achter en voor de paal langs, zodat de balk in de lussen hangt. Woel tussen de balk en de paal, en eindig met een mastworp om de balk', [
    { t: 'begin: mastworp', x: 62, y: 36, naar: [160, 66] }, { t: 'de balk hangt', x: 290, y: 268, naar: [217, 226] }, { t: 'in de lussen', x: 290, y: 282 }, { t: '2 keer woelen', x: 292, y: 92, naar: [222, 118] }, { t: 'eind: mastworp', x: 50, y: 276, naar: [50, 200] }]),
};







/** Where the steigersjorringen go: left two poles that overlap (two), right two poles end to end with a spalk (four). */
function steigerPlekken() {
  const w = 340; const h = 330; const s = 0.27; const d = 16.1; const b = 7.7; const st = STANDEN.steigersjorring;
  /** The front of one lashing, on two poles with the seam between them at x. */
  const sjor = (x, y) => `<g transform="translate(${r1(x - 165 * s)} ${r1(y - 150 * s)}) scale(${s})">${sjorBinnen({ dik: st.dik, palen: [], lagen: [[...st.lagen[1], ...st.lagen[2]]], vormen: st.vormen.filter((v) => v.laag).map((v) => ({ ...v, laag: 0 })) })}</g>`;
  const x1 = 92; const x2 = 238;
  let uit = paal(x1 - b, 300, x1 - b, 92, d, { kop2: true }) + paal(x1 + b, 228, x1 + b, 20, d, { kop1: true, kop2: true }) + sjor(x1, 122) + sjor(x1, 198);
  uit += wijs(38, 160, '2 sjorringen', x1 - 18, 128, 'middle') + tekst(x1, 320, '1. overlappen', { maat: 12 });
  uit += paal(x2 - b, 304, x2 - b, 161, d) + paal(x2 - b, 159, x2 - b, 20, d, { kop2: true }) + `<path d="M${r1(x2 - b - d / 2)} 160h${d}" style="stroke: var(--sj-hout-rand); stroke-width: 2"/>` + paal(x2 + b, 276, x2 + b, 44, d, { kop1: true, kop2: true });
  for (const y of [74, 126, 194, 246]) uit += sjor(x2, y);
  uit += wijs(180, 40, '4 sjorringen', x2 - 16, 72, 'middle') + wijs(180, 160, 'de naad', x2 - b - d / 2, 160, 'middle');
  uit += `<path d="M${x2 + 34} 44V276M${x2 + 28} 44h12M${x2 + 28} 276h12" class="sj-maat"/>`;
  uit += ['spalk:', '⅓ van de', 'hele lengte'].map((v, i) => tekst(x2 + 42, 150 + 14 * i, v, { anker: 'start', maat: 10.5 })).join('') + tekst(x2, 320, '2. met een spalk', { maat: 12 });
  return svg(w, h, 'Waar je de steigersjorringen legt. Links twee palen die een flink stuk overlappen, met bij elk eind van de overlap een sjorring: twee in totaal. Rechts twee palen in elkaars verlengde met een spalk ernaast van een derde van de hele lengte, met twee sjorringen aan elke paal: vier in totaal', uit);
}

/** Woelen: the slagen of a kruissjorring before it, and the woelslagen that pull them together. */
function woelen() {
  return svg(360, 260, 'Woelen: links een kruissjorring met alleen de slagen, die nog los liggen. Rechts dezelfde sjorring met drie woelslagen in een andere kleur: ze gaan tussen de palen door, om de slagen heen, en trekken die naar elkaar toe',
    `<svg width="174" height="234" viewBox="0 0 174 234">${sjorBinnen(STANDEN['woelen-voor'])}</svg><svg x="186" width="174" height="234" viewBox="186 0 174 234">${sjorBinnen(STANDEN['woelen-na'])}</svg>` + tekst(90, 252, 'eerst: alleen slagen', { maat: 11 }) + tekst(270, 252, 'dan: woelen eromheen', { maat: 11 }));
}

// ---- takels ----

// ---- touw aan een haak: from the shapes of the animations (scripts/haakstanden.mjs makes ./haakstanden.js) ----
/** One of them in the drawing: the hook, the pole (if any) and the rope, moved by (dx, dy). */
function haakStuk(naam, dx, dy) {
  const { dik, touw: t, haak: hk, paal: pl, kop, dicht, eind: e } = HAAKSTANDEN[naam]; const zet = (p) => p.map(([x, y, z]) => [r1(x + dx), r1(y + dy), z]);
  const strengen = [...(pl ? [{ soort: 'paal', dik: r1(dik * pl.r * 2), p: zet(pl.p) }] : []), ...(hk ? [{ soort: 'kikker', dik: r1(dik * 2), p: zet(hk) }] : []),
    { dik, p: zet(t), ...(dicht ? { dicht: true } : { begin: 'staand', eind: e ? 'eind' : 'staand' }) }];
  return { strengen, kop: kop ? `<g transform="translate(${r1(kop.x + dx)} ${r1(kop.y + dy)}) rotate(${kop.hoek})"><ellipse rx="${kop.rx}" ry="${kop.ry}" class="sj-kop"/><ellipse rx="${r1(kop.rx * 0.5)}" ry="${r1(kop.ry * 0.5)}" class="sj-jaar"/></g>` : '' };
}
/** A few of them beside each other: [naam, dx, dy, title under it, x of the title]. */
function haakPlaatje(w, h, titel, stukken, { labels = [], na = '' } = {}) {
  const l = stukken.map(([naam, dx, dy]) => haakStuk(naam, dx, dy));
  return { w, h, titel, strengen: l.flatMap((q) => q.strengen), na: l.map((q) => q.kop).join('') + na + stukken.map(([, , , t, x]) => tekst(x, h - 8, t, { maat: 11, klasse: 'vet' })).join(''), labels };
}
const katteklauwDef = () => haakPlaatje(384, 236, 'Een katteklauw in drie stappen. 1: leg een bocht in het touw terug over de twee parten, zodat je twee lussen hebt. 2: draai elke lus twee keer naar buiten, de ene linksom en de andere rechtsom. 3: schuif de twee ogen samen over de haak; de parten gaan naar de last',
  [['klauw-lussen', 0, 0, '1. twee lussen', 62], ['klauw-gedraaid', 126, 0, '2. draaien', 188], ['klauw-haak', 252, 0, '3. aan de haak', 314]]);
const haaksteekDef = () => haakPlaatje(172, 232, 'De gewone haaksteek: het touw ligt in de haak, gaat achter de rug van de haak om, en het eind ligt in de keel van de haak onder het staande part, dat het vastklemt', [['haaksteek', 8, 0, '', 0]]);
const haaksteekKraagDef = () => haakPlaatje(172, 232, 'De stevigere haaksteek: in de haak, met een slag om de kraag en een slag om de haak, en het eind met een bindsel aan het staande part', [['haaksteek-kraag', 0, 0, '', 0]],
  { na: [172, 176.4, 180.8, 185.2].map((y) => stukTouw([[80.5, y], [106, y + 0.8]], 'garen', 3.4)).join('') });
const stropDef = () => haakPlaatje(190, 226, 'Een strop om een paal, met beide bochten samen in de haak van het blok: vier parten dragen de last', [['strop-haak', 6, 0, '', 0]]);
const stropDoorDef = () => haakPlaatje(190, 226, 'Een strop om een paal, met de ene bocht door de andere gestoken en alleen die in de haak', [['strop-door', 6, 0, '', 0]]);
const killickDef = () => haakPlaatje(360, 170, 'Een killicksteek: een timmersteek om de paal, en een halve steek vlak bij het eind dat voorop gaat. Zo hangt de paal in de lijn van het touw', [['killicksteek', 0, 0, '', 0]],
  { labels: [{ t: 'timmersteek', x: 104, y: 142, naar: [92, 112] }, { t: 'halve steek', x: 252, y: 142, naar: [258, 104] }, { t: 'hijsen', x: 340, y: 60, naar: [340, 74] }] });

export const HAAKKNOPEN = { 'sj-katteklauw': katteklauwDef, 'sj-haaksteek': haaksteekDef, 'sj-haaksteek-kraag': haaksteekKraagDef, 'sj-strop': stropDef, 'sj-strop-door': stropDoorDef, 'sj-killicksteek': killickDef };

// ---- verankeren ----

/** One picket, slanting away from the pull, the rope low. */
function piket() {
  const w = 320; const h = 210; const gy = 128;
  let uit = grond(gy, w);
  uit += paal(152, 196, 126, 54, 18, { kop2: true });
  uit += `<rect x="0" y="${gy + 1}" width="${w}" height="80" class="sj-grond-over"/>`;
  uit += touw(lijn([[312, 116], [146, 120]]), 6);
  uit += touw(lijn([[136, 112], [154, 118]]), 6) + touw(lijn([[137, 120], [155, 126]]), 6);
  uit += pijl(262, 98, 304, 98, { kracht: true }) + tekst(284, 88, 'trek', { maat: 10.5 });
  uit += `<path d="M126 54L118 14" class="sj-maat" stroke-dasharray="3 3"/>`;
  uit += wijs(60, 30, 'kop van de trek af', 128, 60, 'middle');
  uit += wijs(220, 168, 'touw laag, bij de grond', 152, 122, 'middle');
  uit += wijs(64, 186, 'het meeste in de grond', 140, 176, 'middle');
  return svg(w, h, 'Een piket: schuin in de grond geslagen met de kop van de trek af, het meeste in de grond, en het touw laag aan de piket, vlak bij de grond', uit);
}

/** Three groups of pickets in a row, three in front, then two, then one: the head of each group tied to the foot of
 *  the next. They lean 30 degrees back and stand so far apart that each tie is square to them. */
function haringenSerie() {
  const w = 440; const h = 220; const gy = 126; const hel = Math.tan(graad(30));
  let uit = grond(gy, w, 94);
  const voet = [110, 256, 402]; const kop = voet.map((x) => x - 148 * hel);   // feet at y 200, heads at y 52
  const opY = (i, y) => voet[i] - (200 - y) * hel;                              // the axis of group i at height y
  for (let i = 0; i < 3; i++) {
    for (let k = i; k >= 0; k--) uit += paal(voet[i] + k * 7, 200 - k * 4, kop[i] + k * 7, 52 - k * 4, 18, { kop2: true });
  }
  uit += `<rect x="0" y="${gy + 1}" width="${w}" height="94" class="sj-grond-over"/>`;
  for (let i = 2; i > 0; i--) {
    const a = [opY(i, 64) + 4, 64]; const b = [opY(i - 1, gy - 4) + 7, gy - 4];
    for (const o of [-3, 3]) uit += touw(lijn([[a[0], a[1] + o], [b[0], b[1] + o]]), 4.5);
    for (const f of [0.45, 0.55]) {
      const m = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
      uit += touw(lijn([[m[0] - 4, m[1] - 7], [m[0] + 4, m[1] + 7]]), 4.5);
    }
  }
  const x0 = opY(2, 116);
  uit += touw(lijn([[432, 114], [x0 + 10, 117]]), 6) + touw(lijn([[x0 - 8, 109], [x0 + 10, 114]]), 6) + touw(lijn([[x0 - 7, 117], [x0 + 11, 122]]), 6);
  uit += pijl(392, 96, 430, 96, { kracht: true }) + tekst(411, 86, 'trek', { maat: 10.5 });
  voet.forEach((x, i) => { uit += nummer(opY(i, 168), 168, i + 1); });
  uit += wijs(432, 22, 'voorop de meeste piketten', kop[2] + 4, 58, 'end');
  uit += wijs(150, 22, 'slingersjorring', (opY(2, 64) + opY(1, gy - 4)) / 2 + 6, 93, 'middle');
  uit += wijs(8, 210, 'kop naar de voet van de volgende, haaks op de piketten', (opY(1, 64) + opY(0, gy - 4)) / 2 + 6, 98, 'start');
  return svg(w, h, 'Haringen in serie: drie groepen piketten op een rij in het verlengde van de trek, voorop drie, dan twee, achteraan één, schuin van de trek af; het touw van de last zit laag aan de voorste groep, en de kop van elke groep is met een slingersjorring verbonden met de voet van de volgende, haaks op de piketten', uit);
}

/** A buried balk as anchor, in section: the rope comes up flat (here 20 degrees; at most 25 under a big pull). */
function dodeMan() {
  const w = 340; const h = 230; const gy = 70;
  let uit = `<rect x="0" y="${gy}" width="${w}" height="${h - gy}" class="sj-aarde"/><path d="M0 ${gy}H${w}" class="sj-maaiveld"/>`;
  // the trench, filled again and tamped; the side towards the load stays untouched, and a narrow slot leads the rope
  // up in a straight line, as flat as the pull
  const hel = 0.36;
  uit += `<path d="M40 ${gy}V178H100V166L340 ${r1(166 - 240 * hel)}V${gy}H${r1(100 + (138 - gy) / hel)}L100 138V${gy}Z" class="sj-grond"/>`;
  uit += `<path d="M40 ${gy}V178H100V166L340 ${r1(166 - 240 * hel)}M${r1(100 + (138 - gy) / hel)} ${gy}L100 138V${gy}" class="sj-onder"/>`;
  uit += paal(108, 118, 108, 204, 12, { kop1: true });
  const ex = 70 + (152 - gy) / hel;
  uit += touw(lijn([[70, 152], [ex, gy], [340, gy - (340 - ex) * hel]]), 6);
  uit += kopVanBoven(70, 152, 20);
  uit += pijl(262, 30, 318, 10, { kracht: true }) + tekst(290, 14, 'trek', { maat: 10.5, anker: 'end' });
  uit += wijs(8, 30, 'sleuf weer dicht en aangestampt', 64, 100, 'start');
  uit += wijs(8, 222, 'balk, dwars op de trek', 58, 170, 'start');
  uit += wijs(200, 214, 'piket voor de balk', 112, 196, 'middle');
  uit += wijs(332, 170, 'touw door een schuine geul,', 200, 106, 'end') + tekst(332, 184, 'niet steiler dan 25°', { anker: 'end', maat: 10.5 });
  return svg(w, h, 'Dode man, in doorsnede: een balk ligt dwars op de trek diep in een sleuf, tegen de vaste grond aan de kant van de last, met een piket ervoor in de vaste grond; het touw komt in een rechte lijn door een smalle schuine geul in de richting van de last naar boven, niet steiler dan 25 graden, en de sleuf is weer dichtgegooid en aangestampt', uit);
}

/** A tree as anchor: rope low round the trunk, over a protection. */
function boomanker() {
  const w = 320; const h = 260; const gy = 224;
  let uit = grond(gy, w, 36);
  uit += `<path d="M106 ${gy}Q120 ${gy - 20} 120 ${gy - 60}V10H180V${gy - 60}Q180 ${gy - 20} 196 ${gy}Z" class="sj-stam"/>`;
  for (const [x, y1, y2] of [[132, 24, 90], [150, 60, 150], [166, 20, 110], [140, 120, 150], [160, 180, 190]]) uit += `<path d="M${x} ${y1}V${y2}" class="sj-schors"/>`;
  uit += `<rect x="114" y="160" width="72" height="40" rx="6" class="sj-jute"/>`;
  for (let x = 120; x < 184; x += 8) uit += `<path d="M${x} 162V198" class="sj-jute-lijn"/>`;
  uit += touw(lijn([[116, 178], [184, 182]]), 7) + touw(`M${P(184, 176)}L${P(312, 168)}`, 7) + touw(`M${P(184, 186)}L${P(312, 186)}`, 7);
  uit += pijl(262, 150, 306, 150, { kracht: true }) + tekst(284, 140, 'trek', { maat: 10.5 });
  uit += wijs(60, 120, 'jute of een oude mat', 118, 170, 'middle');
  uit += wijs(256, 236, 'laag bij de grond', 184, 196, 'middle');
  uit += `<path d="M120 46H180M120 40v12M180 40v12" class="sj-maat"/>` + tekst(222, 50, '≥ 30 cm dik', { maat: 10.5 });
  return svg(w, h, 'Een boom als anker: een levende boom van minstens 30 centimeter dik; het touw laag om de stam, vlak bij de grond, over een boombescherming van jute of een oude mat', uit);
}

/** A mast with its tuien to pickets. */
function tuien() {
  const w = 320; const h = 290; const gy = 252;
  let uit = grond(gy, w, 38);
  uit += `<path d="M164 60L184 270" class="sj-wijs" stroke-dasharray="5 4"/>`;
  uit += touw(lijn([[156, 58], [44, 244]]), 4.5) + touw(lijn([[164, 58], [276, 244]]), 4.5);
  uit += paal(160, gy + 8, 160, 18, 18, { kop2: true });
  uit += mastworpStaand(160, 52, 18, { staart: 0 });
  for (const x of [38, 282]) uit += paal(x + (x < 160 ? 6 : -6), gy + 14, x - (x < 160 ? 6 : -6), gy - 18, 9, { kop2: true });
  uit += wijs(8, 30, 'mastworp hoog aan de mast', 150, 58, 'start');
  uit += wijs(268, 112, 'tui', 232, 172, 'middle');
  uit += wijs(312, 282, 'derde tui naar achteren', 184, 268, 'end');
  uit += wijs(56, 280, 'anker', 40, 244, 'middle');
  return svg(w, h, 'Tuien: een mast met touwen van hoog aan de mast schuin naar ankers in de grond, in drie richtingen rondom, met een mastworp aan de mast', uit);
}

/** A tree pulled by a bridge, guyed back to a second tree. */
function bomenTuien() {
  const w = 360; const h = 250; const gy = 214;
  let uit = grond(gy, w, 36);
  const boom = (x, s) => `<circle cx="${x}" cy="${46 * s + 20}" r="${50 * s}" class="sj-kruin"/>`
    + `<path d="M${x - 16 * s} ${gy}Q${x - 10 * s} ${gy - 16} ${x - 10 * s} ${gy - 40}V${60 * s}H${x + 10 * s}V${gy - 40}Q${x + 10 * s} ${gy - 16} ${x + 16 * s} ${gy}Z" class="sj-stam"/>`;
  uit += boom(76, 0.85) + boom(246, 1.1);
  uit += `<rect x="232" y="90" width="28" height="16" rx="3" class="sj-jute"/><rect x="62" y="186" width="28" height="16" rx="3" class="sj-jute"/>`;
  uit += touw(lijn([[236, 98], [86, 194]]), 5);
  uit += touw(lijn([[258, 190], [354, 184]]), 6) + `<rect x="232" y="182" width="28" height="16" rx="3" class="sj-jute"/>`;
  uit += pijl(304, 162, 348, 162, { kracht: true }) + tekst(326, 152, 'brug', { maat: 10.5 });
  uit += wijs(178, 40, 'tui hoog aan de boom', 210, 112, 'middle');
  uit += wijs(60, 240, 'laag aan de tweede boom', 86, 196, 'start');
  return svg(w, h, 'Bomen tuien: de boom waar een brug aan trekt, wordt hoger aan de stam met een tui de andere kant op vastgezet, laag aan een tweede boom; om beide bomen boombescherming', uit);
}

// ---- materiaal ----

function pionierpaal() {
  const w = 360; const h = 160;
  let uit = paal(24, 76, 336, 76, 36, { kop1: true, kop2: true, d2: 24 });
  uit += `<path d="M34 58.6V93.4h8V58.6z" class="sj-verf-a"/><path d="M318 64.3v23.4h8V64.3z" class="sj-verf-a"/>`;
  uit += `<path d="M44 58.9V93.1h6V58.9z" class="sj-verf-b"/><path d="M310 64.5v23h6v-23z" class="sj-verf-b"/>`;
  uit += wijs(70, 132, 'dikke kant: de voet', 30, 92, 'middle');
  uit += wijs(272, 134, 'dunne kant: minstens 8–10 cm', 334, 88, 'middle');
  uit += wijs(178, 30, 'kleurcode: lengte, jaar of groep', 314, 64, 'middle');
  return svg(w, h, 'Een pionierpaal: rond, zonder schors, met een dikke kant (de voet) en een dunne kant die voor een dragende paal minstens 8 tot 10 centimeter dik is, en een kleurcode van verfstreepjes op de uiteinden', uit);
}

function sjortouw() {
  const w = 320; const h = 200;
  // opgeschoten as in the drawing touw-opschieten, the start of the rope out to the right
  let uit = `<g transform="translate(-6 12) scale(0.8)">${opgeschotenBos({ begin: false })}</g>`;
  uit += touw(`M${P(108, 166)}C${P(150, 180)} ${P(200, 154)} ${P(240, 142)}S${P(266, 140)} ${P(276, 146)}`, 6);
  uit += `<path d="M${P(270, 140)}l10 9" class="sj-touw-rand" stroke-width="7.5"/>`;
  uit += eind(282, 150, 40, 6);
  uit += wijs(312, 30, '5 tot 7 meter, opgeschoten', 128, 110, 'end');
  uit += wijs(312, 190, 'eind afgewerkt, met een puntje', 280, 152, 'end');
  uit += wijs(8, 30, '8 tot 12 mm dik', 78, 130, 'start');
  return svg(w, h, 'Een sjortouw van 8 tot 12 millimeter dik en 5 tot 7 meter lang, opgeschoten, met een afgewerkt eind met een puntje', uit);
}

function houtControleren() {
  const w = 360; const h = 220;
  let uit = paal(20, 120, 340, 120, 40, { kop1: true, kop2: true });
  uit += `<path d="M80 101l10 6 -4 6 12 5 -6 5 10 6 -8 6 6 4 -12 -3 4 -6 -10 -5 5 -6 -11 -5z" class="sj-scheur"/>`;
  uit += `<ellipse cx="186" cy="124" rx="34" ry="14" class="sj-rot"/>`;
  // the knock: a hammer on the sound part, and what you hear on each part
  uit += `<path d="M300 86L336 30" style="stroke: var(--sj-hout-rand); stroke-width: 7; stroke-linecap: round"/><path d="M300 86L336 30" style="stroke: var(--sj-hout); stroke-width: 4.5; stroke-linecap: round"/>`;
  uit += `<rect x="284" y="78" width="34" height="18" rx="3" transform="rotate(33 301 87)" class="sj-metaal"/>`;
  uit += tekst(186, 88, 'doef', { maat: 12, klasse: 'vet rood-tekst' }) + tekst(262, 84, 'tok', { maat: 12, klasse: 'vet accent-tekst' });
  uit += wijs(8, 30, 'scheur: past er een vinger in, dan afkeuren', 90, 106, 'start');
  uit += wijs(186, 196, 'rot: zacht en donker, klinkt dof', 186, 132, 'middle');
  uit += wijs(352, 172, 'gezond: klinkt helder', 300, 132, 'end');
  return svg(w, h, 'Pionierhout controleren: een paal met een scheur waar een vinger in past (afkeuren) en een rotte plek die zacht en donker is; kloppen met een hamer: gezond hout klinkt helder (tok), rot klinkt dof (doef)', uit);
}

function houtOpslag() {
  const w = 360; const h = 230; const gy = 200;
  let uit = grond(gy, w, 30);
  for (const x of [74, 286]) uit += paal(x, gy + 6, x, 66, 10);
  uit += `<path d="M44 74L316 50" class="sj-hout" stroke-width="2" style="stroke-width: 10; stroke: var(--sj-hout-rand)"/>`;
  uit += `<path d="M44 74L316 50" style="stroke: var(--sj-hout-licht); stroke-width: 7"/>`;
  for (const x of [110, 250]) uit += `<rect x="${x - 6}" y="168" width="12" height="32" class="sj-hout"/>`;
  for (let rij = 0; rij < 3; rij++) for (let i = 0; i < 9 - rij; i++) uit += kopVanBoven(112 + i * 17 + rij * 8.5, 158 - rij * 16, 8);
  for (let i = 0; i < 7; i++) uit += `<path d="M${16 + i * 6} ${20 + i * 3}l-4 14" class="sj-regen"/><path d="M${326 + (i % 3) * 8} ${20 + i * 6}l-4 14" class="sj-regen"/>`;
  uit += pijl(26, 126, 74, 126) + pijl(26, 142, 74, 142) + pijl(290, 134, 340, 134);
  uit += wijs(180, 22, 'uit de regen: onder een afdak', 180, 60, 'middle');
  uit += wijs(36, 186, 'wind erdoor', 46, 136, 'middle');
  uit += wijs(186, 222, 'van de grond, op dwarsliggers', 110, 180, 'start');
  return svg(w, h, 'Pionierhout opslaan: de palen liggen onder een afdak, uit de regen, op dwarsliggers van de grond, en de wind kan er doorheen waaien', uit);
}

function wig() {
  const w = 300; const h = 260; const d = 30;
  let uit = paal(122, 250, 122, 14, d, { kop2: true }) + paal(152, 250, 152, 14, d, { kop2: true });
  for (let i = 0; i < 7; i++) { const y = 124 + i * 5; const s = i % 2 ? -2 : 2; uit += touw(lijn([[104, y - s], [170, y + s]]), 5); }
  uit += `<path d="M131 92h14l-7 62z" class="sj-hout-licht"/>`;
  uit += pijl(138, 46, 138, 86);
  uit += wijs(234, 60, 'van boven naar beneden', 140, 66, 'middle');
  uit += wijs(234, 112, 'wig', 143, 104, 'middle');
  uit += wijs(292, 196, 'trekt alle slagen strak', 168, 150, 'end');
  return svg(w, h, 'Een wig: een driehoekig stuk hout dat van boven naar beneden tussen de palen en de slagen van een sjorring is geslagen, zodat alle slagen strak staan', uit);
}

function gereedschap() {
  const w = 360; const h = 190;
  let uit = '';
  // moker
  uit += paal(46, 150, 46, 60, 7) + `<rect x="24" y="44" width="44" height="22" rx="3" class="sj-metaal"/>`;
  // grondboor
  uit += `<path d="M110 52H150M130 52V128" class="sj-metaal-lijn" stroke-width="5"/>`;
  uit += `<path d="M130 128l-10 6 20 6 -20 6 20 6 -10 6" fill="none" class="sj-metaal-lijn" stroke-width="3"/>`;
  // spade
  uit += paal(196, 120, 196, 46, 7) + `<path d="M186 46h20M182 120h28v24q-14 12 -28 0z" class="sj-metaal"/>`;
  // wig
  uit += `<path d="M244 70h24l-12 70z" class="sj-hout-licht"/>`;
  // ladder
  uit += `<path d="M300 40L292 150M336 40L344 150" class="sj-metaal-lijn" stroke-width="5"/>`;
  for (let i = 0; i < 5; i++) uit += `<path d="M${299 - i * 1.6} ${56 + i * 22}H${337 + i * 1.6}" class="sj-metaal-lijn" stroke-width="4"/>`;
  uit += tekst(46, 176, 'moker', { maat: 10.5 }) + tekst(130, 176, 'grondboor', { maat: 10.5 }) + tekst(196, 176, 'spade', { maat: 10.5 })
    + tekst(256, 176, 'wig', { maat: 10.5 }) + tekst(318, 176, 'ladder', { maat: 10.5 });
  return svg(w, h, 'Pioniergereedschap: een moker, een grondboor, een spade, een wig en een ladder', uit);
}

// ---- krachten ----

function doorhang() {
  const w = 360; const h = 210;
  let uit = '';
  for (const x of [22, 338]) uit += paal(x, 190, x, 40, 14, { kop2: true });
  uit += `<path d="M22 56L338 56" class="sj-hulp"/>`;
  uit += touw(lijn([[24, 56], [180, 104], [336, 56]]), 5);
  uit += `<path d="M180 104V128" class="sj-metaal-lijn" stroke-width="3"/><rect x="156" y="128" width="48" height="36" rx="4" class="sj-last"/>` + tekst(180, 151, '50 kg', { maat: 11, klasse: 'vet' });
  uit += `<path d="M180 56V104M174 56h12" class="sj-maat"/>` + tekst(174, 80, 'doorhang', { maat: 10.5, anker: 'end' });
  uit += pijl(124, 87, 52, 65, { kracht: true }) + pijl(236, 87, 308, 65, { kracht: true });
  uit += tekst(80, 96, 'kracht in het touw', { maat: 10.5, klasse: 'rood-tekst' });
  uit += tekst(180, 40, 'strakker = veel meer kracht', { maat: 10.5, klasse: 'accent-tekst' });
  uit += pijl(180, 172, 180, 200, { kracht: true });
  return svg(w, h, 'Krachten in een strak touw: een last van 50 kilo in het midden van een gespannen touw tussen twee palen; hoe minder het touw doorhangt, hoe groter de kracht in het touw en op de ankers', uit);
}

// ---- veilig bouwen ----

/** A small person standing with the feet at (x, y), about 56 px tall; `armen` as [[dx, dy], [dx, dy]] for the hands
 *  (from the shoulders), `helm` puts a helmet on. */
function poppetje(x, y, { armen = [[-10, 22], [10, 22]], helm = false, klasse = '' } = {}) {
  const sx = x; const sy = y - 40;
  let uit = `<circle cx="${r1(x)}" cy="${r1(y - 50)}" r="6.5" class="vol ${klasse}"/>`;
  uit += `<path d="M${P(x, y - 43)}V${r1(y - 20)}M${P(x, y - 20)}L${P(x - 7, y)}M${P(x, y - 20)}L${P(x + 7, y)}`
    + armen.map(([dx, dy]) => `M${P(sx, sy)}L${P(sx + dx, sy + dy)}`).join('') + `" class="lijn dik ${klasse}"/>`;
  if (helm) uit += `<path d="M${P(x - 8, y - 50)}a8 8 0 0 1 16 0z" class="accent"/>`;
  return uit;
}
/** A tree from the side: a crown and a trunk standing on the ground at gy, the trunk w wide. */
function boomZij(x, gy, top, w = 22) {
  return `<circle cx="${x}" cy="${top + 4}" r="${w * 1.5}" class="sj-kruin"/><circle cx="${x - w * 0.9}" cy="${top + w * 1.1}" r="${w}" class="sj-kruin"/>`
    + `<circle cx="${x + w * 0.9}" cy="${top + w * 1.1}" r="${w}" class="sj-kruin"/>`
    + `<path d="M${x - w / 2 - 5} ${gy}Q${x - w / 2} ${gy - 8} ${x - w / 2} ${gy - 24}V${top + w}H${x + w / 2}V${gy - 24}Q${x + w / 2} ${gy - 8} ${x + w / 2 + 5} ${gy}Z" class="sj-stam"/>`;
}
/** Jute round a trunk at x (w wide), from y1 to y2. */
const jute = (x, w, y1, y2) => `<rect x="${x - w / 2 - 2}" y="${y1}" width="${w + 4}" height="${y2 - y1}" rx="3" class="sj-jute"/>`;
/** A rope from a to b that hangs through the point m: two straight parts, as a loaded rope does. */
const hangend = (a, m, b, dik = 5) => touw(lijn([a, m, b]), dik);

/** A rope course from the side: two thick trees with protection, a walking rope and a hand rope that both hang a
 *  little, a scout on it, a leader watching, soft ground under it; and from above: never over a road or path. */
function touwbaan() {
  const w = 360; const h = 336; const gy = 224;
  let uit = grond(gy, w, 14);
  uit += boomZij(36, gy, 26, 22) + boomZij(324, gy, 26, 22);
  for (const x of [36, 324]) uit += jute(x, 22, 96, 116) + jute(x, 22, 142, 162);
  const lt = [[47, 152], [180, 178], [313, 152]];
  const ht = [[47, 106], [180, 132], [313, 106]];
  uit += `<path d="M47 152H313" class="sj-hulp"/>`;
  uit += hangend(...lt) + hangend(...ht);
  uit += poppetje(180, 176, { armen: [[-11, 7], [11, 7]] });
  uit += `<path d="M110 152V164.5" class="sj-maat"/><path d="M105 152h10M105 164.5h10" class="sj-maat"/>`;
  uit += wijs(140, 202, 'speling: laat hem doorhangen', 112, 162, 'middle');
  uit += wijs(180, 18, 'dikke, levende boom met boombescherming', 314, 104, 'middle');
  uit += poppetje(244, gy + 12, { armen: [[-8, 22], [8, 22]] });
  uit += tekst(232, 222, 'toezicht', { maat: 10.5, anker: 'end' });
  uit += tekst(180, 246, 'zachte grond, niets eronder', { maat: 10.5, klasse: 'stil' });
  // from above: the rope may not cross a road or path
  uit += `<rect x="16" y="282" width="180" height="26" class="vlak2"/><path d="M16 282H196M16 308H196" class="lijn dun stil"/>`;
  uit += `<path d="M22 295H190" class="lijn dun stil" stroke-dasharray="8 6"/>`;
  uit += `<circle cx="106" cy="268" r="9" class="sj-kruin"/><circle cx="106" cy="322" r="9" class="sj-kruin"/>`;
  uit += `<path d="M106 277V313" class="sj-touw-rand" stroke-width="5"/><path d="M106 277V313" class="sj-touw-lijf" stroke-width="3"/>`;
  uit += fout(106, 295);
  uit += tekst(206, 286, 'nooit over een weg,', { maat: 10.5, anker: 'start' }) + tekst(206, 300, 'fietspad of voetpad', { maat: 10.5, anker: 'start' });
  uit += tekst(206, 314, '(van boven gezien)', { maat: 9.5, anker: 'start', klasse: 'stil' });
  return svg(w, h, 'Een veilige touwbaan van opzij: een looptouw en een handtouw tussen twee dikke, levende bomen met boombescherming; beide touwen hangen wat door en zijn niet snaarstrak; een scout loopt erop, iemand van de leiding houdt toezicht, en eronder is zachte grond zonder obstakels. Van boven gezien: een touwbaan loopt nooit over een weg, fietspad of voetpad', uit);
}

/** A side of a tower as a frame: two poles from a to b, d apart, with three rungs and a brace. */
function raam([ax, ay], [bx, by], d = 22) {
  const l = Math.hypot(bx - ax, by - ay); const nx = (-(by - ay) / l) * d / 2; const ny = ((bx - ax) / l) * d / 2;
  let uit = paal(ax + nx, ay + ny, bx + nx, by + ny, 7) + paal(ax - nx, ay - ny, bx - nx, by - ny, 7);
  for (const f of [0.1, 0.5, 0.9]) {
    const x = ax + (bx - ax) * f; const y = ay + (by - ay) * f;
    uit += paal(x + nx * 1.5, y + ny * 1.5, x - nx * 1.5, y - ny * 1.5, 5);
  }
  const p = (f, s) => [ax + (bx - ax) * f + nx * s, ay + (by - ay) * f + ny * s];
  uit += paal(...p(0.1, 1), ...p(0.5, -1), 4) + paal(...p(0.5, 1), ...p(0.9, -1), 4);
  return uit;
}
/** High objects: build them lying on the ground, pull them upright with nobody underneath, then guy them, with sand
 *  at the foot. */
function hoogBouwen() {
  const w = 360; const h = 262; const gy = 206;
  let uit = grond(gy, w, 24);
  for (const x of [120, 240]) uit += `<path d="M${x} 30V${gy - 4}" class="lijn haar"/>`;
  // 1: lying
  uit += nummer(16, 24, 1) + raam([12, gy - 12], [108, gy - 12], 18);
  // 2: being raised round its foot, pulled to an anchor, held back by a second line
  uit += `<path d="M203 ${gy}L145 ${gy}L150 115Z" class="cirkel"/><path d="M203 ${gy}L145 ${gy}L150 115" class="lijn rood-lijn" stroke-dasharray="4 3"/>`;
  uit += raam([200, gy - 6], [150, 115], 16);
  uit += touw(lijn([[150, 110], [232, gy - 4]]), 4) + touw(lijn([[146, 112], [128, gy - 4]]), 3.5);
  uit += paal(236, gy + 8, 230, gy - 12, 6, { kop2: true }) + paal(126, gy + 8, 130, gy - 12, 6, { kop2: true });
  uit += pijl(214, 172, 228, 188) + nummer(136, 24, 2);
  // 3: upright, with guys and sand
  uit += `<path d="M268 ${gy}Q300 ${gy - 18} 332 ${gy}Z" class="sj-zand"/>`;
  uit += raam([300, gy - 2], [300, 70], 16);
  uit += touw(lijn([[296, 74], [250, gy - 4]]), 3.5) + touw(lijn([[304, 74], [350, gy - 4]]), 3.5);
  uit += paal(254, gy + 8, 248, gy - 12, 6, { kop2: true }) + paal(346, gy + 8, 352, gy - 12, 6, { kop2: true });
  uit += nummer(256, 24, 3);
  uit += tekst(60, 228, 'liggend bouwen,', { maat: 10.5 }) + tekst(60, 242, 'op de grond', { maat: 10.5 });
  uit += tekst(180, 228, 'overeind trekken,', { maat: 10.5 }) + tekst(180, 242, 'niemand eronder', { maat: 10.5 });
  uit += tekst(300, 228, 'tuien vast,', { maat: 10.5 }) + tekst(300, 242, 'zand eronder', { maat: 10.5 });
  return svg(w, h, 'Hoog bouwen in drie stappen: 1, de zijkant van een toren liggend op de grond bouwen; 2, hem om zijn voet overeind trekken met een touw naar een anker, met een tweede touw dat tegenhoudt, en niemand in de strook waar hij kan vallen; 3, staand, met tuien naar ankers en zand onder de voet', uit);
}

/** Temporary and permanent: a pioneered swing for a camp (no inspection, but zorgplicht) next to a playground climbing
 *  frame that stays (inspected, a logbook, at most 3 m free fall). */
function tijdelijkVast() {
  const w = 360; const h = 238; const gy = 168;
  let uit = grond(gy, w, 14);
  uit += `<path d="M180 20V${gy - 4}" class="lijn haar"/>`;
  // left: two A-frames with a top beam and a swing, in pioneer wood
  for (const x of [40, 140]) uit += paal(x - 22, gy, x + 4, 46, 8, { kop2: true }) + paal(x + 22, gy, x - 4, 46, 8, { kop2: true });
  uit += paal(26, 58, 154, 58, 9, { kop1: true, kop2: true });
  uit += `<path d="M76 62V128M104 62V128" class="sj-touw-rand" stroke-width="3.6"/><path d="M76 62V128M104 62V128" class="sj-touw-lijf" stroke-width="2"/>`;
  uit += `<rect x="70" y="128" width="40" height="7" rx="2" class="sj-hout-licht"/>`;
  uit += tekst(90, 20, 'op kamp gepionierd', { maat: 11, klasse: 'vet' });
  uit += tekst(90, 194, 'tijdelijk: geen keuring,', { maat: 10.5 }) + tekst(90, 208, 'wel zorgplicht', { maat: 10.5, klasse: 'vet' });
  // right: a fixed climbing frame with a platform, its free fall height marked
  uit += `<path d="M216 ${gy}V60M300 ${gy}V60M216 92H300M216 60H300" class="lijn dik stil"/>`;
  for (let y = 112; y < gy; y += 18) uit += `<path d="M216 ${y}H236" class="lijn stil"/>`;
  uit += `<path d="M300 92L344 ${gy}" class="lijn dik stil"/>`;
  uit += `<path d="M206 92V${gy}M201 92h10M201 ${gy}h10" class="sj-maat"/>`;
  uit += tekst(200, 134, 'max.', { maat: 9.5, anker: 'end' }) + tekst(200, 146, '3 m', { maat: 10.5, anker: 'end', klasse: 'vet' });
  uit += `<rect x="252" y="112" width="30" height="38" rx="2" class="vlak"/><rect x="252" y="112" width="30" height="38" rx="2" class="lijn dun"/>`;
  for (let y = 122; y < 146; y += 7) uit += `<path d="M257 ${y}h20" class="lijn haar"/>`;
  uit += tekst(267, 108, 'logboek', { maat: 9.5, klasse: 'stil' });
  uit += tekst(270, 20, 'vast speeltoestel', { maat: 11, klasse: 'vet' });
  uit += tekst(270, 194, 'blijft staan: gekeurd,', { maat: 10.5 }) + tekst(270, 208, 'met een logboek', { maat: 10.5 });
  uit += tekst(180, 230, 'die 3 meter komt uit de regels voor vaste speeltoestellen', { maat: 9.5, klasse: 'stil' });
  return svg(w, h, 'Tijdelijk of vast. Links een schommel die op kamp is gepionierd: tijdelijk, dus geen keuring, wel zorgplicht. Rechts een vast speeltoestel dat blijft staan: dat moet gekeurd zijn, de beheerder houdt een logboek bij, en iemand mag er niet meer dan 3 meter vrij vanaf kunnen vallen', uit);
}


/** A heavy anchor from above: more pickets side by side in front, more in a row behind; and the chain from rope to
 *  anchor, of which the weakest part decides. */
function grondanker() {
  const w = 360; const h = 250;
  let uit = `<rect x="0" y="0" width="${w}" height="164" class="sj-grond"/>`;
  uit += tekst(10, 18, 'van boven gezien', { maat: 9.5, anker: 'start', klasse: 'stil' });
  const voor = [[244, 62], [244, 106]]; const mid = [174, 84]; const achter = [104, 84];
  // the band from the bridge round both front pickets
  uit += touw(`M352 80L${P(256, 58)}A10 10 0 0 0 ${P(246, 52)}`, 5) + touw(`M352 88L${P(256, 110)}A10 10 0 0 1 ${P(246, 116)}`, 5);
  uit += touw(lijn([[236, 56], [234, 112]]), 5);
  // lashings back to the next picket, and on to the last one
  for (const [x, y] of voor) for (const o of [-2.5, 2.5]) uit += touw(lijn([[x - 8, y + o], [mid[0] + 8, mid[1] + o]]), 3.5);
  for (const o of [-2.5, 2.5]) uit += touw(lijn([[mid[0] - 8, mid[1] + o], [achter[0] + 8, achter[1] + o]]), 3.5);
  for (const [x, y] of [...voor, mid, achter]) uit += kopVanBoven(x, y, 9);
  uit += pijl(300, 132, 346, 132, { kracht: true }) + tekst(322, 150, 'naar de brug', { maat: 10.5 });
  uit += wijs(244, 34, 'voorop meer naast elkaar', 244, 53, 'middle');
  uit += wijs(70, 136, 'erachter in serie', 104, 93, 'middle');
  // the chain
  const delen = ['touw', 'knoop', 'sluiting', 'takel', 'anker'];
  delen.forEach((d, i) => {
    const x = 38 + i * 71;
    if (i) uit += `<path d="M${x - 45} 196H${x - 26}" class="lijn dik stil"/>`;
    uit += `<rect x="${x - 26}" y="182" width="52" height="28" rx="14" class="vlak2"/><rect x="${x - 26}" y="182" width="52" height="28" rx="14" class="lijn dun"/>`;
    uit += tekst(x, 200, d, { maat: 10.5 });
  });
  uit += tekst(180, 234, 'het zwakste deel bepaalt wat het geheel houdt', { maat: 10.5, klasse: 'vet' });
  return svg(w, h, 'Een zwaar grondanker van boven gezien: het touw van de brug loopt om twee piketten naast elkaar voorop, die allebei vastzitten aan een piket erachter, en die weer aan een piket daarachter. Daaronder de keten touw, knoop, sluiting, takel en anker: het zwakste deel bepaalt wat het geheel houdt', uit);
}

/** Your own safety: helmet, gloves and sturdy shoes; and from above, how a long pole sweeps round when you turn. */
function eigenVeiligheid() {
  const w = 360; const h = 230; const gy = 188;
  let uit = grond(gy, 170, 14);
  // the scout at twice the size of the others
  let pop = poppetje(0, 0, { armen: [[-14, 20], [14, 20]], helm: true });
  for (const x of [-14, 14]) pop += `<circle cx="${x}" cy="-20" r="4.5" class="accent"/>`;
  for (const x of [-7, 7]) pop += `<rect x="${x - 6}" y="-5" width="12" height="6" rx="2" class="vol"/>`;
  uit += `<g transform="translate(70 ${gy}) scale(2)">${pop}</g>`;
  uit += wijs(26, 34, 'helm', 62, 82, 'middle');
  uit += wijs(166, 112, 'handschoenen', 100, 148, 'end');
  uit += wijs(166, 214, 'stevige schoenen', 86, 184, 'end');
  // from above: one person turns with a long pole, the other end sweeps round
  uit += `<path d="M180 20V${h - 10}" class="lijn haar"/>`;
  uit += tekst(270, 18, 'van boven gezien', { maat: 9.5, klasse: 'stil' });
  uit += `<circle cx="250" cy="110" r="78" class="cirkel"/><circle cx="250" cy="110" r="78" class="lijn rood-lijn" stroke-dasharray="5 4"/>`;
  uit += paal(204, 128, 312, 86, 8, { kop1: true, kop2: true });
  uit += `<path d="M${P(250 + 78 * Math.cos(-0.37), 110 + 78 * Math.sin(-0.37))}A78 78 0 0 1 ${P(250 + 78 * Math.cos(0.5), 110 + 78 * Math.sin(0.5))}" class="sj-pijl"/>`;
  uit += `<circle cx="250" cy="110" r="9" class="vol"/>`;
  uit += `<circle cx="306" cy="168" r="9" class="vol"/>` + fout(330, 186);
  uit += tekst(270, 212, 'je draait: de paal draait mee', { maat: 10.5 });
  return svg(w, h, 'Je eigen veiligheid. Links een scout met een helm, werkhandschoenen en stevige schoenen. Rechts van boven gezien: wie met een lange paal draait, zwaait de andere kant van de paal rond, en raakt wie daar staat', uit);
}

/** An example bouwplan for a bok: a sketch with measures, the materials, the tasks and the safety. */
function bouwplan() {
  const w = 360; const h = 262;
  let uit = `<rect x="8" y="8" width="344" height="246" rx="6" class="vlak"/><rect x="8" y="8" width="344" height="246" rx="6" class="lijn dun"/>`;
  uit += tekst(20, 30, 'Bouwplan: bok', { maat: 12, anker: 'start', klasse: 'vet' });
  // the sketch
  const gy = 214;
  uit += `<path d="M24 ${gy}H166" class="lijn dun stil"/>`;
  uit += `<path d="M58 ${gy}L102 62M146 ${gy}L94 62M64 192H140" class="lijn dik"/>`;
  uit += `<path d="M30 ${gy}L98 84L166 ${gy}" class="lijn dun stil" stroke-dasharray="4 3"/>`;
  uit += `<circle cx="98" cy="80" r="7" class="lijn accent-lijn"/><circle cx="69" cy="192" r="5" class="lijn accent-lijn"/><circle cx="135" cy="192" r="5" class="lijn accent-lijn"/>`;
  uit += tekst(112, 72, 'vorksjorring', { maat: 9.5, anker: 'start' });
  uit += tekst(102, 232, '2 × kruissjorring', { maat: 9.5 });
  uit += tekst(26, 140, 'tui', { maat: 9.5, anker: 'start', klasse: 'stil' });
  uit += `<path d="M50 ${gy - 6}L92 58" class="sj-maat"/>` + tekst(56, 110, '4 m', { maat: 10.5, anker: 'end' });
  // the lists
  const lijst = (x, y, kop, regels) => tekst(x, y, kop, { maat: 10.5, anker: 'start', klasse: 'vet' })
    + regels.map((r, i) => tekst(x, y + 14 * (i + 1), r, { maat: 10, anker: 'start' })).join('');
  uit += `<path d="M184 44V240" class="lijn haar"/>`;
  uit += lijst(194, 54, 'Materiaal', ['2 palen van 4 m', '1 paal: dwarsbalk', '3 sjortouwen', '2 tuien, 2 ankers']);
  uit += lijst(194, 138, 'Taken', ['wie heeft de leiding', 'wie sjort wat']);
  uit += lijst(194, 194, 'Veiligheid', ['EHBO-kist, telefoon', 'max. tegelijk: ...']);
  return svg(w, h, 'Een voorbeeld van een bouwplan voor een bok: een schets met twee palen van 4 meter, een vorksjorring bovenaan, een dwarsbalk met twee kruissjorringen en twee tuien; een materiaallijst; wie wat doet; en de veiligheid, zoals de EHBO-kist en hoeveel mensen er tegelijk op mogen', uit);
}

export default {
  'sj-kruissjorring': kruissjorring,
  ...GELEGD,
  'sj-steigersjorring-plekken': steigerPlekken,
  'sj-woelen': woelen,
  'sj-blok': takels.blok,
  'sj-enkele-jol': takels.enkeleJol,
  'sj-dubbele-jol': takels.dubbeleJol,
  'sj-klaploper': takels.klaploper,
  'sj-derdehand': takels.derdehand,
  'sj-vierloper': takels.vierloper,
  ...takels.hijsPlaatjes,
  'sj-piket': piket,
  'sj-haringen-serie': haringenSerie,
  'sj-dode-man': dodeMan,
  'sj-boomanker': boomanker,
  'sj-tuien': tuien,
  'sj-bomen-tuien': bomenTuien,
  'sj-pionierpaal': pionierpaal,
  'sj-sjortouw': sjortouw,
  'sj-hout-controleren': houtControleren,
  'sj-hout-opslag': houtOpslag,
  'sj-wig': wig,
  'sj-gereedschap': gereedschap,
  'sj-doorhang': doorhang,
  'sj-touwbaan': touwbaan,
  'sj-hoog-bouwen': hoogBouwen,
  'sj-tijdelijk-vast': tijdelijkVast,
  'sj-blok-keuren': takels.blokKeuren,
  'sj-grondanker': grondanker,
  'sj-eigen-veiligheid': eigenVeiligheid,
  'sj-bouwplan': bouwplan,
  'sj-katteklauw': () => knoop(katteklauwDef()),
  'sj-haaksteek': () => knoop(haaksteekDef()),
  'sj-strop': () => knoop(stropDef()),
  'sj-strop-door': () => knoop(stropDoorDef()),
  'sj-haaksteek-kraag': () => knoop(haaksteekKraagDef()),
  'sj-killicksteek': () => knoop(killickDef()),
  'tb-touwbrug-varianten': touwbrugVarianten,
  'tb-buikschuif': buikschuifHouding,
  'tb-spanknoop': spanknoop,
  'tb-valgebied': valgebied,
  'bw-scharnier': scharnier,
  'bw-oprichten': takels.oprichtPlaatje,
};

// for the piece that lets you check material (../doe/vuur/veiligkeuren.js)
export { touw, paal, eind };

// ---- touwbanen (ronde 2): tb- ----
// Function declarations below the export are hoisted, so the map above can name them.

/** One small rope bridge between two posts, in a panel at (x, y) of 180 × 118: the variants of the Scoutpedia list. */
function brugPaneel(x, y, soort) {
  const L = x + 16; const R = x + 164; const gy = y + 106; const top = y + 30;
  let uit = `<path d="M${x + 4} ${gy}H${x + 176}" class="sj-maaiveld"/>`;
  uit += paal(L, gy, L, top, 7, { kop2: true }) + paal(R, gy, R, top, 7, { kop2: true });
  const zak = (a, b, d) => `M${P(a[0], a[1])}Q${P((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 2 * d)} ${P(b[0], b[1])}`;
  /** a point on the rope from a to b sagging d, at t */
  const op = (a, b, d, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + 4 * d * t * (1 - t)];
  const boven = [[L + 3, y + 38], [R - 3, y + 38]];
  const naam = { ladder: 'ladderbrug', schommel: 'schommelbrug', lussen: 'lussenbrug', banden: 'bandenbrug', x: 'X-brug', kruip: 'kruip-/paardenbrug', net: 'netbrug', touwladder: 'touwladderbrug' }[soort];
  const ts = [0.25, 0.5, 0.75];
  if (soort === 'ladder' || soort === 'schommel' || soort === 'lussen' || soort === 'banden') {
    // two boventouwen side by side (seen a little from the side); what you walk on hangs from them, no rope under it
    uit += touw(zak([L + 3, y + 35], [R - 3, y + 35], 6), 3) + touw(zak(...boven, 6), 3.5);
    for (const t of ts) {
      const [px, py] = op(...boven, 6, t);
      if (soort === 'ladder') {
        uit += `<path d="M${P(px - 7, py)}V${r1(py + 40)}M${P(px + 7, py)}V${r1(py + 40)}" class="sj-touw-rand" stroke-width="2.6"/>`;
        for (const dy of [16, 28, 40]) uit += paal(px - 9, py + dy, px + 9, py + dy, 4);
      } else if (soort === 'schommel') {
        uit += `<path d="M${P(px - 2, py)}L${P(px - 9, py + 40)}M${P(px + 2, py)}L${P(px + 9, py + 40)}" class="sj-touw-rand" stroke-width="2.4"/>`;
        uit += `<rect x="${r1(px - 13)}" y="${r1(py + 40)}" width="26" height="5" rx="1" class="sj-hout"/>`;
      } else if (soort === 'lussen') {
        uit += touw(`M${P(px - 6, py)}C${P(px - 10, py + 40)} ${P(px + 10, py + 40)} ${P(px + 6, py)}`, 3);
      } else {
        uit += `<path d="M${P(px, py)}V${r1(py + 26)}" class="sj-touw-rand" stroke-width="2.4"/>`;
        uit += `<ellipse cx="${r1(px)}" cy="${r1(py + 36)}" rx="12" ry="5" fill="none" class="lijn" stroke-width="5.5"/>`;
      }
    }
  } else if (soort === 'x') {
    uit += touw(lijn([[L + 3, y + 40], [x + 90, y + 64], [R - 3, y + 84]]), 3.5);
    uit += touw(lijn([[L + 3, y + 84], [x + 90, y + 66], [R - 3, y + 40]]), 3.5);
  } else if (soort === 'kruip') {
    uit += touw(zak([L + 3, y + 74], [R - 3, y + 74], 4), 3.5) + touw(zak([L + 3, y + 84], [R - 3, y + 84], 4), 3.5);
  } else if (soort === 'net') {
    // a net lying flat between the posts, seen a little from above: a band between two ropes
    const a = [L + 3, y + 70]; const b = [R - 3, y + 70]; const c = [L + 3, y + 86]; const d = [R - 3, y + 86];
    for (let i = 1; i < 12; i++) { const t = i / 12; const p = op(a, b, 4, t); const q = op(c, d, 4, t); uit += `<path d="M${P(...p)}L${P(...q)}" class="lijn dun stil"/>`; }
    for (const f of [0.33, 0.66]) uit += `<path d="${zak([L + 3, y + 70 + 16 * f], [R - 3, y + 70 + 16 * f], 4)}" class="lijn dun stil"/>`;
    uit += touw(zak(a, b, 4), 3) + touw(zak(c, d, 4), 3);
  } else if (soort === 'touwladder') {
    const a = [L + 3, y + 72]; const b = [R - 3, y + 72]; const c = [L + 3, y + 84]; const d = [R - 3, y + 84];
    uit += touw(zak(a, b, 4), 3);
    for (let i = 1; i < 10; i++) { const t = i / 10; uit += paal(...op(a, b, 4, t), ...op(c, d, 4, t), 3.5); }
    uit += touw(zak(c, d, 4), 3);
  }
  uit += tekst(x + 90, y + 18, naam, { maat: 11, klasse: 'vet' });
  return uit;
}
function touwbrugVarianten() {
  const w = 360; const h = 4 * 118 + 4;
  const soorten = ['ladder', 'schommel', 'lussen', 'banden', 'x', 'kruip', 'net', 'touwladder'];
  let uit = `<path d="M180 6V${h - 4}" class="lijn haar"/>`;
  for (let r = 1; r < 4; r++) uit += `<path d="M6 ${r * 118}H354" class="lijn haar"/>`;
  soorten.forEach((s, i) => { uit += brugPaneel((i % 2) * 180, Math.floor(i / 2) * 118, s); });
  return svg(w, h, 'Acht soorten touwbruggen van opzij, elk tussen twee palen. Ladderbrug: laddertjes die aan twee boventouwen hangen, zonder touw eronder. Schommelbrug: plankjes als schommeltjes aan twee boventouwen. Lussenbrug: lussen aan twee boventouwen om in te stappen. Bandenbrug: autobanden aan de boventouwen. X-brug: een looptouw en een handtouw die elkaar in het midden kruisen. Kruipbrug of paardenbrug: alleen twee looptouwen naast elkaar. Netbrug: een net plat tussen de palen. Touwladderbrug: een plat gespannen touwladder', uit);
}

/** A person lying on a rope (buikschuif) and one hanging under it (apenhang), from the side, moving to the right. */
function buikschuifHouding() {
  const w = 360; const h = 268;
  const lijf = (d, b = 8) => `<path d="${d}" class="lijn dik" stroke-width="${b}" stroke-linecap="round" stroke-linejoin="round"/>`;
  let uit = '';
  // buikschuif: on top of the rope, one leg hooked over it, the other hanging for balance
  const r = 74;
  uit += tekst(14, 22, 'buikschuif: bovenop het touw', { maat: 11.5, anker: 'start', klasse: 'vet' });
  uit += pijl(262, 18, 312, 18);
  uit += touw(`M6 ${r - 4}Q180 ${r + 8} 354 ${r - 4}`, 6);
  uit += lijf(`M134 ${r - 4}L120 ${r + 30}L114 ${r + 60}`, 6);
  uit += lijf(`M132 ${r - 7}L200 ${r - 9}`, 9);
  uit += lijf(`M198 ${r - 9}L222 ${r - 5}L238 ${r - 1}M194 ${r - 8}L214 ${r + 3}L230 ${r + 2}`, 5);
  uit += `<circle cx="214" cy="${r - 17}" r="9" class="vol"/>`;
  uit += lijf(`M134 ${r - 8}L100 ${r - 18}L84 ${r - 3}`, 6);
  uit += touw(`M74 ${r - 2.4}L96 ${r - 2}`, 6);
  uit += wijs(50, r + 30, 'been over het touw', 86, r - 3, 'middle', 10);
  uit += wijs(150, r + 58, 'ander been hangt: evenwicht', 118, r + 44, 'start', 10);
  // apenhang: under the rope, hands and crossed legs round it
  const a = 196;
  uit += `<path d="M8 ${a - 52}H352" class="lijn haar"/>`;
  uit += tekst(14, a - 32, 'apenhang: onder het touw', { maat: 11.5, anker: 'start', klasse: 'vet' });
  uit += pijl(262, a - 36, 312, a - 36);
  uit += lijf(`M148 ${a + 34}L124 ${a + 14}L104 ${a - 1}M148 ${a + 35}L130 ${a + 18}L114 ${a + 1}`, 6);
  uit += touw(`M6 ${a - 2}Q180 ${a + 10} 354 ${a - 2}`, 6);
  uit += lijf(`M146 ${a + 34}L204 ${a + 34}`, 9);
  uit += lijf(`M204 ${a + 32}L224 ${a + 14}L238 ${a + 2}M200 ${a + 33}L214 ${a + 14}L226 ${a + 2}`, 5);
  uit += `<circle cx="218" cy="${a + 46}" r="9" class="vol"/>`;
  uit += wijs(70, a + 52, 'benen gekruist over het touw', 108, a + 2, 'middle', 10);
  uit += wijs(298, a + 46, 'handen om het touw', 236, a + 4, 'middle', 10);
  return svg(w, h, 'Boven: buikschuif. Iemand ligt op de buik bovenop een strak touw, trekt zich met de handen vooruit, heeft één been over het touw gehaakt en laat het andere been omlaag hangen voor het evenwicht. Onder: apenhang. Iemand hangt onder het touw, met de handen om het touw en de benen gekruist over het touw', uit);
}

/** The spanknoop of Scoutpedia (Touw opspannen): a loop in the rope, the end round the tree and back through the
 *  loop, pulled tight; then wound round all the parts and finished with half hitches. */
function spanknoop() {
  const w = 360; const h = 290;
  let uit = '';
  for (const [y0, n] of [[0, 1], [146, 2]]) {
    const gy = y0 + 138; const ry = y0 + 82;
    uit += grond(gy, w, 4);
    uit += boomZij(330, gy, y0 + 34, 20) + jute(330, 20, ry - 14, ry + 14);
    uit += nummer(16, y0 + 16, n);
    const lx = 150; // the loop
    uit += touw(`M4 ${ry}H${lx - 8}`, 5);
    uit += touw(`M${lx - 8} ${ry}c6 0 10 -12 16 -12s8 8 2 12`, 5);
    // from the loop to the tree (upper part), round the tree, back to the loop (lower part)
    uit += touw(`M${lx + 9} ${ry}L319 ${ry - 9}`, 5);
    uit += touw(`M319 ${ry + 9}L${lx + 6} ${ry + 5}`, 5);
    if (n === 1) {
      // through the loop and pulled back towards the tree side
      uit += touw(`M${lx + 6} ${ry + 5}Q${lx - 6} ${ry + 6} ${lx - 2} ${ry - 8}Q${lx + 4} ${ry - 16} ${lx + 24} ${ry + 30}L${lx + 44} ${ry + 46}`, 5, { rond: true }) + eind(lx + 44, ry + 46, 40);
      uit += pijl(lx + 52, ry + 50, lx + 76, ry + 50, { kracht: true });
      uit += tekst(lx + 82, ry + 54, 'trek', { maat: 10.5, anker: 'start', klasse: 'rood-tekst' });
      uit += wijs(lx - 40, ry + 40, 'lus', lx - 4, ry + 4, 'middle', 10);
      uit += wijs(50, ry + 34, 'vaste kant', 50, ry + 3, 'middle', 10);
      uit += tekst(32, y0 + 20, 'eind om de boom en terug door de lus:', { maat: 10.5, anker: 'start' }) + tekst(32, y0 + 34, 'de lus werkt als een katrol', { maat: 10.5, anker: 'start' });
    } else {
      // the end wound round all the parts between the loop and the tree, then half hitches
      uit += touw(`M${lx + 6} ${ry + 5}Q${lx - 6} ${ry + 6} ${lx - 2} ${ry - 8}Q${lx + 4} ${ry - 14} ${lx + 16} ${ry - 2}`, 5);
      for (let i = 0; i < 8; i++) {
        const x = lx + 56 + i * 14; const sp = 8 - i * 0.2;
        uit += touw(`M${x} ${ry - sp - 4}L${x + 8} ${ry + sp + 4}`, 4.5);
      }
      for (const dx of [20, 32, 44]) uit += `<circle cx="${lx + dx}" cy="${ry + 1}" r="5" fill="none" class="sj-touw-rand" stroke-width="4.5"/><circle cx="${lx + dx}" cy="${ry + 1}" r="5" fill="none" class="sj-touw-lijf" stroke-width="2.4"/>`;
      uit += touw(`M${lx + 46} ${ry + 6}q6 10 -2 20`, 4.5, { rond: true }) + eind(lx + 44, ry + 26, 100, 4.5);
      uit += tekst(32, y0 + 20, 'houd vast, wikkel het eind om alle touwparten', { maat: 10.5, anker: 'start' }) + tekst(32, y0 + 34, 'en zet het vast', { maat: 10.5, anker: 'start' });
      uit += wijs(lx - 60, ry + 44, 'minstens 3 halve steken', lx + 32, ry + 7, 'start', 10);
    }
  }
  return svg(w, h, 'De spanknoop in twee stappen. Eén: het touw komt van de vaste kant, een eind voor de boom zit een lus in het touw; het eind gaat om de boom met jute, terug door de lus, en je trekt eraan: de lus werkt als een katrol. Twee: houd de spanning vast, wikkel het eind om alle touwparten tussen de lus en de boom, en zet het vast met minstens drie halve steken', uit);
}

/** The impact area under a structure you can fall from: soft ground, room round it, nothing in it, and someone watching. */
function valgebied() {
  const w = 360; const h = 250; const gy = 182; const m = 40; // 40 px a metre
  let uit = grond(gy, w, 30);
  // the impact area: 2/3 × 2,4 + 0,5 = 2,1 m round the structure
  const x0 = 140; const x1 = 220; const uitP = 2.1 * m;
  uit += `<rect x="${x0 - uitP}" y="${gy - 6}" width="${x1 - x0 + 2 * uitP}" height="12" rx="3" class="sj-zand"/>`;
  // a frame of 2 m wide and 2,4 m high with a bar to hang from
  uit += paal(x0, gy, x0, gy - 2.6 * m, 8, { kop2: true }) + paal(x1, gy, x1, gy - 2.6 * m, 8, { kop2: true });
  uit += paal(x0 - 12, gy - 2.4 * m, x1 + 12, gy - 2.4 * m, 7, { kop1: true, kop2: true });
  uit += poppetje(182, gy - 2.4 * m + 58, { armen: [[-4, -18], [4, -18]] });
  // measures
  uit += `<path d="M${x1 + 24} ${gy}V${gy - 2.4 * m}M${x1 + 19} ${gy}h10M${x1 + 19} ${gy - 2.4 * m}h10" class="sj-maat"/>`;
  uit += tekst(x1 + 30, gy - 1.2 * m + 4, '2,4 m', { maat: 10.5, anker: 'start' });
  uit += `<path d="M${x0 - uitP} ${gy + 18}H${x0}M${x0 - uitP} ${gy + 13}v10M${x0} ${gy + 13}v10" class="sj-maat"/>`;
  uit += `<path d="M${x1} ${gy + 18}H${x1 + uitP}M${x1 + uitP} ${gy + 13}v10M${x1} ${gy + 13}v10" class="sj-maat"/>`;
  uit += tekst(x0 - uitP / 2, gy + 34, '2,1 m', { maat: 10.5 }) + tekst(x1 + uitP / 2, gy + 34, '2,1 m', { maat: 10.5 });
  uit += tekst(180, gy + 56, 'valgebied: 2/3 × 2,4 + 0,5 = 2,1 m rondom', { maat: 10.5, klasse: 'vet' });
  uit += wijs(56, gy - 96, 'zand of houtsnippers', 64, gy - 4, 'middle', 10);
  // no peg or stone in the impact area; someone watching
  uit += paal(x1 + 102, gy + 4, x1 + 98, gy - 12, 5, { kop2: true }) + fout(x1 + 100, gy - 26);
  uit += tekst(x1 + 102, gy - 54, 'niets in', { maat: 10 }) + tekst(x1 + 102, gy - 42, 'het valgebied', { maat: 10 });
  uit += poppetje(x0 - 28, gy - 2, { armen: [[8, 14], [12, 10]] });
  uit += tekst(x0 - 28, gy - 66, 'toezicht', { maat: 10.5 });
  return svg(w, h, 'Een rek van 2,4 meter hoog met iemand die aan de bovenste balk hangt. Eronder ligt zand of houtsnippers, tot 2,1 meter rondom: het valgebied, twee derde van 2,4 plus 0,5 meter. In het valgebied ligt niets, zoals een haring. Iemand van de leiding houdt toezicht', uit);
}

// ---- bouwwerken (ronde 2): bw- ----

/** A loop of rope round centre (cx, cy), rx by ry, turned by `hoek` degrees. */
const lus = (cx, cy, rx, ry, hoek = 0, dik = 4) =>
  `<g transform="rotate(${hoek} ${P(cx, cy)})">${touw(`M${P(cx - rx, cy)}A${rx} ${ry} 0 1 1 ${P(cx + rx, cy)}A${rx} ${ry} 0 1 1 ${P(cx - rx, cy)}Z`, dik)}</g>`;
/** A curved arrow round (cx, cy): turning. */
function draaipijl(cx, cy, r, van, tot) {
  const p = (g) => [cx + r * Math.cos((g * Math.PI) / 180), cy + r * Math.sin((g * Math.PI) / 180)];
  const [x1, y1] = p(van); const [x2, y2] = p(tot); const [x0, y0] = p(tot - Math.sign(tot - van) * 14);
  return `<path d="M${P(x1, y1)}A${r} ${r} 0 0 ${tot > van ? 1 : 0} ${P(x0, y0)}" class="sj-pijl"/>` + pijl(x0, y0, x2, y2);
}

/** Three joints that may move: a loose strop round an as and an arm, an as lying loose between klosjes, a strop round
 *  a mast resting on a kraag of tight turns. */
function scharnier() {
  const w = 360; const h = 236;
  let uit = '';
  for (const x of [120, 240]) uit += `<path d="M${x} 16V196" class="lijn haar"/>`;
  // 1: the arm on the as (seen from the end of the as), a loose figure of eight round both
  uit += `<circle cx="60" cy="112" r="19" class="sj-kop"/><circle cx="60" cy="112" r="12" class="sj-jaar"/><circle cx="60" cy="112" r="5" class="sj-jaar"/>`;
  uit += lus(60, 101, 12, 31, -18) + paal(6, 86, 114, 86, 14, { kop1: true, kop2: true }) + lus(60, 101, 12, 31, 18);
  uit += draaipijl(60, 100, 46, 200, 250);
  uit += tekst(60, 168, 'arm op een as', { maat: 10.5, klasse: 'stil' });
  // 2: a short thick as lying on a dwarsligger, held by two klosjes; the balk lashed on top tilts with it
  uit += paal(130, 150, 230, 150, 14, { kop1: true, kop2: true });
  uit += `<rect x="156" y="130" width="9" height="13" rx="2" class="sj-hout-licht"/><rect x="195" y="130" width="9" height="13" rx="2" class="sj-hout-licht"/>`;
  uit += `<circle cx="180" cy="129" r="14" class="sj-kop"/><circle cx="180" cy="129" r="8" class="sj-jaar"/>`;
  uit += paal(126, 120, 234, 101, 12, { kop1: true, kop2: true });
  for (const dx of [-5, 0, 5]) uit += touw(lijn([[180 + dx, 102], [180 + dx, 141]]), 3.2);
  uit += wijs(150, 66, 'balk en as', 168, 106, 'middle', 10);
  uit += wijs(212, 182, 'klosjes', 200, 140, 'middle', 10);
  // 3: a mast, a kraag of tight turns, and a loose strop above it that can turn
  uit += paal(300, 200, 300, 26, 15, { kop2: true });
  for (const y of [98, 103, 108]) uit += touw(lijn([[292, y], [308, y]]), 4);
  uit += lus(300, 88, 13, 4, 0, 4);
  uit += touw(lijn([[289, 90], [258, 170]]), 3.2) + touw(lijn([[311, 90], [342, 170]]), 3.2);
  uit += `<path d="M282 56A18 6 0 1 0 318 56" class="sj-pijl"/>` + pijl(310, 61, 318, 56);
  uit += wijs(256, 76, 'strop', 288, 87, 'middle', 10);
  uit += wijs(344, 124, 'kraag', 308, 104, 'middle', 10);
  uit += tekst(60, 216, 'losse strop', { maat: 11, klasse: 'vet' }) + tekst(180, 216, 'losse as', { maat: 11, klasse: 'vet' }) + tekst(300, 216, 'strop om een mast', { maat: 11, klasse: 'vet' });
  uit += tekst(60, 230, 'blijde, ophaalbrug', { maat: 9.5, klasse: 'stil' }) + tekst(180, 230, 'wip', { maat: 9.5, klasse: 'stil' }) + tekst(300, 230, 'zweefmolen, draaibrug', { maat: 9.5, klasse: 'stil' });
  return svg(w, h, 'Drie verbindingen die mogen bewegen. Een: een arm op een dikke as, met een losse strop in een acht om allebei, zodat de arm om de as kan draaien, zoals bij een blijde of een ophaalbrug. Twee: een korte dikke as die los op een dwarsligger ligt, tussen twee klosjes; de balk erop is aan de as vastgesjord en kantelt met de as mee, zoals bij een wip. Drie: een mast met een kraag van strakke slagen touw, en daarboven een losse strop die rond de mast kan draaien, met touwen eraan, zoals bij een zweefmolen of draaibrug', uit);
}


