// Makes src/plaatjes/knoopstanden.js: the paths of the drawings of the knots that also have an animation, taken from
// that animation (src/doe/touw/knoopvormen.js), so drawing and animation show the same knot. Run it again after a
// change to one of these knots:  node scripts/knoopstanden.mjs
import { writeFileSync } from 'node:fs';
import { leg } from '../src/doe/touw/knooplegger.js';
import { KNOPEN } from '../src/doe/touw/knoopvormen.js';

// strak: how far it is pulled tight (0..1), as far as every crossing can still be seen; dik: the rope in the drawing;
// [cx, cy]: where the middle comes; eind: the working end is cut off here, so it is in the picture
const STANDEN = {
  achtknoop: { w: 300, h: 160, strak: 0.6, dik: 16, cx: 140, cy: 76, eind: ([x]) => x < 272 },
  paalsteek: { w: 250, h: 262, strak: 0.75, dik: 12, cx: 120, cy: 118 },
  mastworp: { w: 320, h: 214, strak: 0.85, dik: 22, cx: 160, cy: 107, eind: ([, y]) => y > 16 },
  trompetsteek: { w: 320, h: 130, strak: 0.35, dik: 11, cx: 160, cy: 65 },
  'halve-steek': { w: 320, h: 196, strak: 0.7, dik: 15, cx: 200, cy: 88 },
  slipsteek: { w: 320, h: 230, strak: 0.62, dik: 14, cx: 190, cy: 142, eind: ([, y]) => y > 14 },
  leeuwerikskop: { w: 300, h: 210, strak: 0.75, dik: 14, cx: 150, cy: 52 },
  'platte-knoop': { w: 316, h: 150, strak: 0.92, dik: 17, cx: 158, cy: 72, eind: ([x]) => x > 24 && x < 292 },
  schootsteek: { w: 320, h: 200, strak: 0.45, dik: 15, cx: 150, cy: 80 },
  vrachtrijdersteek: { w: 320, h: 310, strak: 1, dik: 9.5, cx: 160, cy: 160 },
  rondtorn: { w: 300, h: 250, strak: 0.75, dik: 12, cx: 140, cy: 118 },
  timmersteek: { w: 300, h: 220, strak: 0.7, dik: 13, cx: 146, cy: 100 },
  'dubbele-achtknoop': { w: 368, h: 150, strak: 0.72, dik: 13, cx: 166, cy: 74 },
  'dubbele-paalsteek': { w: 280, h: 270, strak: 0.75, dik: 11, cx: 135, cy: 122 },
  prusikknoop: { w: 280, h: 206, strak: 1, dik: 14, cx: 104, cy: 100 },
  'oudewijvenknoop': { w: 316, h: 160, strak: 0.85, dik: 16, cx: 158, cy: 92 },
  'chirurgenknoop': { w: 316, h: 162, strak: 0.85, dik: 15, cx: 158, cy: 80 },
  'vissersknoop': { w: 320, h: 120, strak: 0.95, dik: 14, cx: 160, cy: 58 },
  'dubbele-schootsteek': { w: 320, h: 200, strak: 0.45, dik: 14.5, cx: 160, cy: 82 },
  'karaaksteek': { w: 316, h: 160, strak: 0.55, dik: 12, cx: 152, cy: 80 },
  'constrictorknoop': { w: 300, h: 200, strak: 0.7, dik: 16, cx: 140, cy: 88 },
  'mastworp-voorslag': { w: 320, h: 214, strak: 0.35, dik: 15, cx: 150, cy: 104 },
  'derdehandsteek': { w: 320, h: 214, strak: 0.35, dik: 15, cx: 150, cy: 104 },
  'werpankersteek': { w: 300, h: 230, strak: 0.7, dik: 13, cx: 140, cy: 118 },
  'scheerlijnknoop': { w: 320, h: 222, strak: 0.6, dik: 9, cx: 130, cy: 105, stap: 3 },
  marlsteek: { w: 320, h: 160, strak: 1, dik: 9, cx: 156, cy: 74 },
  topreepsteek: { w: 280, h: 252, strak: 0.6, dik: 8, cx: 145, cy: 120 },
  galeisteek: { w: 300, h: 236, strak: 0.5, dik: 11, cx: 150, cy: 110 },
  treksteek: { w: 300, h: 240, strak: 1, dik: 10, cx: 150, cy: 116, stap: 3 },
  gareelsteek: { w: 300, h: 250, strak: 0.4, dik: 11, cx: 140, cy: 122 },
  vriendschapsknoop: { w: 280, h: 220, strak: 0.45, dik: 12, cx: 130, cy: 112 },
  vlinderknoop: { w: 316, h: 220, strak: 0.8, dik: 13, cx: 158, cy: 166 },
};

const uit = {};
const alles = (naam) => { const werk = leg(KNOPEN[naam]); for (let n = werk.next(); ; n = werk.next()) if (n.done) return n.value; };
// the vlinderknoop pulled tight, in diameters: the ready loop of the vrachtrijdersteek (src/doe/touw/knoopvormen.js)
{
  const x = alles('vlinderknoop').beelden.at(-1).x[0]; const p = [];
  for (let i = 0; i < x.length; i += 6) if (Math.abs(x[i]) < 5.5) p.push([x[i], x[i + 1], x[i + 2]].map((v) => Math.round(v * 100) / 100));
  uit.vlinderVast = p;
}
for (const [naam, { w, h, strak, dik, cx, cy, eind, stap }] of Object.entries(STANDEN)) {
  const werk = leg(KNOPEN[naam]); let r;
  for (let n = werk.next(); ; n = werk.next()) { r = n.value; if (n.done) break; }
  const [van, tot] = stap === undefined ? r.grens.slice(-2) : [stap ? r.grens[stap - 1] : 0, r.grens[stap]]; const beeld = r.beelden[Math.round(van + (tot - van) * strak)];
  const staand = KNOPEN[naam].staand;
  const paden = beeld.x.map((x, t) => {
    const p = [];
    for (let i = 0; i < x.length; i += 6) {
      const [sx, sy] = staand ? [-x[i + 1], x[i]] : [x[i], x[i + 1]];
      const q = [cx + sx * dik, cy - sy * dik, x[i + 2]].map((v) => Math.round(v * 10) / 10);
      if (q[0] > -dik && q[0] < w + dik && q[1] > -dik && q[1] < h + dik) p.push(q);
    }
    // the standing part comes first; cut the end back to where it is in the picture
    if (eind && KNOPEN[naam].eind?.[t]) while (!eind(p.at(-1))) p.pop();
    return p;
  });
  uit[naam] = paden.length > 1 ? paden : paden[0];
}
writeFileSync(new URL('../src/plaatjes/knoopstanden.js', import.meta.url),
  `// Made by scripts/knoopstanden.mjs, do not change by hand: [x, y, z] along the rope, for the drawings in ./touw.js.\nexport default {\n${
    Object.entries(uit).map(([k, p]) => `  '${k}': ${JSON.stringify(p)},`).join('\n')}\n};\n`);
