// The recoil of a tight rope, step by step (./speler.js): a rope between two posts snaps close to one of them, and the
// long part shoots back along its own line, past the other post and as far again beyond it, before it drops. Seen a
// little from above, so you see both what is in the line of the rope and what is beside it. The rope is drawn as in the
// knots: its free end folds back past the post, and what has passed the post lies straight behind it.
import { pijl, touwStuk } from '../../plaatjes/touw.js';
import { speler } from './speler.js';

const W = 320; const H = 228;
export const VIEW = `0 0 ${W} ${H}`;
const S = 40;                                  // px per metre
const X0 = 48; const Y0 = 126;                 // the foot of post A
/** A place: x along the rope from post A, d towards you, z up (in metres). */
const pt = ([x, d, z]) => [X0 + S * x, Y0 + S * 0.5 * d - S * z];
const AB = 3.4; const HOOG = 1.1; const PAAL = 1.28;
const BREUK = 0.5;                             // where it snaps, from post A
const LANG = 2.75;                             // the long part once it is no longer stretched
const DIK = 6.2;

const STAPPEN = ['Gespannen', 'Knapt', 'Terugslag', 'Valt neer'];
const TEKST = [
  'Dit touw staat strak tussen twee palen. Het is een stukje uitgerekt, net als een elastiek. Het rode vlak is de lijn van het touw: daar ga je niet staan, ook niet achter een paal.',
  'De spanning wordt te groot. De strengen knappen één voor één, hier vlak bij de linkerpaal.',
  'Het lange stuk schiet in één klap terug: langs de andere paal en er ver voorbij. Wie daar staat, krijgt het touw tegen zich aan. In het echt zie je het niet aankomen, zo snel gaat het.',
  'Pas daarna valt het touw neer, precies in de lijn waarin het gespannen stond. Sta dus altijd ruim naast een strak touw.',
];

const klem = (x) => Math.min(1, Math.max(0, x));
const glad = (x) => { const v = klem(x); return v * v * (3 - 2 * v); };
const deel = (w, a, b) => klem((w - a) / (b - a));
const r = (n) => Math.round(n * 10) / 10;
const meng = (a, b, f) => a.map((v, i) => v + (b[i] - v) * f);
const lijn = (p) => `M${p.map((q) => pt(q).map(r).join(' ')).join('L')}`;

/** A rope of length L fast to a post at x, its free end at `u` of the way from one side of the post (0) to the other (1);
 *  `kant`: the way it shoots. As long as the end is on its way, the rope lies double past the post. */
function terug(x, L, u, kant) {
  const eind = L * (2 * u - 1); const bocht = (L + eind) / 2; const naast = 0.36 * Math.min(1, 6 * u, 6 * (1 - u)); const p = [];
  const op = (a, d) => p.push([x + kant * a, d, HOOG]);
  if (u <= 0 || u >= 1) { for (let i = 0; i <= 8; i++) op((eind * i) / 8, 0); return p; }
  const straal = Math.min(naast / 2, bocht); const recht = bocht - straal;
  for (let i = 0; i <= 5; i++) op((recht * i) / 5, 0);
  for (let i = 1; i < 6; i++) { const a = (Math.PI * i) / 6; op(recht + straal * Math.sin(a), (naast / 2) * (1 - Math.cos(a))); }
  for (let i = 0; i <= 5; i++) op(recht + ((eind - recht) * i) / 5, naast);
  return p;
}
/** The long part from hanging straight out in the air (0) to lying on the ground (1). */
function valt(f) {
  const n = 22; const p = [];
  for (let i = 0; i <= n; i++) {
    const s = (LANG * i) / n; const ligt = klem((s - 0.75) / 0.6); const g = ligt * ligt * (3 - 2 * ligt);
    const neer = [AB + 0.12 + 0.88 * Math.max(0, s - 0.55), 0.16 * g * Math.sin((s - 0.9) * 3.4), Math.max(0.05, HOOG - s * 1.02)];
    p.push(meng([AB + s, 0, HOOG], neer, f));
  }
  return p;
}
/** Loose fibres at the end of a rope: the last two points say which way it goes. */
function rafel(p, eind) {
  const [a, b] = (eind ? [p.at(-2), p.at(-1)] : [p[1], p[0]]).map(pt); const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; const [ux, uy] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  return [-2, -1, 0, 1, 2].map((k) => { const v = (d, o) => `${r(b[0] + ux * d - uy * o)} ${r(b[1] + uy * d + ux * o)}`; return `<path d="M${v(-1, k)}Q${v(4, k * 1.2)} ${v(7 + ((k + 3) % 3) * 1.6, k * 2.4)}" class="tw-vezel"/>`; }).join('');
}
const touw = (p, los) => (los ? rafel(p, los === 'eind') : '') + touwStuk(p.map(pt), DIK, 'a', { begin: 'staand', eind: 'staand' });
const schaduw = (p) => `<path d="${lijn(p.map(([x, d]) => [x, d, 0]))}" class="ts-schaduw"/>`;

