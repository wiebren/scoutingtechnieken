// Makes src/plaatjes/plattingstanden.js: the strands of the plattingen as the animations (src/doe/touw/plattingvormen.js)
// leave them, in rope diameters, for the drawings in src/plaatjes/plattingen.js. Run it again after a change there:
//   node scripts/plattingstanden.mjs
import { writeFileSync } from 'node:fs';
import { leg } from '../src/doe/touw/knooplegger.js';
import { PLATTINGEN, halve, kroon } from '../src/doe/touw/plattingvormen.js';

// stap: the step at whose end it is taken; y: from where to where it is kept, on the screen; boven: seen from this far above
const STANDEN = {
  boerenplatting: { stap: 2, y: [-7.6, 10.6] },
  bootsmansplatting: { stap: 5, y: [-11, 12] },
  spiraalplatting: { stap: 3, y: [-11, 12] },
  kroonplatting: { stap: 6, y: [-13, 14], boven: PLATTINGEN.kroonplatting.boven },
  'kroonplatting-recht': { stap: 4, y: [-13, 14], boven: PLATTINGEN['kroonplatting-recht'].boven },
  // longer ones for in the fluitkoord, the kroonplatting seen straight from the side
  spiraallang: { knoop: 'spiraalplatting', vorm: () => halve({ n: 12, spiraal: true }), y: [4, 24] },
  kroonzij: { knoop: 'kroonplatting', vorm: () => kroon({ n: 9 }), y: [-17.4, -2.2] },
};
const uit = {};
for (const [naam, { knoop = naam, stap, vorm, y: [laag, hoog], boven = 0 }] of Object.entries(STANDEN)) {
  const k = vorm ? { ...PLATTINGEN[knoop], stappen: [{ houd: 'tip', vorm, beelden: 15 }] } : PLATTINGEN[knoop]; const werk = leg(k); let r; for (let n = werk.next(); ; n = werk.next()) { r = n.value; if (n.done) break; }
  const beeld = vorm ? r.beelden.at(-1) : r.beelden[r.grens[stap]];
  uit[naam] = beeld.x.map((x) => {
    const p = [];
    for (let i = 0; i < x.length; i += 6) {
      const [a, b, c] = k.staand ? [-x[i + 1], x[i], x[i + 2]] : [x[i], x[i + 1], x[i + 2]];
      const q = [a, b * Math.cos(boven) - c * Math.sin(boven), b * Math.sin(boven) + c * Math.cos(boven)].map((v) => Math.round(v * 100) / 100);
      if (q[1] > laag && q[1] < hoog) p.push(q);
    }
    return p;
  }).filter((p) => p.length > 1);
}
writeFileSync(new URL('../src/plaatjes/plattingstanden.js', import.meta.url),
  `// Made by scripts/plattingstanden.mjs, do not change by hand: [x, y, z] along each strand, in rope diameters, y up.\nexport default {\n${
    Object.entries(uit).map(([k, p]) => `  ${/-/.test(k) ? `'${k}'` : k}: ${JSON.stringify(p)},`).join('\n')}\n};\n`);
