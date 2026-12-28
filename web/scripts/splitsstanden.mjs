// Makes src/plaatjes/splitsstanden.js: the paths of the drawings of the splitsen and takelingen, taken from their
// animations (src/doe/touw/splitsvormen.js and takelvormen.js), so drawing and animation show the same thing. Run it
// again after a change to one of these:  node scripts/splitsstanden.mjs
import { writeFileSync } from 'node:fs';
import { SPLITSEN } from '../src/doe/touw/splitsvormen.js';
import { TAKELINGEN } from '../src/doe/touw/takelvormen.js';

// per drawing the shapes in it: after which step, dik: a strand in the drawing, [cx, cy]: where the middle comes,
// [x1, y1, x2, y2]: what is in the picture
const STANDEN = {
  eindsplits: [
    { stap: 1, dik: 8, cx: 82, cy: 164, vak: [0, 0, 130, 232] },
    { stap: 2, dik: 8, cx: 206, cy: 118, vak: [120, 0, 292, 232] },
    { stap: 3, dik: 8, cx: 332, cy: 118, vak: [270, 0, 395, 232] },
    { stap: 6, dik: 8, cx: 416, cy: 118, vak: [380, 0, 460, 232] },
  ],
  oogsplits: [{ stap: 3, dik: 8.6, cx: 198, cy: 108, vak: [0, 0, 300, 196] }, { stap: 5, dik: 8.6, cx: 198, cy: 258, vak: [0, 190, 300, 310] }],
  'korte-splits': [{ stap: 3, dik: 8.4, cx: 160, cy: 52, vak: [0, 0, 320, 110] }, { stap: 7, dik: 8.4, cx: 160, cy: 156, vak: [0, 110, 320, 200] }],
  takeling: [{ stap: 2, dik: 22, cx: 130, cy: 74, vak: [0, 0, 320, 172] }, { stap: 4, dik: 22, cx: 130, cy: 236, vak: [0, 190, 320, 290] }],
  zeilmakerstakeling: [{ stap: 4, dik: 30, cx: 118, cy: 94, vak: [0, 0, 300, 160] }],
};
const uit = {};
for (const [naam, figuren] of Object.entries(STANDEN)) {
  const knoop = SPLITSEN[naam] ?? TAKELINGEN[naam]; const werk = knoop.leg(knoop); let r;
  for (let n = werk.next(); ; n = werk.next()) { r = n.value; if (n.done) break; }
  uit[naam] = figuren.flatMap(({ stap, dik, cx, cy, vak: [x1, y1, x2, y2] }) => {
    const beeld = r.beelden[r.grens[stap - 1]];
    return beeld.x.flatMap((x, t) => {
      if (beeld.weg?.[t]) return [];
      const d = 2 * knoop.r[t] * dik; const p = []; let vorige = null; let voor = false; let na = false;
      for (let i = 0; i < x.length; i += 3) {
        const q = [cx + x[i] * dik, cy - x[i + 1] * dik, x[i + 2] * dik];
        const erin = q[0] > x1 - d && q[0] < x2 + d && q[1] > y1 - d && q[1] < y2 + d;
        if (!erin) { if (p.length) { na = true; break; } voor = true; continue; }
        if (vorige && i < x.length - 3 && Math.hypot(q[0] - vorige[0], q[1] - vorige[1], q[2] - vorige[2]) < Math.max(0.6 * d, 5)) continue;
        p.push(q.map((v) => Math.round(v * 10) / 10)); vorige = q;
      }
      if (p.length < 2) return [];
      const [b, e] = knoop.tip?.[t] ?? [false, true];
      return [{ p, soort: knoop.kleuren[t], dik: Math.round(d * 10) / 10, begin: b && !voor ? 'eind' : 'staand', eind: e && !na ? 'eind' : 'staand', kaal: !!knoop.kaal?.[t] }];
    });
  });
}
writeFileSync(new URL('../src/plaatjes/splitsstanden.js', import.meta.url),
  `// Made by scripts/splitsstanden.mjs, do not change by hand: the strands and twine in the drawings of ./splitsen.js.\nexport default {\n${
    Object.entries(uit).map(([k, l]) => `  '${k}': [\n${l.map((s) => `    ${JSON.stringify(s)},`).join('\n')}\n  ],`).join('\n')}\n};\n`);