function paal(x) {
  const [px, top] = pt([x, 0, PAAL]); const voet = Y0;
  return `<ellipse cx="${px + 3}" cy="${voet + 1}" rx="9" ry="3.4" class="ts-schaduw-vlak"/><path d="M${px - 5.5} ${top}V${voet}a5.5 2.4 0 0 0 11 0V${top}Z" class="tw-hout"/><ellipse cx="${px}" cy="${top}" rx="5.5" ry="2.4" class="tw-hout-licht"/>`;
}
/** The turns of the rope round a post. */
const vast = (x) => [-2.6, 2.6].map((dy) => { const [px, y] = pt([x, 0, HOOG]); return touwStuk([[px - 6.5, y + dy - 1], [px, y + dy + 1.4], [px + 6.5, y + dy - 1]], 5, 'a', { begin: 'staand', eind: 'staand' }); }).join('');

/** Someone who stands at [x, d], facing you, about 1.7 m; `leeg`: only a dashed outline, where nobody should be. */
function scout([x, d], leeg) {
  const [px, py] = pt([x, d, 0]);
  if (leeg) return `<g transform="translate(${r(px)} ${r(py)})"><path d="M-8 0V-29L-13 -31V-47Q-13 -54 -6 -54H6Q13 -54 13 -47V-31L8 -29V0H-8Z" class="ts-leeg"/><circle cy="-62" r="7" class="ts-leeg"/></g>`;
  const been = (s) => `<path d="M${s * 4} -28L${s * 4.6} -4" class="ts-rand" stroke-width="8.5"/><path d="M${s * 4} -28L${s * 4.6} -4" class="ts-broek" stroke-width="6"/><path d="M${s * 1.4} -1.500a3 3 0 0 1 3 -3.500h2.500a3 3 0 0 1 3 3.500Z" class="ts-schoen"/>`;
  const arm = (s) => `<path d="M${s * 9.5} -47L${s * 13} -29" class="ts-rand" stroke-width="7"/><path d="M${s * 9.5} -47L${s * 13} -29" class="ts-huid" stroke-width="4.6"/><path d="M${s * 9.5} -47L${s * 11.3} -38" class="ts-hemd" stroke-width="5.4"/>`;
  return `<ellipse cx="${r(px + 3)}" cy="${r(py + 1)}" rx="13" ry="4" class="ts-schaduw-vlak"/><g transform="translate(${r(px)} ${r(py)})">${been(-1)}${been(1)}${arm(-1)}${arm(1)}`
    + '<path d="M-9 -51Q0 -56 9 -51L8.5 -25H-8.500Z" class="ts-lijf"/><path d="M-5.5 -53L0 -44L5.5 -53" class="ts-das"/><circle cy="-61" r="7" class="ts-hoofd"/><path d="M-7 -61Q-7 -69.5 0 -69.500Q7 -69.5 7 -61Q3.5 -65.5 -7 -61Z" class="ts-haar"/><path d="M-2.5 -60.500v1M2.5 -60.500v1M-2.3 -57Q0 -55.4 2.3 -57" class="ts-gezicht"/></g>';
}
const merk = (x, y, goed) => `<circle cx="${x}" cy="${y}" r="7" class="${goed ? 'ts-goed' : 'ts-fout'}"/><path d="${goed ? `M${x - 3.4} ${y + 0.2}l2.5 2.700l4.5 -5.4` : `M${x - 2.8} ${y - 2.8}l5.6 5.600m0 -5.600l-5.6 5.6`}" class="ts-merk"/>`;

/** The place where it snaps, enlarged: the three strands go one after the other. */
function loep(w) {
  const zicht = 1 - deel(w, 1.02, 1.15); if (!zicht) return '';
  const [cx, cy, R] = [104, 38, 28]; const [bx, by] = pt([BREUK, 0, HOOG]); let uit = '';
  [-1, 1, 0].forEach((k, nr) => {
    const g = glad(deel(w, [0.12, 0.4, 0.7][nr], [0.3, 0.58, 0.82][nr])); const y = cy + k * 8.6; const dik = 9.6 - 2.2 * glad(deel(w, 0, [0.12, 0.4, 0.7][nr])) * (1 - g);
    for (const s of g ? [-1, 1] : [0]) {
      if (!s) { uit += touwStuk([[cx - 34, y], [cx + 34, y]], dik, 'a', { slag: -1, spoed: 1.5 }); continue; }
      const x = cx + s * (1 + 15 * g); const buig = k * 5 * g; const p = [[cx + s * 34, y], [cx + s * 26, y], [(cx + s * 26 + x) / 2, y + buig * 0.3], [x, y + buig]];
      uit += [-2, -1, 0, 1, 2].map((v) => `<path d="M${r(x + s)} ${r(y + buig + v * 1.7)}q${r(-s * 4)} ${r(v * 0.5)} ${r(-s * (6 + ((v + 3) % 3) * 2))} ${r(v * 1.5 + buig * 0.3)}" class="tw-vezel"/>`).join('') + touwStuk(p, dik, 'a', { slag: -1, spoed: 1.5 });
    }
  });
  return `<g opacity="${r(zicht)}"><path d="M${r(cx - 17)} ${r(cy + 22)}L${r(bx)} ${r(by - 4)}" class="tw-wijs"/><circle cx="${r(bx)}" cy="${r(by)}" r="5.5" class="ts-loep-klein"/><clipPath id="ts-loep"><circle cx="${cx}" cy="${cy}" r="${R}"/></clipPath><circle cx="${cx}" cy="${cy}" r="${R}" class="ts-loep"/><g clip-path="url(#ts-loep)">${uit}</g><circle cx="${cx}" cy="${cy}" r="${R}" class="ts-loep-rand"/></g>`;
}
const woord = (x, y, t, klasse, anker = 'middle', maat = 11) => `<text x="${r(x)}" y="${r(y)}" class="tekst ${klasse}" font-size="${maat}" text-anchor="${anker}">${t}</text>`;

