// The hijsmateriaal, one thing at a time: open the klapblok and lay the rope in it, take the pen out of a sluiting, pull
// the chain, lay a muizing. The drawings are those of ../../plaatjes/takels.js.
import { h } from '../../dom.js';
import { keuze } from '../knoppen.js';
import { s } from '../kompasdelen.js';
import { DINGEN } from '../../plaatjes/takels.js';
import '../vorm.css';
import './takel.css';

const SCHROEF = 'Draai de pen er na het sluiten weer helemaal in, met de schroefdraad naar beneden.';
const UITLEG = {
  handtakel: 'Een kant-en-klare takel. Trek je aan de lange ketting, dan draait die rond en gaat de haak langzaam omhoog.',
  klapblok: 'De wang klapt open. Zo leg je het touw er halverwege in, zonder het eind erdoor te halen. Klap hem altijd weer dicht voor je trekt.',
  voetblok: 'Zit onderaan een mast of paal. Het touw komt naar beneden, gaat om de hoek, en jij trekt langs de grond.',
  hondsvot: 'Het extra oog van een blok. Hier maak je het vaste eind van het touw vast.',
  jijnblok: 'Een zwaar blok met drie schijven naast elkaar. Twee ervan geven zes touwparten.',
  harp: `Een bolle beugel: er passen meer touwen of een band in. ${SCHROEF}`,
  dsluiting: `Een rechte beugel, voor twee dingen in één rechte lijn. ${SCHROEF}`,
  hijsband: 'Een sterke, platte band. Op het label staat de werklast (WLL). Is er geen label meer, dan gebruik je hem niet.',
  muizing: 'Vijf slagen dun touw van de rug van de haak naar de punt, dan een paar slagen eromheen, en afknopen. De strop kan er niet meer uit schieten.',
};

export default function hijsmateriaal() {
  let kies = 'klapblok'; let f = 0;
  const svg = s('svg', { viewBox: '-46 -12 176 144', class: 'plaatje tk-svg tk-klein', role: 'img' }); const zin = h('p.kd-vraag', { 'aria-live': 'polite' });
  const naam = h('span'); const schuif = h('input.doe-schuif', { type: 'range', min: '0', max: '100', step: '1', value: '0', oninput: () => { f = Number(schuif.value) / 100; teken(); } }); const rij = h('label.doe-label', naam, schuif);
  function teken() { svg.innerHTML = DINGEN[kies].teken(f); }
  function zet(v) {
    kies = v; f = 0; schuif.value = '0'; const d = DINGEN[kies]; rij.hidden = !d.schuif; rij.style.display = d.schuif ? '' : 'none'; naam.textContent = d.schuif ?? '';
    zin.textContent = UITLEG[kies]; svg.setAttribute('aria-label', `${d.naam}. ${UITLEG[kies]}`); teken();
  }
  zet(kies);
  const namen = Object.entries(DINGEN).map(([k, d]) => [k, d.naam]); const chips = keuze(namen, kies, zet);
  const el = h('div.tk', h('div.chips', { role: 'group', 'aria-label': 'Kies wat je bekijkt' }, chips), h('div.tk-beeld', svg), zin, rij);
  // a picture on the card chooses too (`stand` in `soorten`)
  el.kies = (naam) => chips[namen.findIndex(([k]) => k === naam)]?.click();
  return el;
}
