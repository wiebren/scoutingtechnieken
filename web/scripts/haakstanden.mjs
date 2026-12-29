// Makes src/plaatjes/haakstanden.js: the drawings of the ropes on a hook, a strop and the killicksteek, taken from their
// animations (src/doe/touw/haakvormen.js), so drawing and animation show the same. Run it again after a change there:
//   node scripts/haakstanden.mjs
import { writeFileSync } from 'node:fs';
import { leg } from '../src/doe/touw/knooplegger.js';
import { HAAK, HAAKKNOPEN } from '../src/doe/touw/haakvormen.js';

// stap: the drawing shows the end of this step (left out: of the last one); blik: from where you look [opzij, boven];
// [cx, cy]: where the origin comes; vak [x0, y0, x1, y1]: what is in the picture; plat: lying down, not upright
const STANDEN = {
  haaksteek: { dik: 9, cx: 84, cy: 128, vak: [0, 4, 168, 226] },
  'haaksteek-kraag': { dik: 8, cx: 88, cy: 124, vak: [0, 4, 168, 226], eind: 206 },
  'klauw-lussen': { van: 'katteklauw', stap: 1, dik: 7.4, cx: 62, cy: -26, vak: [0, 24, 124, 212], haak: false },
  'klauw-gedraaid': { van: 'katteklauw', stap: 2, dik: 7.4, cx: 62, cy: -26, vak: [0, 24, 124, 212], haak: false },
  'klauw-haak': { van: 'katteklauw', blik: [-0.5, 0.12], dik: 7.4, cx: 60, cy: 76, vak: [0, 4, 130, 212] },
  'strop-haak': { blik: [0.62, 0.22], dik: 7, cx: 74, cy: 46, vak: [0, 4, 178, 226] },
  'strop-door': { blik: [-0.55, 0.14], dik: 7, cx: 104, cy: 46, vak: [0, 4, 176, 226] },
  killicksteek: { plat: true, dik: 10, cx: 180, cy: 80, vak: [0, 0, 360, 160] },
};
const r1 = (v) => Math.round(v * 10) / 10; const uit = {};
for (const [naam, { van = naam, stap, blik: [a, b] = [0, 0], dik, cx, cy, vak, eind, haak = true, plat }] of Object.entries(STANDEN)) {
  const knoop = HAAKKNOPEN[van]; const werk = (knoop.leg ?? leg)(knoop); let r; for (;;) { const n = werk.next(); r = n.value; if (n.done) break; }
  const beeld = stap ? r.beelden[r.grens[stap - 1]] : r.beelden.at(-1); const [ca, sa, cb, sb] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b)];
  // as the camera sees it: across, up, and towards you
  const zie = ([x, y, z]) => { const [u, w] = [x * ca - z * sa, x * sa + z * ca]; return [r1(cx + dik * u), r1(cy - dik * (y * cb - w * sb)), r1(y * sb + w * cb)]; };
  const binnen = ([x, y]) => x > vak[0] - dik && x < vak[2] + dik && y > vak[1] - dik && y < vak[3] + dik;
  const x = beeld.x[0]; let t = []; for (let i = 0; i < x.length; i += van === 'katteklauw' ? 3 : 6) t.push(zie([x[i], x[i + 1], x[i + 2]]));
  const dicht = knoop.eind?.[0] === 'dicht'; if (dicht) { if (Math.hypot(t[0][0] - t.at(-1)[0], t[0][1] - t.at(-1)[1]) < dik * 0.5) t.pop(); } else t = t.filter(binnen);
  if (eind) while (t.at(-1)[1] > eind) t.pop();
  uit[naam] = { dik, touw: t, ...(dicht && { dicht }), ...(knoop.eind?.[0] === 'eind' && { eind: true }) };
  if (knoop.haak && haak) {
    const { x: hx = 0, y: hy = 0, draai = 0 } = beeld.haak ?? {}; const [c, s] = [Math.cos(draai), Math.sin(draai)];
    const p = [[HAAK.p[0][0], HAAK.p[0][1] + 12, 0], ...HAAK.p]; uit[naam].haak = p.map(([u, v]) => zie([hx + u * c - v * s, hy + u * s + v * c, 0])).filter(binnen);
  }
  const paal = knoop.palen?.[0]; if (paal) {
    const { p: m, v, r: straal, l } = paal; const [p0, p1] = l.map((k) => zie(m.map((q, c) => q + k * v[c]))); uit[naam].paal = { r: straal, p: [p0, p1.map((q, i) => (q + p0[i]) / 2), p1] };
    if (!plat) { const w = [p1[0] - p0[0], p1[1] - p0[1]]; uit[naam].kop = { x: p1[0], y: p1[1], ry: r1(straal * dik), rx: r1(straal * dik * cb * ca), hoek: Math.round((Math.atan2(w[1], w[0]) * 180) / Math.PI) }; }
  }
}
writeFileSync(new URL('../src/plaatjes/haakstanden.js', import.meta.url), `// Made by scripts/haakstanden.mjs, do not change by hand: [x, y, z] along the rope, the hook and the pole, for ./sjorren.js.\nexport default {\n${Object.entries(uit).map(([k, v]) => `  '${k}': ${JSON.stringify(v)},`).join('\n')}\n};\n`);
