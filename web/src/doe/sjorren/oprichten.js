// Raising a mast: a slider brings it up, and you see how hard you have to pull along the ground, over a hulpbok, or with a
// vierloper behind it. And the killicksteek, step by step. The drawing is in ../../plaatjes/takels.js.
import { h } from '../../dom.js';
import { keuze } from '../knoppen.js';
import { s } from '../kompasdelen.js';
import { speler } from '../touw/knoop.js';
import { oprichten } from '../../plaatjes/takels.js';
import '../vorm.css';
import './takel.css';

const MAST = 40;      // kg
const MANIER = { grond: 'Het touw loopt langs de grond. Aan het begin trek je de mast bijna alleen tegen zijn voet aan, en komt hij niet omhoog.',
  bok: 'Over de hulpbok trek je schuin omhoog. Dat scheelt het meest als de mast nog ligt. Is hij ver genoeg op, dan komt het touw vanzelf los van de bok.',
  takel: 'Met een vierloper achter de hulpbok trek je een kwart. Je haalt wel vier keer zoveel touw binnen.' };

function mast() {
  let manier = 'bok'; let f = 0;
  const svg = s('svg', { viewBox: '0 30 410 206', class: 'plaatje tk-svg', role: 'img' }); const zin = h('p.kd-vraag', { 'aria-live': 'polite' }); const trek = h('output'); const balk = h('span.tk-kracht'); const uitleg = h('p.doe-stil');
  const schuif = h('input.doe-schuif', { type: 'range', min: '0', max: '100', step: '1', value: '0', oninput: () => { f = Number(schuif.value) / 100; toon(); } });
  function toon() {
    const r = oprichten(manier, f); const kg = Math.round(r.trek * MAST); svg.innerHTML = r.beeld; trek.textContent = `${kg} kg`; balk.style.width = `${Math.min(100, (kg / 240) * 100)}%`;
    const tekst = f >= 0.99 ? 'De mast staat. Zet de tuien vast voor je iets loslaat.' : f > 0.75 ? 'Rustig nu: hij is bijna rechtop. Het tegenhoudtouw houdt hem tegen, zodat hij niet doorschiet.' : f > 0.02 ? 'Hoe verder hij omhoog is, hoe lichter het gaat.' : 'De mast ligt. Nu is het trekken het zwaarst.';
    if (tekst !== zin.textContent) { zin.textContent = tekst; svg.setAttribute('aria-label', tekst); } uitleg.textContent = MANIER[manier];
  }
  toon();
  return h('div.tk', h('div.chips', { role: 'group', 'aria-label': 'Kies hoe je trekt' }, keuze([['grond', 'Zonder hulpbok'], ['bok', 'Met hulpbok'], ['takel', 'Hulpbok en takel']], manier, (v) => { manier = v; toon(); })),
    h('div.tk-beeld', svg), zin, h('label.doe-label', 'Zet de mast overeind', schuif), h('div.doe-label', h('span', `Zo hard trek je bij een mast van ${MAST} kg: `, trek), h('span.tk-meter', balk)), uitleg);
}

export default function oprichtstuk() {
  const vak = h('div', mast());
  return h('div.tk', h('div.chips', { role: 'group', 'aria-label': 'Kies wat je bekijkt' }, keuze([['mast', 'Mast oprichten'], ['killick', 'Killicksteek leggen']], 'mast', (v) => vak.replaceChildren(v === 'mast' ? mast() : speler('killicksteek')))), vak);
}
