// The interactive pieces of sjorren en pionieren, merged into DOE in ../index.js. Same shape:
// { naam: { titel, laad, opties?, bekijk? } }.
// The bouwwerken are one piece (bouwwerk.js) with a different model (modellen.js) each, made by `bouw` in
// ./index-touwbanen.js; they are to look at, not exercises (`bekijk`).
import extra from './index-extra.js';
import touwbanen, { bouw } from './index-touwbanen.js';

/** A sjorring to watch step by step (./leggen.js); `standen` loads how its rope lies. */
const leg = (titel, naam, standen) => ({ titel, laad: async () => { const [m, s] = await Promise.all([import('./leggen.js'), standen()]); return m.leggen(naam, s.default); }, bekijk: true });

/** A takel to reeve and to hoist with (./takel.js), opened on the one of the blad. */
const takel = (titel, soort) => ({ titel, laad: async () => { const m = await import('./takel.js'); return { default: () => m.default(soort) }; } });

export default {
  'blok-delen': { titel: 'Tik een onderdeel aan', laad: () => import('./blok.js'), bekijk: true },
  'hijsmateriaal-bekijken': { titel: 'Bekijk het hijsmateriaal', laad: () => import('./hijsmateriaal.js'), bekijk: true },
  'blokken-keuren': { titel: 'Goedkeuren of afkeuren?', laad: () => import('./blokkeuren.js') },
  'mast-oprichten': { titel: 'Zet de mast overeind', laad: () => import('./oprichten.js'), bekijk: true },
  'takel-jol': takel('Hijs met een takel', 'dubbel'),
  'takel-derdehand': takel('Hijs met een takel', 'derdehand'),
  'takel-vierloper': takel('Hijs met een takel', 'vierloper'),
  'bouwwerk-driepoot': bouw('Bekijk de driepoot in 3D', 'driepoot'),
  'bouwwerk-bok': bouw('Bekijk de bok in 3D', 'bok'),
  'bouwwerk-poort': bouw('Bekijk de kamppoort in 3D', 'poort'),
  'bouwwerk-vlaggenmast': bouw('Bekijk de vlaggenmast in 3D', 'vlaggenmast'),
  'bouwwerk-ladder': bouw('Bekijk de ladder in 3D', 'ladder'),
  'bouwwerk-tafel': bouw('Bekijk de tafel met banken in 3D', 'tafel'),
  'bouwwerk-kampkeuken': bouw('Bekijk de kampkeuken in 3D', 'kampkeuken'),
  'bouwwerk-uitkijktoren': bouw('Bekijk de uitkijktoren in 3D', 'uitkijktoren'),
  'bouwwerk-apenbrug': bouw('Bekijk de apenbrug in 3D', 'apenbrug'),
  'bouwwerk-schragenbrug': bouw('Bekijk de schragenbrug in 3D', 'schragenbrug'),
  'bouwwerk-schommel': bouw('Bekijk de schommel in 3D', 'schommel'),
  'bouwwerk-familieschommel': bouw('Bekijk de familieschommel in 3D', 'familieschommel'),
  'bouwwerk-vlot': bouw('Bekijk het vlot in 3D', 'vlot'),
  'bouwwerk-mini': bouw('Bekijk een mini-pionierbouwwerk in 3D', 'mini'),
  'bouwwerk-eetshelter': bouw('Bekijk de eetshelter in 3D', 'eetshelter'),
  'bouwwerk-klimrek': bouw('Bekijk het klimrek in 3D', 'klimrek'),
  'bouwwerk-stormbaan': bouw('Bekijk de stormbaan in 3D', 'stormbaan'),
  'bouwwerk-kabelbaan': bouw('Bekijk de kabelbaan in 3D', 'kabelbaan'),
  'bouwwerk-reuzenrad': bouw('Bekijk het reuzenrad in 3D', 'reuzenrad'),
  'kruissjorring-leggen': leg('Leg een kruissjorring, stap voor stap', 'kruissjorring', () => import('./standen/kruissjorring.js')),
  'vorksjorring-leggen': leg('Leg een vorksjorring, stap voor stap', 'vorksjorring', () => import('./standen/vorksjorring.js')),
  'achtsjorring-leggen': leg('Leg een achtsjorring, stap voor stap', 'achtsjorring', () => import('./standen/achtsjorring.js')),
  'diagonaalsjorring-leggen': leg('Leg een diagonaalsjorring, stap voor stap', 'diagonaalsjorring', () => import('./standen/diagonaalsjorring.js')),
  'halve-kruissjorring-leggen': leg('Leg een halve kruissjorring, stap voor stap', 'halve-kruissjorring', () => import('./standen/halve-kruissjorring.js')),
  'woelen-leggen': leg('Woelen, slag voor slag', 'woelen', () => import('./standen/kruissjorring.js')),
  'steigersjorring-leggen': leg('Leg een steigersjorring, stap voor stap', 'steigersjorring', () => import('./standen/steigersjorring.js')),
  'japanse-kruissjorring-leggen': leg('Leg een Japanse kruissjorring, stap voor stap', 'japanse-kruissjorring', () => import('./standen/japanse-kruissjorring.js')),
  'filipijnse-diagonaalsjorring-leggen': leg('Leg een Filipijnse diagonaalsjorring, stap voor stap', 'filipijnse-diagonaalsjorring', () => import('./standen/filipijnse-diagonaalsjorring.js')),
  'polypedestrasjorring-leggen': leg('Leg een polypedestrasjorring, stap voor stap', 'polypedestrasjorring', () => import('./standen/polypedestrasjorring.js')),
  'slingersjorring-leggen': leg('Leg een slingersjorring, stap voor stap', 'slingersjorring', () => import('./standen/slingersjorring.js')),
  'woelsjorring-leggen': leg('Leg een woelsjorring, stap voor stap', 'woelsjorring', () => import('./standen/woelsjorring.js')),
  'rondsjorring-leggen': leg('Leg een rondsjorring, stap voor stap', 'rondsjorring', () => import('./standen/rondsjorring.js')),
  ...touwbanen,
  ...extra,
};