const HEEN = [0.82, 1.62];                     // on the stappenbalk: the long part on its way past the post
/** The drawing at place w on the stappenbalk (0 = step 1 done ... 3 = step 4 done). */
export function tekening(w) {
  const los = w > HEEN[0]; const u = deel(w, ...HEEN) ** 1.6; const val = deel(w, 1.7, 2.75) ** 2;
  const lang = u < 1 ? terug(AB, LANG, u, 1) : valt(val);
  // the short part does the same to its own side, and then hangs from the post
  const uk = deel(w, HEEN[0], 1.2) ** 1.3; const hangt = glad(deel(w, 1.2, 1.7));
  const kort = terug(0, BREUK - 0.04, uk, -1).map(([x, d], i, al) => meng([x, d, HOOG], [-0.17, 0.05, HOOG - (0.46 * i) / (al.length - 1)], hangt));

  let uit = `<rect width="${W}" height="${H}" class="ts-lucht"/><path d="M0 72Q90 66 180 71T${W} 69V${H}H0Z" class="ts-gras"/>`;
  uit += `<path d="${lijn([[-1.6, -0.8, 0], [0, -0.34, 0], [AB, -0.34, 0], [AB + 4, -1.25, 0], [AB + 4, 1.25, 0], [AB, 0.34, 0], [0, 0.34, 0], [-1.6, 0.8, 0]])}Z" class="ts-gevaar"/>`;
  uit += los ? schaduw(lang) + schaduw(kort) : schaduw([[0, 0, 0], [AB, 0, 0]]);
  uit += scout([AB + 2, 0], true);
  uit += paal(0) + paal(AB);
  // the free end leaves a few stripes behind
  const vaart = deel(u, 0.02, 0.15) * (1 - deel(u, 0.85, 1));
  if (vaart > 0) { const [ex, ey] = pt(lang.at(-1)); uit += `<path d="${[-5, 0, 5].map((dy, i) => `M${r(ex - 12 - 4 * i)} ${r(ey + dy)}h${r(-(16 + 6 * ((i + 1) % 2)) * vaart)}`).join('')}" class="ts-vaart" opacity="${r(vaart)}"/>`; }
  uit += los ? touw(kort, 'eind') + touw(lang, 'eind') : touw([[0, 0, HOOG], [AB / 2, 0, HOOG], [AB, 0, HOOG]]);
  uit += vast(0) + vast(AB);

  // how tight it is: both posts pull
  const span = 1 - deel(w, 0.7, 0.82); const [mx, my] = pt([AB / 2 + 0.35, 0, HOOG]);
  if (span) uit += `<g opacity="${r(span)}">${pijl([mx - 5, my + 13], [mx - 34, my + 13])}${pijl([mx + 5, my + 13], [mx + 34, my + 13])}</g>`;
  if (vaart > 0) { const [ax, ay] = pt([1.1, 0, HOOG]); uit += `<g opacity="${r(vaart)}">${pijl([ax, ay - 13], [ax + 62, ay - 13], 'rood')}</g>`; }
  uit += loep(w);

  // where not to stand, and where to stand
  const [fx, fy] = pt([AB + 2, 0, 0]); uit += merk(fx + 21, fy - 50, false) + woord(W - 6, 20, 'gevaar: in de lijn van het touw', 'rood-tekst', 'end') + `<path d="M${fx} 25V48" class="tw-wijs rood"/>`;
  uit += scout([1.75, 4.3]); const [gx, gy] = pt([1.75, 4.3, 0]); uit += merk(gx + 22, gy - 50, true) + woord(gx + 34, gy - 46, 'ruim ernaast', 'ts-goed-tekst', 'start');
  if (los) uit += woord(W - 6, H - 7, 'vertraagd', 'stil', 'end', 9.5);
  return uit;
}

export default function terugslag() {
  return speler({ stappen: STAPPEN, teksten: TEKST, tekening, viewBox: VIEW, label: 'De terugslag van een gespannen touw', tempo: 3000 });
}
