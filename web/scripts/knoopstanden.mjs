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
  vlinderknoop: { w: 316, h: 220, strak: 0.8, dik: 13, cx: 158, cy: 166 },
};

const uit = {};
for (const [naam, { w, h, strak, dik, cx, cy, eind }] of Object.entries(STANDEN)) {
  const werk = leg(KNOPEN[naam]); let r;
  for (let n = werk.next(); ; n = werk.next()) { r = n.value; if (n.done) break; }
  const [van, tot] = r.grens.slice(-2); const x = r.beelden[Math.round(van + (tot - van) * strak)].x[0];
  const p = [];
  for (let i = 0; i < x.length; i += 6) {
    const q = [cx + x[i] * dik, cy - x[i + 1] * dik, x[i + 2]].map((v) => Math.round(v * 10) / 10);
    if (q[0] > -dik && q[0] < w + dik && q[1] > -dik && q[1] < h + dik) p.push(q);
  }
  // the standing part comes first; cut the end back to where it is in the picture
  if (eind) while (!eind(p.at(-1))) p.pop();
  uit[naam] = p;
}
writeFileSync(new URL('../src/plaatjes/knoopstanden.js', import.meta.url),
  `// Made by scripts/knoopstanden.mjs, do not change by hand: [x, y, z] along the rope, for the drawings in ./touw.js.\nexport default {\n${
    Object.entries(uit).map(([k, p]) => `  ${k}: ${JSON.stringify(p)},`).join('\n')}\n};\n`);
