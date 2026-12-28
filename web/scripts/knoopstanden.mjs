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
  // seen a little from above, as a barrel is: with the top of the pole
  'mastworp-lussen': { top: true, w: 320, h: 214, strak: 1, dik: 17, cx: 160, cy: 130, blik: { boven: 0.4 } },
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
  'dubbele-achtknoop-terug': { w: 368, h: 150, strak: 0.72, dik: 10, cx: 116, cy: 74, eind: ([x]) => x > 12 },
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
  'turkse-knoop': { w: 300, h: 190, strak: 1, dik: 10, cx: 145, cy: 95, stap: 6 },
  zitsteek: { w: 360, h: 170, strak: 1, dik: 9.5, cx: 180, cy: 82 },
  werplijnknoop: { w: 320, h: 160, strak: 1, dik: 11, cx: 156, cy: 84 },
  apenvuist: { w: 300, h: 200, strak: 1, dik: 17, cx: 160, cy: 96 },
  'bunny-ears': { w: 400, h: 190, strak: 0.78, dik: 12.5, cx: 190, cy: 92 },
  bootsmanstoeltje: { w: 200, h: 250, strak: 1, dik: 7, cx: 112, cy: 178 },
  // the same hitch at the right end of the seat, from the front and a little above (`van`: the knot, `blik`: { boven, opzij })
  'bootsmanstoeltje-voor': { van: 'bootsmanstoeltje', blik: { boven: 0.5, opzij: 0 }, w: 200, h: 250, strak: 1, dik: 4, cx: 0, cy: 170 },
  tonsteek: { w: 320, h: 290, strak: 1, dik: 9, cx: 142, cy: 128 },
  opschieten: { w: 320, h: 222, strak: 1, dik: 6, cx: 152, cy: 116, stap: 2 },
  vlinderknoop: { w: 316, h: 220, strak: 0.8, dik: 13, cx: 158, cy: 166 },
};

// names as arguments: only those, the rest stays as it is
const alleen = process.argv.slice(2);
const uit = alleen.length ? { ...(await import('../src/plaatjes/knoopstanden.js')).default } : {};
const alles = (naam) => { const werk = leg(KNOPEN[naam]); for (let n = werk.next(); ; n = werk.next()) if (n.done) return n.value; };
// the vlinderknoop pulled tight, in diameters: the ready loop of the vrachtrijdersteek (src/doe/touw/knoopvormen.js)
if (!alleen.length || alleen.includes('vlinderknoop')) {
  const x = alles('vlinderknoop').beelden.at(-1).x[0]; const p = [];
  for (let i = 0; i < x.length; i += 6) if (Math.abs(x[i]) < 5.5) p.push([x[i], x[i + 1], x[i + 2]].map((v) => Math.round(v * 100) / 100));
  uit.vlinderVast = p;
}
for (const [naam, { w, h, strak, dik, cx, cy, eind, stap, van: bron = naam, blik, top }] of Object.entries(STANDEN)) {
  if (alleen.length && !alleen.includes(naam)) continue;
  const knoop = KNOPEN[bron]; const werk = leg(knoop); let r;
  for (let n = werk.next(); ; n = werk.next()) { r = n.value; if (n.done) break; }
  const [van, tot] = stap === undefined ? r.grens.slice(-2) : [stap ? r.grens[stap - 1] : 0, r.grens[stap]]; const beeld = r.beelden[Math.round(van + (tot - van) * strak)];
  const { staand } = knoop;
  // a knot round something solid is drawn as it is seen, from a little above; a fourth number 1: out of sight behind it
  const { plank, boven = 0, opzij = 0 } = { ...knoop, ...blik }; const ton = top ? { r: knoop.paal.r, y0: -60, y1: knoop.paal.top } : knoop.ton; const [cb, sb, ca, sa] = [boven, boven, opzij, opzij].map((v, i) => (i % 2 ? Math.sin(v) : Math.cos(v)));
  const zienPlank = ([x, y, z]) => {
    // is the plank on the line from here to the eye?
    let [a, b] = [0.05, 1e9];
    for (const [v, k, laag, hoog] of [[x, sa * cb, plank.x0, plank.x1], [y, sb, -plank.y, plank.y], [z, ca * cb, -plank.z, plank.z]]) { const [t1, t2] = [(laag - v) / k, (hoog - v) / k]; a = Math.max(a, Math.min(t1, t2)); b = Math.min(b, Math.max(t1, t2)); }
    return [x * ca - z * sa, y * cb - (x * sa + z * ca) * sb, y * sb + (x * sa + z * ca) * cb, a < b ? 1 : 0];
  };
  const zien = plank ? zienPlank : ([x, y, z]) => {
    const [sy, d] = [y * cb - z * sb, y * sb + z * cb]; let voor = -1e9;
    if (Math.abs(x) < ton.r) {
      const vz = Math.sqrt(ton.r ** 2 - x * x); const vy = (sy + vz * sb) / cb; if (vy > ton.y0 && vy < ton.y1) voor = vy * sb + vz * cb;
      const lz = (ton.y1 * cb - sy) / sb; if (Math.abs(lz) < vz) voor = Math.max(voor, ton.y1 * sb + lz * cb);
    }
    return [x, sy, d, voor > d ? 1 : 0];
  };
  const paden = beeld.x.map((x, t) => {
    const p = [];
    if (ton || plank) for (let i = 0; i < x.length; i += 3) { const [a, b, c, v] = zien(staand ? [-x[i + 1], x[i], x[i + 2]] : [x[i], x[i + 1], x[i + 2]]); const q = [cx + a * dik, cy - b * dik, c].map((w1) => Math.round(w1 * 10) / 10); if (q[0] > -dik && q[0] < w + dik && q[1] > -dik && q[1] < h + dik) p.push(v ? [...q, 1] : q); }
    else for (let i = 0; i < x.length; i += 6) {
      const [sx, sy] = staand ? [-x[i + 1], x[i]] : [x[i], x[i + 1]];
      const q = [cx + sx * dik, cy - sy * dik, x[i + 2]].map((v) => Math.round(v * 10) / 10);
      if (q[0] > -dik && q[0] < w + dik && q[1] > -dik && q[1] < h + dik) p.push(q);
    }
    // the standing part comes first; cut the end back to where it is in the picture
    if (eind && knoop.eind?.[t]) while (!eind(p.at(-1))) p.pop();
    return p;
  });
  uit[naam] = paden.length > 1 ? paden : paden[0];
}
writeFileSync(new URL('../src/plaatjes/knoopstanden.js', import.meta.url),
  `// Made by scripts/knoopstanden.mjs, do not change by hand: [x, y, z] along the rope, for the drawings in ./touw.js.\nexport default {\n${
    Object.entries(uit).map(([k, p]) => `  '${k}': ${JSON.stringify(p)},`).join('\n')}\n};\n`);
