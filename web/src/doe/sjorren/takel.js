// A takel to work with: hoist a load (pull the haalkant in the drawing, or the slider) and see how much rope comes in,
// how far the load goes up and how hard you pull; or watch the rope go through the blocks, sheave after sheave. The
// drawing is the one of ../../plaatjes/takels.js.
import { h } from '../../dom.js';
import { actie, acties, keuze, zetActie } from '../knoppen.js';
import { stappenBalk } from '../stappen.js';
import { s } from '../kompasdelen.js';
import { METER, TAKELS, haalX, midden, scheerPunten, takelBinnen } from '../../plaatjes/takels.js';
import '../vorm.css';
import './takel.css';

const klem = (x, a, b) => Math.min(b, Math.max(a, x));
const nl = (x, n = 1) => x.toFixed(n).replace('.', ',').replace(/,0$/, '');
const VAST_BOVEN = 'Zet het hondsend vast aan het hondsvot van het bovenste blok.';
const SCHEER = {
  enkel: [['Vast', 'Maak het touw vast aan de last.'], ['Schijf', 'Haal het touw over de schijf van het blok. Het eind dat omlaag komt, is de haalkant.']],
  klaploper: [['Vast', 'Zet het hondsend vast aan het ophangpunt.'], ['Schijf', 'Haal het touw om de schijf van het losse blok aan de last, en weer omhoog. Je trekt omhoog aan de haalkant.']],
  dubbel: [['Vast', VAST_BOVEN], ['Onder', 'Haal het touw omlaag, om de schijf van het onderste blok.'], ['Boven', 'Haal het omhoog, over de schijf van het bovenste blok. Het eind dat omlaag komt, is de haalkant.']],
  derdehand: [['Vast', 'Zet het hondsend vast aan het hondsvot van het onderste blok.'], ['Boven 1', 'Haal het touw omhoog, over de eerste schijf van het bovenste blok.'], ['Onder', 'Haal het omlaag, om de schijf van het onderste blok.'],
    ['Boven 2', 'Haal het weer omhoog, over de tweede schijf. Het eind dat omlaag komt, is de haalkant.']],
  vierloper: [['Vast', VAST_BOVEN], ['Onder 1', 'Haal het touw omlaag, om de eerste schijf van het onderste blok.'], ['Boven 1', 'Haal het omhoog, over de eerste schijf van het bovenste blok.'],
    ['Onder 2', 'Haal het omlaag, om de tweede schijf van het onderste blok.'], ['Boven 2', 'Haal het omhoog, over de tweede schijf van het bovenste blok. Het eind dat omlaag komt, is de haalkant.']],
};
const DEEL = { 1: 'evenveel als de last', 2: 'de helft', 3: 'een derde', 4: 'een kwart' };

