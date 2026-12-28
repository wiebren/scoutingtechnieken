// Touwslaan, step by step (./speler.js): bundles of yarn between the hooks, turned into strands, and the strands laid
// round each other behind the klos while it slides to the draaier. The drawing at each point is touwslaanStand() in
// ../../plaatjes/touw.js, which also makes the drawing touw-touwslaan.
import { touwslaanStand } from '../../plaatjes/touw.js';
import { speler } from './speler.js';

const STAPPEN = ['Spannen', 'Draaien', 'Klos schuiven'];
const TEKST = [
  'Stap 1: span drie bundels garen tussen de haken van de draaier en de enkele haak. De klos met de drie groeven zit ertussen.',
  'Stap 2: draai de haken rond. Elke bundel wordt een strak gedraaide streng.',
  'Stap 3: schuif de klos langzaam naar de draaier toe. Erachter draaien de strengen om elkaar heen, de andere kant op: dat is het touw.',
];

export default function touwslaan() {
  return speler({ stappen: STAPPEN, teksten: TEKST, tekening: touwslaanStand, viewBox: '0 0 320 172', label: 'Touw slaan', tempo: 5200 });
}
