// The drawings of the takels: blocks, what the rope does in them, and the hijsmateriaal. Each is a function of how far
// it is, so the pieces (../doe/sjorren/takel.js, blok.js, hijsmateriaal.js, oprichten.js, blokkeuren.js) and the
// drawings on the cards (./sjorren.js) show the same thing. Rope looks as in the knots: a dark edge, a light stripe
// and the lines of its strands, which run along with it.
import { r1, svg, tekst } from './basis.js';

const { PI, cos, sin, hypot, atan2, min, max, abs } = Math;
const P = (x, y) => `${r1(x)} ${r1(y)}`;
const klem = (x) => Math.min(1, Math.max(0, x));
const glad = (x) => { const v = klem(x); return v * v * (3 - 2 * v); };
const meng = (a, b, f) => a + (b - a) * f;
const deel = (f, a, b) => klem((f - a) / (b - a));

// ---- rope ----
/** Points along an arc round (cx, cy) from angle a to b (degrees, 0 right, 90 down). */
const boog = (cx, cy, r, a, b) => { const n = Math.max(2, Math.ceil(Math.abs(b - a) / 8)); return Array.from({ length: n + 1 }, (_, i) => { const g = ((a + ((b - a) * i) / n) * PI) / 180; return [cx + r * cos(g), cy + r * sin(g)]; }); };
const langs = (pts) => { const s = [0]; for (let i = 1; i < pts.length; i++) s.push(s[i - 1] + hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return s; };
const punt = (pts, s, w) => { let i = 1; while (i < pts.length - 1 && s[i] < w) i++; const d = s[i] - s[i - 1] || 1; const f = (w - s[i - 1]) / d; const [a, b] = [pts[i - 1], pts[i]]; return { x: meng(a[0], b[0], f), y: meng(a[1], b[1], f), tx: (b[0] - a[0]) / d, ty: (b[1] - a[1]) / d }; };
/**
 * A rope along points, up to `tot` along it; `s0`: how far along the rope the first point is, so its strands move along
 * when the rope runs. `begin`, `eind`: a tip there. `merk`: a coloured mark every so much.
 */
export function loper(pts, dik, { tot = Infinity, s0 = 0, begin = false, eind = false, merk = 0 } = {}) {
  const s = langs(pts); const L = Math.min(tot, s.at(-1)); if (L < 0.5) return '';
  const lijn = [pts[0], ...pts.filter((_, i) => i && s[i] < L)]; const top = punt(pts, s, L); lijn.push([top.x, top.y]);
  const d = `M${lijn.map((q) => P(...q)).join('L')}`; let uit = '';
  const tip = (q, kant) => `<circle cx="${r1(q.x)}" cy="${r1(q.y)}" r="${r1(dik / 2)}" class="${kant}"/>`;
  const kop = punt(pts, s, 0); const kappen = [begin && kop, eind && top].filter(Boolean);
  uit += kappen.map((q) => tip(q, 'tk-rand')).join('') + `<path d="${d}" class="sj-touw-rand" stroke-width="${dik}"/>`;
  uit += kappen.map((q) => `<circle cx="${r1(q.x)}" cy="${r1(q.y)}" r="${r1(dik / 2 - 1.1)}" class="sj-touw-lijfvul"/>`).join('') + `<path d="${d}" class="sj-touw-lijf" stroke-width="${r1(dik - 2.2)}"/>`;
  const stap = dik * 0.82; const h = (dik - 2.2) / 2; let naad = ''; let licht = ''; let band = '';
  const op = (w, uitz) => { const q = punt(pts, s, w); return P(q.x - q.ty * uitz, q.y + q.tx * uitz); };
  for (let w = stap - (((s0 % stap) + stap) % stap); w < L - stap * 0.4; w += stap) {
    if (w > stap * 0.4) naad += `M${op(w - stap * 0.4, -h)}Q${op(w - stap * 0.1, 0)} ${op(w + stap * 0.4, h)}`;
    if (w + stap * 0.75 < L && w > 0) licht += `M${op(w + stap * 0.12, -h * 0.35)}L${op(w + stap * 0.6, -h * 0.35)}`;
  }
  uit += `<path d="${naad}" class="tk-naad" stroke-width="${r1(dik * 0.1)}"/><path d="${licht}" class="sj-touw-kern" stroke-width="${r1(dik * 0.16)}" stroke-linecap="round"/>`;
  if (merk) for (let w = merk - (s0 % merk); w < L - 2; w += merk) if (w > 3) band += `M${op(w - 2.4, 0)}L${op(w + 2.4, 0)}`;
  if (band) uit += `<path d="${band}" class="tk-merk" stroke-width="${r1(dik - 2.2)}"/>`;
  if (eind) band = `M${op(Math.max(0, L - 4.5), 0)}L${op(Math.max(0.2, L - 2), 0)}`; if (eind) uit += `<path d="${band}" class="sj-touw-rand" stroke-width="${dik - 1}"/>`;
  return uit;
}

// ---- parts of a block ----
/** Bent metal along a path: an edge with a body in it. */
export const staal = (d, dik, extra = '') => `<path d="${d}" class="tk-staal-rand" stroke-width="${r1(dik + 2.6)}" ${extra}/><path d="${d}" class="tk-staal" stroke-width="${dik}" ${extra}/><path d="${d}" class="tk-staal-licht" stroke-width="${r1(dik * 0.2)}" ${extra}/>`;
/** A sheave with its groove, turned over `hoek` degrees; the rope lies at radius r. */
export function schijf(cx, cy, r, hoek = 0) {
  let uit = `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(r + 3)}" class="sj-hout-licht"/><circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(r - 3.4)}" class="tk-spoor"/>`;
  for (const k of [0, 120, 240]) { const g = ((k + hoek) * PI) / 180; uit += `<circle cx="${r1(cx + r * 0.5 * cos(g))}" cy="${r1(cy + r * 0.5 * sin(g))}" r="${r1(r * 0.14)}" class="tk-gat"/>`; }
  return uit + `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(Math.max(2.6, r * 0.2))}" class="sj-metaal-licht"/>`;
}
/** A hook hanging from (x, y) down, or up from it (`op`). */
export const haakje = (x, y, m = 1, op = false) => staal(`M${P(x, y)}v${op ? -7 * m : 7 * m}${op ? `c0 ${-6 * m} ${-8 * m} ${-5 * m} ${-8 * m} ${-14 * m}a${8 * m} ${8 * m} 0 0 1 ${16 * m} 0` : `c0 ${6 * m} ${8 * m} ${5 * m} ${8 * m} ${14 * m}a${8 * m} ${8 * m} 0 0 1 ${-16 * m} 0`}`, 3.4 * m, 'stroke-linecap="round"');
const oogje = (x, y, r = 5) => `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r}" class="tk-staal-rand" stroke-width="5"/><circle cx="${r1(x)}" cy="${r1(y)}" r="${r}" class="tk-staal" stroke-width="2.6"/>`;
const huis = (x0, x1, y, r) => `<rect x="${r1(x0)}" y="${r1(y - r - 11)}" width="${r1(x1 - x0)}" height="${2 * r + 22}" rx="${r1(Math.min(r + 8, (x1 - x0) / 2))}" class="sj-metaal"/>`;
const balkje = (x0, x1, y, d = 14) => `<rect x="${r1(x0)}" y="${r1(y - d / 2)}" width="${r1(x1 - x0)}" height="${d}" class="sj-hout"/><path d="M${P(x0 + 8, y - 2)}H${r1(x1 - 24)}M${P(x0 + 30, y + 3)}H${r1(x1 - 8)}" class="sj-nerf"/>`;
const pijl = (x1, y1, x2, y2, klasse = '') => { const g = atan2(y2 - y1, x2 - x1); const q = (d, b) => P(x2 - d * cos(g) - b * sin(g), y2 - d * sin(g) + b * cos(g)); return `<path d="M${P(x1, y1)}L${q(6, 0)}" class="sj-pijl ${klasse}"/><path d="M${P(x2, y2)}L${q(9, 5)}L${q(9, -5)}Z" class="sj-pijlpunt ${klasse}"/>`; };
export const wijs = (x, y, t, nx, ny, anker = 'middle') => `<path d="M${P(x + (anker === 'start' ? 12 : anker === 'end' ? -12 : 0), ny > y ? y + 4 : y - 11)}L${P(nx, ny)}" class="sj-wijs"/><circle cx="${r1(nx)}" cy="${r1(ny)}" r="1.8" class="sj-wijs-punt"/>${tekst(x, y, t, { maat: 10.5, anker })}`;

// ---- takels ----
const R = 17; const D = 2 * R; const BOVEN = 78; const ONDER = 214; const VLOER = 306; export const METER = 62; const DIK = 7;
/** What there is: `n` parts that carry; `top`: the hondsend is at the upper block (else at the lower one, or the load). */
export const TAKELS = {
  enkel: { naam: 'Enkele jol', n: 1 }, klaploper: { naam: 'Klaploper', n: 2, klap: true }, dubbel: { naam: 'Dubbele jol', n: 2 },
  derdehand: { naam: 'Derdehandtakel', n: 3 }, vierloper: { naam: 'Vierlopertakel', n: 4 },
};
/** The way of the rope with the load `hijs` (0..1 metre) up, the sheaves on it, and where along it each sheave ends. */
function weg(soort, x0, hijs) {
  const { n, klap } = TAKELS[soort]; const yB = ONDER - hijs * METER; const t = (k) => x0 + (k - 1) * D; const top = n % 2 === 0;
  const schijven = []; const pts = [n === 1 ? [t(1), yB - 3] : top ? [t(1), klap ? 27 : BOVEN + R + 20] : [t(1), yB - R - 21]]; const na = [];
  for (let k = 1; k <= (klap ? 1 : n); k++) {
    const boven = top ? k % 2 === 0 : k % 2 === 1; const cx = t(k) + R; const cy = boven ? BOVEN : yB;
    pts.push(...(boven ? boog(cx, cy, R, 180, 360) : boog(cx, cy, R, 180, 0))); schijven.push({ cx, cy, boven, op: langs(pts).at(-1) }); na.push(langs(pts).at(-1));
  }
  const x = t(klap ? 2 : n + 1);
  if (klap) pts.push([x, -14]);
  else pts.push([x, VLOER - 18], ...boog(x + 15, VLOER - 18, 15, 180, 90).slice(1), [x + 240, VLOER - 3]);
  return { pts, schijven, na, x, yB, t, top, n, klap };
}
/** Lengths along the rope where its tip is after every step of the inscheren: fixed, through every sheave, all of it. */
export const scheerPunten = (soort) => { const w = weg(soort, 0, 0); return [0, 26, ...w.na.map((v, i) => (i === w.na.length - 1 ? langs(w.pts).at(-1) : v + 44))]; };
/** The takel itself. `tot`: how much of the rope there is; `kg`: the load; `kracht`: show what you pull. */
export function takelBinnen(soort, { x0, hijs = 0, tot = Infinity, kg = 0, kracht = false, nummers = false, balk = true, breed = 360 }) {
  const w = weg(soort, x0, hijs); const w0 = weg(soort, x0, 0); const { t, yB, n, klap, top } = w; let uit = '';
  const boven = w.schijven.filter((s) => s.boven); const onder = w.schijven.filter((s) => !s.boven);
  if (balk) uit += `<path d="M0 ${VLOER}H${breed}" class="sj-maaiveld"/>` + balkje(8, breed - 8, 17);
  // the blocks: their hooks, the back wang and the sheaves; how far a sheave has turned follows from the rope that ran over it
  const blok = (lijst, y, extra) => { const xs = [...lijst.map((s) => s.cx), ...extra]; const [a, b] = [Math.min(...xs) - R - 9, Math.max(...xs) + R + 9]; return { a, b, m: (a + b) / 2, d: huis(a, b, y, R) }; };
  const bb = boven.length ? blok(boven, BOVEN, top ? [t(1) + R * 0.6] : []) : null; const ob = onder.length ? blok(onder, yB, top ? [] : [t(1) + R * 0.6]) : null;
  if (bb) uit += staal(`M${P(bb.m, 9)}V${BOVEN - R - 10}`, 3.6) + bb.d;
  const lx = n === 1 ? t(1) : ob.m; const ly = n === 1 ? yB + 4 : yB + R + 34;
  if (ob) uit += staal(`M${P(lx, yB + R + 9)}V${ly + 2}`, 3.6) + ob.d;
  // the load: a crate with a rope or an eye on it
  uit += `<rect x="${r1(lx - 27)}" y="${r1(ly)}" width="54" height="36" rx="2" class="sj-hout"/><path d="M${P(lx - 27, ly + 12)}h54M${P(lx - 27, ly + 24)}h54" class="sj-nerf-stuk"/><rect x="${r1(lx - 21)}" y="${r1(ly + 9)}" width="42" height="17" rx="3" class="tk-kaart"/>`
    + tekst(lx, ly + 21.5, kg ? `${kg} kg` : 'last', { maat: 10.5, klasse: 'vet' });
  w.schijven.forEach((s, i) => { const draai = ((s.op - w0.schijven[i].op) / R) * (180 / PI) * (s.boven ? -1 : 1); uit += schijf(s.cx, s.cy, R, draai); });
  if (n > 1) uit += klap ? oogje(t(1), 27, 4) : oogje(t(1), top ? BOVEN + R + 16 : yB - R - 16, 4.5);
  uit += loper(w.pts, DIK, { tot, eind: tot < langs(w.pts).at(-1), merk: 0 });
  if (n === 1 && tot > 4) uit += oogje(t(1), yB + 1, 4);
  if (nummers) for (let k = 1; k <= n; k++) { const y = (BOVEN + yB) / 2 + (k % 2 ? -11 : 11); uit += `<circle cx="${r1(t(k))}" cy="${r1(y)}" r="8.5" class="sj-nummer"/>${tekst(t(k), y + 3.8, k, { maat: 10.5, klasse: 'vet' })}`; }
  if (kracht) {
    const F = kg ? kg / n : 0; const l = kg ? 14 + F * 0.75 : 34;
    uit += klap ? pijl(w.x + 13, 116, w.x + 13, 116 - l, 'kracht') : pijl(w.x + 14, 206, w.x + 14, 206 + l, 'kracht');
    uit += tekst(w.x + 21, klap ? 100 : 222, kg ? `${r1(F)} kg`.replace('.', ',') : 'haalkant', { maat: 12.5, anker: 'start', klasse: 'vet' });
  }
  // how far the load has gone up
  if (hijs > 0.02) { const x = Math.min(lx - 38, w0.t(1) - 22); const y0 = ly + 36 + hijs * METER; uit += `<path d="M${r1(x)} ${r1(y0)}V${r1(ly + 36)}M${r1(x - 5)} ${r1(y0)}h10M${r1(x - 5)} ${r1(ly + 36)}h10" class="sj-maat"/>` + tekst(x - 6, (y0 + ly + 36) / 2 + 4, `${hijs.toFixed(1).replace('.', ',')} m`, { maat: 12, anker: 'end' }); }
  return uit;
}
/** Where the haalkant hangs. */
export const haalX = (soort) => midden(soort) + (TAKELS[soort].klap ? 1 : TAKELS[soort].n) * D;
/** Where the takel starts so it stands in the middle of `breed`. */
export const midden = (soort, breed = 360) => breed / 2 - (TAKELS[soort].n * D) / 2 - (TAKELS[soort].klap ? -D / 2 : 6);

const takelPlaatje = (soort, titel, onder) => () => svg(360, 332, titel, takelBinnen(soort, { x0: midden(soort), nummers: true, kracht: true }) + tekst(180, 324, onder, { maat: 11 }));
/** A small drawing for a tile: only the takel, without words. */
const klein = (soort, titel) => () => `<svg class="plaatje" viewBox="75 0 210 312" role="img" aria-label="${titel}">${takelBinnen(soort, { x0: midden(soort) - (TAKELS[soort].klap ? 0 : 8), breed: 300 })}</svg>`;
export const enkeleJol = klein('enkel', 'Enkele jol: één vast blok met het touw over de schijf. Eén touwpart draagt de last');
export const dubbeleJol = klein('dubbel', 'Dubbele jol: het hondsend zit aan het bovenste blok, het touw gaat om de schijf van het onderste blok en over de schijf van het bovenste. Twee touwparten dragen de last');
export const klaploper = klein('klaploper', 'Klaploper: een los blok aan de last, het hondsend vast aan het ophangpunt. Je trekt omhoog; twee touwparten dragen de last');
export const derdehand = takelPlaatje('derdehand', 'Derdehandtakel: boven een blok met twee schijven, onder een blok met één schijf. Het hondsend zit aan het onderste blok; het touw gaat over de eerste schijf boven, om de schijf onder en over de tweede schijf boven naar de haalkant. Drie touwparten dragen de last', '3 parten: je trekt een derde');
export const vierloper = takelPlaatje('vierloper', 'Vierlopertakel: twee blokken met elk twee schijven. Het hondsend zit aan het bovenste blok; het touw loopt om en om over de schijven onder en boven naar de haalkant. Vier touwparten dragen de last', '4 parten: je trekt een kwart');

// ---- the parts of a block ----
export const DELEN = {
  schijf: ['Schijf', 'Het wiel waar het touw overheen loopt. Hij draait mee, zodat het touw niet schuurt.'],
  spoor: ['Spoor', 'De groef in de rand van de schijf. Het touw moet erin passen: te dik touw slijt snel.'],
  nagel: ['Nagel', 'De as waar de schijf om draait.'],
  wangen: ['Wangen', 'De zijkanten die de nagel dragen. Samen vormen ze het huis.'],
  haak: ['Haak', 'Daarmee hang je het blok op of zet je het aan de last. Soms zit er een oog in plaats van een haak.'],
  hondsvot: ['Hondsvot', 'Een tweede oog, aan de andere kant dan de haak. Hier zet je het vaste eind van het touw vast.'],
  loper: ['Loper', 'Het touw dat door de blokken loopt. Het eind waaraan je trekt, heet de haalkant.'],
};
/** A block from the front (left) and cut through from the side (right), with `n` sheaves; `kies`: the part that stands out. */
export function blokBinnen({ kies = null, n = 1, namen = false } = {}) {
  const lagen = []; const deel = (naam, vorm) => lagen.push(`<g data-deel="${naam}"${kies ? ` class="${kies === naam ? 'tk-gekozen' : 'tk-dof'}"` : ''}>${vorm}</g>`);
  const [cx, cy, r] = [96, 136, 42];
  // from the front: a wang is narrower than the sheave, so you see the sheave and its rope on both sides
  const wang = (x, y, b, hoog) => `<path d="M${P(x - b * 0.42, y - hoog)}h${r1(b * 0.84)}q${r1(b * 0.1)} 0 ${r1(b * 0.14)} 10L${P(x + b * 0.5, y)}L${P(x + b * 0.42, y + hoog - 8)}q-1 8 -8 8h${r1(-(b * 0.84 - 16))}q-7 0 -8 -8L${P(x - b * 0.5, y)}L${P(x - b * 0.56, y - hoog + 10)}q${r1(b * 0.04)} -10 ${r1(b * 0.14)} -10Z" class="sj-metaal"/>`;
  deel('haak', haakje(cx, cy - 58, 2, true));
  deel('hondsvot', staal(`M${P(cx - 9, cy + 54)}v9a9 9 0 0 0 18 0v-9`, 5));
  deel('schijf', `<circle cx="${cx}" cy="${cy}" r="${r + 6}" class="sj-hout-licht"/>`);
  deel('spoor', `<circle cx="${cx}" cy="${cy}" r="${r}" class="tk-groef" stroke-width="9"/>`);
  deel('loper', loper([[cx - r, 240], ...boog(cx, cy, r, 180, 360), [cx + r, 240]], 11));
  deel('wangen', wang(cx, cy, 52, 60));
  deel('nagel', `<circle cx="${cx}" cy="${cy}" r="9" class="sj-metaal-licht"/><path d="M${P(cx - 5, cy - 4)}L${P(cx + 5, cy + 4)}" class="tk-staal-rand" stroke-width="2"/>`);
  // from the side, cut through the middle: wang, sheave, wang, sheave, wang on one nagel
  const [d, t] = [n === 3 ? 21 : 25, 6]; const breed = n * d + (n + 1) * t; const x0 = 258 - breed / 2; const mx = 258;
  deel('haak', staal(`M${mx} ${cy - 62}V${cy - 112}`, 7, 'stroke-linecap="round"'));
  deel('hondsvot', staal(`M${mx} ${cy + 62}V${cy + 76}`, 6, 'stroke-linecap="round"'));
  deel('wangen', `<path d="M${P(x0, cy - 62)}h${breed}v8h${-breed}ZM${P(x0, cy + 54)}h${breed}v8h${-breed}Z" class="sj-metaal"/>${Array.from({ length: n + 1 }, (_, i) => `<rect x="${r1(x0 + i * (d + t))}" y="${cy - 60}" width="${t}" height="120" class="sj-metaal"/>`).join('')}`);
  for (let i = 0; i < n; i++) {
    const x = x0 + t + i * (d + t) + 1; const b = d - 2; const hoog = r + 6; const q = b * 0.3;
    deel('schijf', `<path d="M${P(x, cy - hoog)}h${r1((b - 2 * q) / 2)}a${r1(q)} ${r1(q)} 0 0 0 ${r1(2 * q)} 0H${r1(x + b)}V${cy + hoog}h${r1(-(b - 2 * q) / 2)}a${r1(q)} ${r1(q)} 0 0 0 ${r1(-2 * q)} 0H${r1(x)}Z" class="sj-hout-licht"/>`);
    deel('spoor', `<path d="M${P(x + b / 2 - q, cy - hoog)}a${r1(q)} ${r1(q)} 0 0 0 ${r1(2 * q)} 0M${P(x + b / 2 + q, cy + hoog)}a${r1(q)} ${r1(q)} 0 0 0 ${r1(-2 * q)} 0" class="tk-groeflijn"/>`);
    deel('loper', `<circle cx="${r1(x + b / 2)}" cy="${r1(cy - hoog + 0.4)}" r="${r1(q - 0.6)}" class="tk-doorsnee"/>`);
  }
  deel('nagel', `<rect x="${r1(x0 - 5)}" y="${cy - 7}" width="${breed + 10}" height="14" rx="3" class="sj-metaal-licht"/>`);
  let uit = lagen.join('');
  uit += tekst(cx, 262, 'van voren', { maat: 11, klasse: 'stil' }) + tekst(mx, 262, 'doorgezaagd', { maat: 11, klasse: 'stil' });
  if (namen) uit += [['haak', 176, 22, 113, 40], ['schijf', 178, 92, cx + 33, 111], ['spoor', 178, 60, 253, cy - r - 1], ['nagel', 178, 144, cx + 7, cy + 1], ['wangen', 178, 180, 243, 176], ['hondsvot', 176, 218, cx + 10, 202], ['loper', 24, 60, cx - r - 2, 118]]
    .map(([t2, x, y, nx, ny]) => (t2 === 'loper' ? wijs(x, y, t2, nx, ny) : `<path d="M${P(nx > x ? x + 3.1 * t2.length + 3 : x - 3.1 * t2.length - 3, y - 4)}L${P(nx, ny)}" class="sj-wijs"/><circle cx="${nx}" cy="${r1(ny)}" r="1.8" class="sj-wijs-punt"/>${tekst(x, y, t2, { maat: 11 })}`)).join('');
  return uit;
}
export const blok = () => svg(340, 270, 'De onderdelen van een blok, van voren en doorgezaagd van opzij: de schijf met het spoor in de rand draait om de nagel, tussen de twee wangen. Boven zit de haak, onder het hondsvot. Het touw dat over de schijf loopt, is de loper', blokBinnen({ namen: true }));

// ---- hijsmateriaal: each thing in a square of 100 x 120, `f` (0..1) how far it is open, or done ----
// A sluiting from the front: the pen goes through the two eyes (seen from their side, so they are blocks), with its head
// on the left; the thread at its end turns into the right eye. `f`: how far it is out.
const oren = (xl, xr, y) => [xl, xr].map((x) => `<rect x="${x - 7}" y="${y - 11}" width="14" height="22" rx="5" class="sj-metaal"/>`).join('');
// Its first 18 units it is screwed out, one turn for each 3 (the pitch): the head turns, and the thread stays in place as
// in a nut, while the pen moves. Free of the far eye it only slides.
const pen = (xl, xr, y, f) => {
  const los = 0.75; const s = f < los ? (18 * f) / los : meng(18, xr - xl + 12, (f - los) / (1 - los));
  const c = cos((min(s, 18) / 3) * 2 * PI); const plat = max(4, 13 * abs(c)); const gat = 2.6 * abs(c);
  const x0 = xl - 13 - s; const l = xr - xl + 24; const na = (3 - (min(s, 18) % 3)) % 3; let d = '';
  for (let i = 0; i < 6; i++) d += `M${r1(x0 + l - 3.4 - na - i * 3)} ${y - 4.5}l1.4 9`;
  return { as: `<rect x="${r1(x0)}" y="${y - 4.5}" width="${l}" height="9" rx="2" class="sj-metaal-licht"/><path d="${d}" class="tk-draad"/>`,
    kop: `<rect x="${r1(x0 - 2)}" y="${y - 7.5}" width="5" height="15" rx="2" class="sj-metaal"/><rect x="${r1(x0 - 15)}" y="${r1(y - plat / 2)}" width="14" height="${r1(plat)}" rx="${r1(min(6, plat / 2))}" class="sj-metaal"/>${gat > 0.8 ? `<ellipse cx="${r1(x0 - 8)}" cy="${y}" rx="2.6" ry="${r1(gat)}" class="tk-oog"/>` : ''}` };
};
const sluiting = (beugel, xl, xr, y, f) => { const p = pen(xl, xr, y, f); return staal(beugel, 9) + p.as + oren(xl, xr, y) + p.kop; };
/** Links of a chain along points, moved on by `s0`; every other one is seen from its side. */
const ketting = (pts, s0 = 0) => { const s = langs(pts); let uit = ''; const stap = 5.4; const n0 = Math.ceil(-s0 / stap); for (let n = n0; n * stap + s0 < s.at(-1); n++) { const q = punt(pts, s, n * stap + s0); uit += `<ellipse cx="${r1(q.x)}" cy="${r1(q.y)}" rx="3.9" ry="${n % 2 ? 0.7 : 2.5}" transform="rotate(${r1((atan2(q.ty, q.tx) * 180) / PI)} ${P(q.x, q.y)})" class="tk-schakel"/>`; } return uit; };
/** A smooth line through points. */
const vloei2 = (p, n = 2) => p.flatMap((b, i) => { if (i === p.length - 1) return [b]; const a = p[i - 1] ?? b; const c = p[i + 1]; const d = p[i + 2] ?? c; return Array.from({ length: 8 }, (_, k) => { const t = k / 8; return Array.from({ length: n }, (_, j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)); }); });
const blokje = (cx, cy, r, { dicht = true, haakOp = true, oog = false } = {}) => (haakOp ? haakje(cx, cy - r - 9, 1.05, true) : '') + (oog ? staal(`M${P(cx - 6, cy + r + 8)}v5a6 6 0 0 0 12 0v-5`, 3.4) : '') + huis(cx - r - 8, cx + r + 8, cy, r - 1) + (dicht ? schijf(cx, cy, r) : '');
/** The lifting hook of the muizing: a line [x, y, half width] made into an outline; `links` / `rechts`: where its back and
 *  its point are at a height. */
const HIJSHAAK = (() => {
  const as = vloei2([[48, 19, 6], [46, 34, 6.4], [37, 47, 8], [30, 62, 10], [32, 80, 11.6], [47, 94, 12], [63, 89, 9.6], [72, 77, 7], [76, 66, 5], [83, 57, 3.2]], 3);
  const kant = (k) => as.map(([x, y, b], i) => { const [p, q] = [as[max(0, i - 1)], as[min(as.length - 1, i + 1)]]; const l = hypot(q[0] - p[0], q[1] - p[1]); return [x + (k * b * (q[1] - p[1])) / l, y - (k * b * (q[0] - p[0])) / l]; });
  const [bin, buit] = [kant(1), kant(-1)]; const lijn = (p) => p.map((q) => P(...q)).join('L');
  const bij = (p, y) => p.reduce((a, b) => (abs(b[1] - y) < abs(a[1] - y) ? b : a))[0];
  const half = as.findIndex((q) => q[1] > 93); const [x, y] = buit.at(-1);
  return { d: `M${lijn(bin)}A3.2 3.2 0 0 1 ${P(x, y)}L${lijn([...buit].reverse())}z`, licht: `M${lijn(as.slice(6, -5).map(([a, b, w], i, r) => [a - w * 0.3 * (1 - (2 * i) / r.length), b + w * 0.25]))}`,
    links: (h) => bij(buit.slice(0, half), h), rechts: (h) => bij(buit.slice(half), h) };
})();
export const DINGEN = {
  handtakel: { naam: 'Handtakel', teken: (f) => {
    // pull the front of the long chain down: it runs round over its wheel, and the hook comes up a little
    const y = 100 - 34 * f; const [wx, wy, r] = [74, 34, 9]; const loop = 150 * f; const rond = [[wx + r, wy], [wx + r, 104], ...boog(wx, 104, r, 0, 180), [wx - r, wy], ...boog(wx, wy, r, 180, 360)];
    const wiel = [0, 90, 180, 270].map((g) => { const h = ((g + (loop / r) * (180 / PI)) * PI) / 180; return `<circle cx="${r1(wx + 6 * cos(h))}" cy="${r1(wy + 6 * sin(h))}" r="1.6" class="tk-gat"/>`; }).join('');
    return haakje(42, 20, 0.95, true) + ketting([[42, y], [42, 40]]) + `<circle cx="${wx}" cy="${wy}" r="${r + 1}" class="sj-metaal"/>${wiel}<circle cx="${wx}" cy="${wy}" r="2.4" class="sj-metaal-licht"/>` + ketting(rond, (loop % 10.8) - 10.8)
      + `<path d="M56 ${wy}H${wx - r}" class="tk-staal-rand" stroke-width="5"/><rect x="24" y="18" width="36" height="32" rx="8" class="sj-metaal"/>` + haakje(42, y, 1); }, schuif: 'Trek aan de lange ketting' },
  klapblok: { naam: 'Klapblok', teken: (f) => {
    // open the wang, lay the rope in from the side, and close it again
    const open = glad(deel(f, 0, 0.3)) * (1 - glad(deel(f, 0.72, 1))); const in_ = glad(deel(f, 0.3, 0.7)); const dx = 46 * (1 - in_); const [cx, cy, r] = [56, 66, 19];
    const touw = f < 0.28 ? '' : loper([[cx - r - 0 + dx, 124], ...boog(cx + dx, cy, r, 180, 360), [cx + r + dx, 124]].map(([x, y]) => [x, y]), 7);
    return haakje(cx, cy - 28, 1.05, true) + huis(cx - 27, cx + 27, cy, 18) + schijf(cx, cy, r) + touw
      + `<g transform="rotate(${r1(-104 * open)} ${cx} ${cy + 25})"><path d="M${cx - 9} ${cy - 24}q9 -8 18 0l3 24l-3 24q-9 8 -18 0l-3 -24Z" class="sj-metaal"/><circle cx="${cx}" cy="${cy}" r="4" class="sj-metaal-licht"/></g><circle cx="${cx}" cy="${cy + 25}" r="3.4" class="sj-metaal-licht"/>`; }, schuif: 'Klap open en leg het touw erin', rust: 0.22 },
  voetblok: { naam: 'Voetblok', teken: (f) => {
    const s0 = -f * 60; const pts = [[56, 4], [56, 80], ...boog(75, 80, 19, 180, 90).slice(1), [104, 99]];
    return `<path d="M4 112H100" class="sj-maaiveld"/><rect x="14" y="2" width="22" height="112" class="sj-hout"/><path d="M20 8V60M29 40V104" class="sj-nerf"/>` + staal('M36 96L54 88', 5) + `<rect x="13" y="91" width="24" height="9" rx="3" class="sj-metaal"/>` + huis(52, 98, 80, 15) + schijf(75, 80, 16, (-f * 60 * 180) / (PI * 19)) + loper(pts, 7, { s0 }); }, schuif: 'Trek aan het touw' },
  hondsvot: { naam: 'Hondsvot', teken: () => { const [cx, cy] = [50, 56];
    return blokje(cx, cy, 19, { oog: false }) + `<g class="tk-gekozen">${staal(`M${P(cx - 8, cy + 26)}v8a8 8 0 0 0 16 0v-8`, 5)}</g>` + loper([[cx, cy + 41], [cx, 122]], 7) + `<circle cx="${cx}" cy="${cy + 42}" r="5.5" class="sj-touw-rand" fill="none" stroke-width="5"/><circle cx="${cx}" cy="${cy + 42}" r="5.5" class="sj-touw-lijf" stroke-width="3"/>`; } },
  jijnblok: { naam: 'Jijnblok', teken: (f) => { const x0 = 14; let uit = haakje(50, 24, 1.05, true) + staal('M50 98v8', 5); uit += `<rect x="${x0}" y="24" width="72" height="76" rx="8" class="sj-metaal"/>`;
    for (let i = 0; i < 3; i++) { const x = x0 + 5 + i * 21.5; uit += `<rect x="${x}" y="31" width="19" height="62" rx="5" class="sj-hout-licht"/>` + loper([[x + 9.5, 31], [x + 9.5, 122]], 8, { s0: (i % 2 ? 1 : -1) * f * 60 }); }
    return uit + `<rect x="${x0 - 5}" y="57" width="6" height="11" rx="2" class="sj-metaal-licht"/><rect x="85" y="57" width="6" height="11" rx="2" class="sj-metaal-licht"/>`; } },
  harp: { naam: 'Harpsluiting', teken: (f) => sluiting('M34 34C34 46 16 52 16 74A34 32 0 0 0 84 74C84 52 66 46 66 34', 34, 66, 28, f), schuif: 'Draai de pen los' },
  dsluiting: { naam: 'D-sluiting', teken: (f) => sluiting('M33 34V76A17 17 0 0 0 67 76V34', 33, 67, 28, f), schuif: 'Draai de pen los' },
  hijsband: { naam: 'Hijsband', teken: () => {
    const d = 'M30 34a20 20 0 0 1 40 0V86a20 20 0 0 1 -40 0Z';
    return `<path d="${d}" class="sj-band-rand" fill="none" stroke-width="15"/><path d="${d}" class="sj-band" fill="none" stroke-width="12"/><path d="${d}" class="tk-stiksel" stroke-dasharray="3 3"/><rect x="55" y="48" width="34" height="26" rx="2" class="tk-label"/>${tekst(72, 59, 'WLL', { maat: 8.5, klasse: 'vet' })}${tekst(72, 69, '1000 kg', { maat: 7.5 })}`; } },
  muizing: { naam: 'Muizing', teken: (f) => {
    // a lifting hook: an eye, a neck, a thick bend and a thin point that turns out. The strop hangs in the bend, one half in
    // front of it and one behind; the turns go from the back of the hook to under the point, and slope down a little
    const { d, licht, links, rechts } = HIJSHAAK; const n = 5; const g = f * 9.4; const knijp = glad(deel(g, 5, 8)); let achter = ''; let voor = '';
    const yl = (i) => 47 + i * 4; const yr = (i) => 64 + i * 3.6; const m = 62;
    const slag = (i, tot, terug) => { const [ya, yb] = [terug ? yl(i + 1) : yl(i), yr(i)]; const [xa, xb] = [links(ya) - 1, rechts(yb) + 1];
      const pts = Array.from({ length: 21 }, (_, k) => { const u = terug ? 1 - k / 20 : k / 20; const y = meng(ya, yb, u); return [meng(xa, xb, u), meng(y, m + (u - 0.5) * 14 + (i - 2) * 2.2, knijp * sin(PI * u) ** 2)]; });
      return loper(pts, 3.6, { tot: tot * langs(pts).at(-1) }); };
    for (let i = 0; i < min(n, g); i++) { const k = klem(g - i); voor += slag(i, klem(k * 2), false); if (k > 0.5 && i < n - 1) achter += slag(i, klem(k * 2 - 1), true); }
    // a few round the middle, that pull them together, and the knot
    for (let i = 0; i < min(3, g - n); i++) { const x = 47 + i * 3.7; const y = 60.5 + i; voor += loper([[x + 0.8, y - 9], [x - 0.8, y + 9]], 3.6, { tot: 18.1 * klem(g - n - i) }); }
    const eind = klem((g - 8) / 1.2); if (eind > 0) voor += loper([[47, 62], [41, 66], [36, 75], [33, 88]], 3.6, { tot: 31 * eind, eind: true }) + loper([[54, 62], [60, 66], [64, 75], [66, 88]], 3.6, { tot: 31 * eind, eind: true }) + loper([[46, 64], [51, 59.5], [56, 63]], 3.6) + loper([[45.5, 60.5], [50, 65], [55.5, 61]], 3.6);
    const garen = (x) => `<g class="tk-garen">${x}</g>`; const oog = 'M35 8a13 15 0 1 0 26 0a13 15 0 1 0 -26 0zM42 7a6 8.5 0 1 0 12 0a6 8.5 0 1 0 -12 0z';
    return loper([[51, 80], [57, 92], [58, 128]], 7) + garen(achter) + `<path d="${oog}" fill-rule="evenodd" class="sj-metaal"/><path d="${d}" class="sj-metaal"/><path d="M36.2 8a11.8 13.8 0 1 0 23.6 0a11.8 13.8 0 1 0 -23.6 0zM40.8 7a7.2 9.7 0 1 0 14.4 0a7.2 9.7 0 1 0 -14.4 0z" fill-rule="evenodd" class="sj-metaal" style="stroke:none"/><path d="${licht}" class="tk-staal-licht" stroke-width="2.6" stroke-linecap="round"/>`
      + loper([[51, 80], ...boog(47, 81, 4, -50, -140), [43, 87], [42, 128]], 7) + garen(voor); }, schuif: 'Leg de muizing', rust: 1 },
};
/** Each thing on its own, for the tiles of the card. */
export const hijsPlaatjes = Object.fromEntries(Object.entries(DINGEN).map(([k, { naam, teken, rust = 0 }]) => [`hijs-${k}`, () => `<svg class="plaatje" viewBox="-20 -12 140 144" role="img" aria-label="${naam}">${teken(rust)}</svg>`]));

// ---- good, or reject? ----
/** A block to look over; `wat`: what is wrong with it. In the piece its sheave turns (`draai`), or jams. */
export function keurBlok(wat = 'goed', { draai = false } = {}) {
  const [cx, cy, r] = [50, 70, 24]; let uit = '';
  const krom = wat === 'krom'; const roest = wat === 'stroef';
  uit += krom ? staal(`M${cx} ${cy - 34}v-8c0 -8 -9 -5 -11 -14a9 9 0 0 1 10 -11q10 -1 17 -9`, 4.4, 'stroke-linecap="round"') : haakje(cx, cy - 34, 1.25, true);
  uit += huis(cx - r - 10, cx + r + 10, cy, r); const dik = wat === 'dik' ? 15 : 7; const l = wat === 'spoor' ? r - 7 : wat === 'dik' ? r + 3 : r;
  let wiel = wat === 'spoor' ? `<circle cx="${cx}" cy="${cy}" r="${r + 3}" class="sj-hout-licht"/><path d="M${P(cx - r + 6, cy + 1)}a${r - 6} ${r - 6} 0 1 1 ${2 * r - 12} 0a${r - 8} ${r - 6} 0 1 1 ${-(2 * r - 12)} 0Z" class="tk-gat"/>` + schijf(cx, cy, r - 9) : schijf(cx, cy, r);
  if (wat === 'scheur') wiel += `<path d="M${P(cx + 9, cy - 25)}l-5 7 5 4 -7 6 4 5" class="tk-barst"/>`;
  uit += `<g class="${draai ? (roest ? 'tk-stroef' : 'tk-draait') : ''}" style="transform-origin: ${cx}px ${cy}px">${wiel}</g>`;
  if (wat === 'nagel') uit += `<circle cx="${cx}" cy="${cy}" r="9" class="tk-oog"/><circle cx="${cx + 3}" cy="${cy + 3.4}" r="4.6" class="sj-metaal-licht"/>`;
  if (roest) uit += [[-20, -26, 7], [-27, 4, 6], [18, 28, 8], [27, -10, 5], [0, 0, 6]].map(([x, y, q]) => `<ellipse cx="${cx + x}" cy="${cy + y}" rx="${q}" ry="${q * 0.7}" class="tk-roest"/>`).join('');
  return uit + loper([[cx - l, 132], ...boog(cx, cy, l, 180, 360), [cx + l, 132]], dik);
}
const merk = (cx, cy, ok) => `<circle cx="${cx}" cy="${cy}" r="8" class="${ok ? 'tk-ok' : 'tk-niet'}"/><path d="${ok ? `M${cx - 4} ${cy}l3 3.4l5 -6.4` : `M${cx - 3.2} ${cy - 3.2}l6.4 6.4m0 -6.4l-6.4 6.4`}" class="tk-merkje"/>`;
export function blokKeuren() {
  const rij = [['goed', 'goed: draait soepel,', 'touw past in het spoor'], ['scheur', 'scheur', 'in de schijf'], ['krom', 'kromme haak', ''], ['spoor', 'spoor uitgesleten', ''], ['nagel', 'nagel uitgesleten', ''], ['dik', 'touw te dik', 'voor het spoor']]; let uit = '';
  rij.forEach(([k, a, b], i) => { const x = (i % 3) * 120 + 10; const y = i < 3 ? 20 : 194; uit += `<g transform="translate(${x} ${y})">${keurBlok(k)}${merk(92, 26, k === 'goed')}</g>` + tekst(x + 50, y + 146, a, { maat: 10.5 }) + (b ? tekst(x + 50, y + 159, b, { maat: 10.5 }) : ''); });
  return svg(360, 360, 'Blokken keuren. Goed: de schijf draait soepel en het touw past in het spoor. Niet goed: een scheur in de schijf, een kromme haak, een uitgesleten spoor, een uitgesleten nagel, of touw dat te dik is voor het spoor', uit);
}

// ---- raising a mast ----
const VOET = [204, 214]; const MAST = 162; const BOK = [122, 112]; const ANKER = [22, 210];
/**
 * A mast with its foot at the pivot, `f` 0 (lying) to 1 (upright). `manier`: 'grond' (the rope straight to the pullers),
 * 'bok' (over a hulpbok) or 'takel' (the same with a vierloper at the anchor). Gives the drawing and how hard you pull,
 * as a part of the weight of the mast, whose middle hangs halfway up.
 */
export function oprichten(manier, f) {
  const g = (meng(9, 90, f) * PI) / 180; const top = [VOET[0] + MAST * cos(g), VOET[1] - MAST * sin(g)];
  const over = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);   // which side of the line a-b c lies on
  const bok = manier !== 'grond'; const opBok = bok && over(ANKER, top, BOK) < 0;            // the rope lies on the bok, until the mast lifts it off
  const naar = opBok ? BOK : ANKER; const [dx, dy] = [naar[0] - top[0], naar[1] - top[1]]; const l = hypot(dx, dy);
  const arm = Math.abs((top[0] - VOET[0]) * dy - (top[1] - VOET[1]) * dx) / l;
  const last = Math.max(0, (MAST / 2) * cos(g)); const trek = f > 0.995 ? 0 : last / arm / (manier === 'takel' ? 4 : 1);
  let uit = `<path d="M0 214H410" class="sj-maaiveld"/>`;
  uit += `<path d="M${P(VOET[0] - MAST, 214)}A${MAST} ${MAST} 0 0 1 ${P(VOET[0] + MAST, 214)}Z" class="tk-gevaar"/>`;   // where it can fall, to both sides
  const hout = (a, b, d) => { const [ux, uy] = [(b[0] - a[0]), (b[1] - a[1])]; const m = hypot(ux, uy); const [nx, ny] = [(-uy / m) * d / 2, (ux / m) * d / 2]; return `<path d="M${P(a[0] + nx, a[1] + ny)}L${P(b[0] + nx, b[1] + ny)}L${P(b[0] - nx, b[1] - ny)}L${P(a[0] - nx, a[1] - ny)}Z" class="sj-hout"/><path d="M${P(a[0] + ux * 0.08 + nx * 0.3, a[1] + uy * 0.08 + ny * 0.3)}L${P(b[0] - ux * 0.2 + nx * 0.3, b[1] - uy * 0.2 + ny * 0.3)}" class="sj-nerf"/>`; };
  const piket = (x, k) => hout([x + 3 * k, 224], [x - 5 * k, 196], 7);
  uit += piket(ANKER[0], 1) + piket(392, -1);
  // the far rope: it holds the mast back, and is paid out
  uit += loper([[390, 203], [top[0] + 2, top[1] + 3]], 3.6);
  uit += hout(VOET, top, 11) + `<circle cx="${P(...VOET).split(' ')[0]}" cy="${VOET[1]}" r="3.4" class="sj-metaal"/>` + hout([VOET[0] - 11, 224], [VOET[0] - 9, 200], 6);
  if (bok) uit += hout([BOK[0] + 24, 214], [BOK[0] - 3, BOK[1] - 9], 8) + hout([BOK[0] - 16, 214], [BOK[0] + 4, BOK[1] - 9], 8) + loper([[BOK[0] - 6, BOK[1] + 3], [BOK[0] + 8, BOK[1] + 3]], 5);
  const weg2 = opBok ? [top, BOK, ANKER] : [top, ANKER]; const s = langs(weg2); const L = s.at(-1); const s0 = -L;
  if (manier === 'takel') {
    // the takel between the hijstouw and the anchor: two small blocks that come together
    const eind = punt(weg2, s, L); const ver = 62 - 26 * f; const [a, b] = [punt(weg2, s, L - ver), punt(weg2, s, L - 10)]; uit += loper(weg2, 4.4, { tot: L - ver, s0 });
    for (const k of [-4, -1.4, 1.4, 4]) uit += loper([[a.x - eind.ty * k, a.y + eind.tx * k], [b.x - eind.ty * k, b.y + eind.tx * k]], 1.9);
    for (const q of [a, b]) uit += `<ellipse cx="${r1(q.x)}" cy="${r1(q.y)}" rx="9" ry="7" transform="rotate(${r1((atan2(eind.ty, eind.tx) * 180) / PI)} ${P(q.x, q.y)})" class="sj-metaal"/><circle cx="${r1(q.x)}" cy="${r1(q.y)}" r="2.4" class="sj-metaal-licht"/>`;
  } else uit += loper(weg2, 4.4, { s0 });
  return { beeld: uit, trek };
}
export function oprichtPlaatje() {
  const { beeld } = oprichten('takel', 0.36); let uit = beeld;
  uit += wijs(116, 72, 'hulpbok', BOK[0] + 1, BOK[1] - 6) + wijs(212, 72, 'hijstouw', 206, 116) + wijs(8, 246, 'vierloper aan het anker', 34, 200, 'start') + wijs(364, 100, 'tegenhoudtouw', 358, 158) + wijs(204, 246, 'voet vast', VOET[0] - 3, 217) + tekst(326, 246, 'rood: hier staat niemand', { maat: 10.5 });
  return svg(410, 256, 'Een mast wordt opgericht. Zijn voet staat vast bij het draaipunt. Aan de kant waar je naartoe trekt staat een hulpbok; het hijstouw loopt van de top van de mast over de kop van de hulpbok naar een vierloper aan een anker. Aan de andere kant houdt een tegenhoudtouw de mast tegen. In het rode gebied, waar de mast kan vallen, staat niemand', uit);
}
