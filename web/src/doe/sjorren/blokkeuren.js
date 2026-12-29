// Good, or reject? for blocks, with the quiz of the materiaalkeuring (../vuur/veiligkeuren.js); the sheave turns, or jams.
import { keurBlok } from '../../plaatjes/takels.js';
import { keuring } from '../vuur/veiligkeuren.js';
import './takel.css';

const ding = (soort, wat, goed, waarom) => [() => keurBlok(soort, { draai: true }), 'een blok', wat, goed, waarom];
const BLOKKEN = [
  ding('goed', 'een blok waarvan de schijf soepel draait', true, 'De schijf is heel en draait soepel, de haak is recht en het touw past in het spoor.'),
  ding('goed', 'een blok waarvan de schijf soepel draait', true, 'Niets mis mee: hele schijf, rechte haak, passend touw.'),
  ding('scheur', 'een blok met een scheur in de schijf', false, 'Een gescheurde schijf kan onder de last breken, en vreet je touw op. Afkeuren.'),
  ding('krom', 'een blok met een kromme haak', false, 'De haak is opengebogen: hij heeft al eens te veel kracht gehad. Afkeuren.'),
  ding('spoor', 'een blok met een uitgesleten spoor', false, 'Het spoor is scheef uitgesleten. Het touw loopt niet meer goed en slijt snel. Afkeuren.'),
  ding('nagel', 'een blok met een uitgesleten nagel', false, 'De nagel zit los in een te groot gat, dus de schijf slingert. Afkeuren.'),
  ding('dik', 'een blok met te dik touw', false, 'Het blok zelf is goed, maar dit touw past niet in het spoor en slijt snel. Zo gebruik je het niet: neem dunner touw of een groter blok.'),
  ding('stroef', 'een roestig blok waarvan de schijf hapert', false, 'De schijf loopt vast. Dan schuurt het touw. Zo niet gebruiken: maak hem schoon, een druppel olie bij de as, en kijk opnieuw.'),
];
export default () => keuring({ dingen: BLOKKEN, goedKnop: 'Goed: gebruiken', slot: 'Alles goed: jij mag de blokken nakijken.', vraag: (naam) => `Je krijgt ${naam}. Kijk goed. Gebruik je het zo, of niet?`,
  afKnop: 'Niet zo gebruiken', tekenDing: (wat, inhoud) => `<svg class="plaatje tk-keur" viewBox="-20 -8 140 144" role="img" aria-label="${wat}">${inhoud}</svg>` });
