// Laying a knot in 3D, step by step: the rope as you hold it, also where you work in the middle of it. The steps are in
// ./knoopvormen.js, the shape of the rope is worked out by ./knooplegger.js and drawn by ./knoop3d.js (three.js).
// Drag the picture to look at the knot from the side.
import { h } from '../../dom.js';
import { actie, acties, keuze, zetActie } from '../knoppen.js';
import { stappenBalk } from '../stappen.js';
import { leg } from './knooplegger.js';
import { KNOPEN } from './knoopvormen.js';
import '../vorm.css';
import '../../plaatjes/touw.css';
import './touw.css';

const PER_TEL = 26;             // shapes per second when it plays
const RUST = 650;               // and a moment of rest after each step, in ms
const klem = (x, a, b) => Math.min(b, Math.max(a, x));

/** `knoop`: the name of a knot, or [[naam, tekst], ...] when it can be made in more than one way: a chip for each. */
export default function maak({ knoop }) {
  if (typeof knoop === 'string') return speler(knoop);
  const vak = h('div', speler(knoop[0][0]));
  const chips = keuze(knoop, knoop[0][0], (naam) => vak.replaceChildren(speler(naam)));
  const el = h('div.tg', h('div.chips', { role: 'group', 'aria-label': 'Kies hoe je hem maakt' }, chips), vak);
  // a picture on the card chooses too (`stand` in `soorten`)
  el.kies = (naam) => { const chip = chips[knoop.findIndex(([n]) => n === naam)]; if (chip?.getAttribute('aria-pressed') === 'false') chip.click(); };
  return el;
}

/** `naam`: a knot of ./knoopvormen.js, or such an object itself; one with its own `leg` works out its own shapes. */
export function speler(naam) {
  const knoop = typeof naam === 'string' ? KNOPEN[naam] : naam;
  const stappen = ['Begin', ...knoop.stappen.map((s) => s.naam)]; const teksten = [knoop.begin, ...knoop.stappen.map((s) => s.tekst)];
  const eind = stappen.length - 1;
  const werk = (knoop.leg ?? leg)(knoop); const gelegd = werk.next().value;
  let w = 0; let speel = 0; let gezegd = ''; let beeld = null; let weg = false; let klaar = false; let gezien = false;

  const doek = h('div.kn-beeld', { role: 'img', style: `aspect-ratio: ${knoop.kader[2]} / ${knoop.kader[3]}` });
  const stap = h('p.kd-vraag', { 'aria-live': 'polite' });
  const balk = stappenBalk({ stappen, vloeiend: true, label: knoop.label, zet: (v) => { stop(); zet(v); } });
  const knop = actie('Speel af', 'start', () => (speel ? stop() : speelAf()), { hoofd: true, klein: true });
  const grens = [0, ...gelegd.grens];
  const plek = () => { const i = Math.min(eind - 1, Math.floor(w)); return grens[i] + (w - i) * (grens[i + 1] - grens[i]); };

  function zet(v) {
    w = klem(v, 0, eind); balk.zet(w); beeld?.teken(plek());
    const tekst = teksten[Math.min(eind, Math.ceil(w - 0.001))];
    if (tekst !== gezegd) { stap.textContent = tekst; doek.setAttribute('aria-label', tekst); gezegd = tekst; }
  }
  function stop() { if (speel) cancelAnimationFrame(speel); speel = 0; zetActie(knop, 'Speel af', 'start'); }
  function speelAf() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { zet(w >= eind ? 0 : Math.floor(w + 0.001) + 1); return; }   // no movement: the next step
    if (w >= eind) zet(0);
    let vorige = null; let rust = 0; zetActie(knop, 'Stop', 'stop');
    const tik = (nu) => {
      if (!doek.isConnected) { speel = 0; return; }
      const dt = vorige == null ? 0 : Math.min(60, nu - vorige); vorige = nu;
      if (rust > 0) rust -= dt;
      else {
        const i = Math.min(eind - 1, Math.floor(w + 1e-6)); const v = w + (dt * PER_TEL) / 1000 / (grens[i + 1] - grens[i]);
        // wait at a shape that has not been worked out yet
        if (klaar || grens[i] + (v - i) * (grens[i + 1] - grens[i]) < gelegd.beelden.length - 1) { if (v >= i + 1) { zet(i + 1); rust = RUST; } else zet(v); }
      }
      if (w < eind) speel = requestAnimationFrame(tik); else stop();
    };
    speel = requestAnimationFrame(tik);
  }

  // drag: look round the knot; it turns back when you let go
  let greep = null; let kijk = [0, 0];
  const draai = (a, b) => { kijk = [a, b]; beeld?.draai(a, b); };
  doek.addEventListener('pointerdown', (e) => { greep = [e.clientX, e.clientY]; try { doek.setPointerCapture(e.pointerId); } catch { /* the pointer is already gone */ } });
  doek.addEventListener('pointermove', (e) => { if (greep) draai(klem((greep[0] - e.clientX) / 130, -1.2, 1.2), klem((e.clientY - greep[1]) / 130, -0.9, 0.9)); });
  const los = () => {
    if (!greep) return; greep = null;
    const terug = () => { if (greep || !beeld) return; const [a, b] = kijk; if (Math.hypot(a, b) < 0.01) { draai(0, 0); return; } draai(a * 0.82, b * 0.82); requestAnimationFrame(terug); };
    requestAnimationFrame(terug);
  };
  doek.addEventListener('pointerup', los); doek.addEventListener('pointercancel', los);

  /** Work out the shapes a few ms at a time, so the page stays quick. */
  function reken() {
    if (weg) return;
    const t = performance.now(); const had = gelegd.beelden.length - 1;
    while (!klaar && performance.now() - t < 10) klaar = werk.next().done;
    if (plek() >= had) beeld?.teken(plek());
    if (!klaar) setTimeout(reken, 0);
  }
  reken();

  // the 3D part lets go of the GPU when the page is gone or hidden, and comes back when it is shown again
  let maakBeeld = null; let slaap = 0; const t0 = Date.now();
  function bouw() {
    if (beeld || weg || !maakBeeld) return;
    try { beeld = maakBeeld({ knoop, gelegd }); } catch { geen3d(); return; }
    doek.replaceChildren(beeld.el); beeld.start(); beeld.teken(plek());
  }
  function rust() { beeld?.weg(); beeld = null; }
  function geen3d() { maakBeeld = null; doek.replaceChildren(h('p.doe-uitleg', 'Je browser kan hier geen 3D laten zien. De stappen kun je hieronder wel lezen.')); }
  import('./knoop3d.js').then((m) => { maakBeeld = m.knoopBeeld; bouw(); }).catch(() => { if (!weg) geen3d(); });
  const zicht = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) bouw(); }); zicht.observe(doek);
  const wacht = setInterval(() => {
    if (doek.isConnected) {
      gezien = true; slaap = doek.offsetParent === null ? slaap + 1 : 0;
      if (slaap >= 2) { stop(); rust(); }
      return;
    }
    if (!gezien && Date.now() - t0 < 10000) return;
    clearInterval(wacht); weg = true; zicht.disconnect(); stop(); rust();
  }, 1000);

  zet(0);
  return h('div.tg', doek, h('div.kd-tekst', stap, h('div.doe-label', h('span', 'Stap voor stap'), balk.el), acties(knop)),
    h('p.doe-uitleg', `Sleep over het plaatje om ${knoop.wat ?? 'de knoop'} van opzij te bekijken.`));
}