export default function takel(begin = 'dubbel') {
  let soort = begin; let doen = 'hijs'; let hijs = 0; let kg = 60; let w = 0; let speel = 0; let balk = null;
  const svg = s('svg', { viewBox: '0 0 360 312', class: 'plaatje tk-svg', role: 'img' });
  const strook = h('div.tk-strook', { 'aria-hidden': 'true' });
  const zin = h('p.kd-vraag', { 'aria-live': 'polite' });

  // hoisting
  const touwUit = h('output'); const lastUit = h('output');
  const touwIn = h('input.doe-schuif', { type: 'range', min: '0', max: '100', step: '1', oninput: () => { hijs = Number(touwIn.value) / 100; toon(); } });
  const lastIn = h('input.doe-schuif', { type: 'range', min: '12', max: '120', step: '12', value: String(kg), oninput: () => { kg = Number(lastIn.value); toon(); } });
  const hijsDeel = h('div.tk-deel', h('label.doe-label', h('span', 'Haal touw binnen: ', touwUit), touwIn), h('label.doe-label', h('span', 'Last: ', lastUit), lastIn),
    h('p.doe-stil', 'Trek aan het touw in de tekening, of gebruik de schuif. In het echt trek je iets meer: elke schijf geeft wrijving.'));
  // reeving
  const balkPlek = h('div'); const speelKnop = actie('Speel af', 'start', () => (speel ? stop() : speelAf()), { hoofd: true, klein: true });
  const scheerDeel = h('div.tk-deel', { hidden: true }, balkPlek, acties(speelKnop));

  function toon() {
    const { n, klap } = TAKELS[soort]; const x0 = midden(soort);
    if (doen === 'hijs') {
      svg.innerHTML = takelBinnen(soort, { x0, hijs, kg, kracht: true, nummers: true });
      touwUit.textContent = `${nl(hijs * n)} m`; lastUit.textContent = `${kg} kg`; touwIn.value = String(Math.round(hijs * 100));
      touwIn.setAttribute('aria-valuetext', `${nl(hijs * n)} meter touw, last ${nl(hijs)} meter omhoog`);
      const over = klap ? 'Je trekt omhoog, dus de haalkant draagt mee. ' : '';
      zin.textContent = `${n} ${n === 1 ? 'touwpart draagt' : 'touwparten dragen'} de last: je trekt ${DEEL[n]}, ${nl(kg / n)} kg. ${over}Voor 1 meter hijsen haal je ${n} meter touw binnen.`;
      svg.setAttribute('aria-label', `${TAKELS[soort].naam} met een last van ${kg} kg, ${nl(hijs)} meter opgehesen`);
    } else {
      const punten = scheerPunten(soort); const i = Math.min(punten.length - 2, Math.floor(w)); const f = w - i;
      // step 1 is the fixed end; from there on, one sheave per step
      const tot = i >= punten.length - 2 && f >= 1 ? Infinity : punten[i + 1] + ((punten[i + 2] ?? punten[i + 1]) - punten[i + 1]) * f;
      const stap = SCHEER[soort][Math.min(SCHEER[soort].length - 1, Math.ceil(w - 0.001))][1];
      svg.innerHTML = takelBinnen(soort, { x0, tot: w >= punten.length - 2 ? Infinity : tot, nummers: false });
      if (zin.textContent !== stap) { zin.textContent = stap; svg.setAttribute('aria-label', stap); }
    }
  }
  function stop() { if (speel) cancelAnimationFrame(speel); speel = 0; zetActie(speelKnop, 'Speel af', 'start'); }
  function zetW(v) { w = klem(v, 0, SCHEER[soort].length - 1); balk.zet(w); toon(); }
  function speelAf() {
    const eind = SCHEER[soort].length - 1;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { zetW(w >= eind ? 0 : Math.floor(w + 0.001) + 1); return; }
    if (w >= eind) w = 0;
    let vorige = null; zetActie(speelKnop, 'Stop', 'stop');
    const tik = (nu) => {
      if (!svg.isConnected) { speel = 0; return; }
      if (vorige != null) zetW(w + (nu - vorige) / 2200);
      vorige = nu;
      if (w < eind) speel = requestAnimationFrame(tik); else stop();
    };
    speel = requestAnimationFrame(tik);
  }
  function opnieuw() {
    stop(); hijs = 0; w = 0;
    balk = stappenBalk({ stappen: SCHEER[soort].map(([naam]) => naam), vloeiend: true, label: 'Inscheren', zet: (v) => { stop(); w = v; toon(); } });
    balkPlek.replaceChildren(balk.el);
    hijsDeel.hidden = doen !== 'hijs'; scheerDeel.hidden = doen === 'hijs'; strook.hidden = doen !== 'hijs'; strook.style.left = `${(haalX(soort) / 360) * 100}%`;
    toon();
  }

  // pull the haalkant: a strip over it that you drag the way the rope goes; as much rope as you pull comes in. It lies
  // over the drawing, not in it: the drawing is made anew all the time, and the rest of it must let the page scroll.
  let greep = null;
  strook.addEventListener('pointerdown', (e) => { if (e.button !== 0) return; greep = { y: e.clientY, hijs }; strook.setPointerCapture(e.pointerId); });
  strook.addEventListener('pointermove', (e) => {
    if (!greep) return;
    const { n, klap } = TAKELS[soort]; const maat = 360 / svg.getBoundingClientRect().width;
    hijs = klem(greep.hijs + ((klap ? -1 : 1) * (e.clientY - greep.y) * maat) / (METER * n), 0, 1); toon();
  });
  for (const ev of ['pointerup', 'pointercancel']) strook.addEventListener(ev, () => { greep = null; });

  const chips = keuze(Object.entries(TAKELS).map(([k, t]) => [k, t.naam]), soort, (v) => { soort = v; opnieuw(); });
  const el = h('div.tk',
    h('div.chips', { role: 'group', 'aria-label': 'Kies de takel' }, chips),
    h('div.chips', { role: 'group', 'aria-label': 'Kies wat je doet' }, keuze([['hijs', 'Hijsen'], ['scheer', 'Inscheren']], doen, (v) => { doen = v; opnieuw(); })),
    h('div.tk-beeld', svg, strook), zin, hijsDeel, scheerDeel);
  el.kies = (naam) => chips[Object.keys(TAKELS).indexOf(naam)]?.click();      // a picture on the card chooses too
  opnieuw();
  return el;
}
