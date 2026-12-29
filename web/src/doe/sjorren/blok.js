// The parts of a block: tap one in the drawing or its name, and it stands out, from the front and cut through; and see
// what a block with two or three sheaves looks like. The drawing is the one of ../../plaatjes/takels.js.
import { h } from '../../dom.js';
import { keuze } from '../knoppen.js';
import { s } from '../kompasdelen.js';
import { DELEN, blokBinnen } from '../../plaatjes/takels.js';
import '../vorm.css';
import './takel.css';

export default function blok() {
  let kies = 'schijf'; let n = 1;
  const svg = s('svg', { viewBox: '0 0 340 270', class: 'plaatje tk-svg tk-tik', role: 'img' }); const zin = h('p.kd-vraag', { 'aria-live': 'polite' });
  const namen = Object.entries(DELEN).map(([k, [naam]]) => [k, naam]);
  function toon() {
    svg.innerHTML = blokBinnen({ kies, n }); zin.replaceChildren(h('strong', `${DELEN[kies][0]}: `), DELEN[kies][1]);
    svg.setAttribute('aria-label', `Een blok met ${n} ${n === 1 ? 'schijf' : 'schijven'}, met het onderdeel ${DELEN[kies][0].toLowerCase()} uitgelicht`);
  }
  const chips = keuze(namen, kies, (v) => { kies = v; toon(); });
  svg.addEventListener('click', (e) => { const deel = e.target.closest('[data-deel]')?.dataset.deel; if (deel) chips[namen.findIndex(([k]) => k === deel)].click(); });
  toon();
  return h('div.tk',
    h('div.chips', { role: 'group', 'aria-label': 'Hoeveel schijven' }, keuze([[1, 'Enkel blok'], [2, 'Dubbelblok'], [3, 'Drieschijfsblok']], n, (v) => { n = v; toon(); })),
    h('div.tk-beeld', svg), zin, h('div.chips', { role: 'group', 'aria-label': 'Kies een onderdeel' }, chips));
}
