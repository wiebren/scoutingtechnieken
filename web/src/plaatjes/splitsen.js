// The drawings of the splitsen and takelingen, for ./touw.js (knoop()). The shapes come from the animations, see
// scripts/splitsstanden.mjs.
import STANDEN from './splitsstanden.js';

const strengen = (naam) => STANDEN[naam].map((st) => ({ ...st, streng: true, ...(st.soort === 'garen' ? { effen: true } : { slag: -1, spoed: 1.5 }) }));

export default {
  // Eindsplits: the strands unlaid, laid in a kruisknoop, pulled tight, tucked back into the rope against the lay.
  'touw-eindsplits': {
    w: 460, h: 264, titel: 'Eindsplits in vier stappen: draai de strengen uit elkaar, leg ze in een kruisknoop, trek die strak, en steek de strengen terug in het touw, tegen de slag in. Knip de eindjes af.',
    strengen: strengen('eindsplits'),
    labels: [[76, '1 uitdraaien'], [204, '2 kruisknoop'], [326, '3 aantrekken'], [412, '4 terugsteken']].map(([x, t]) => ({ t, x, y: 254 })),
  },
  // Oogsplits: the strands of the end tucked into the standing part, once and all the way.
  'touw-oogsplits': {
    w: 300, h: 316, titel: 'Oogsplits: een vaste lus in het eind van het touw. Eerst gaat elke streng onder een streng van het staande part door, daarna over en onder verder.',
    strengen: strengen('oogsplits'),
    labels: [{ t: 'oog', x: 261, y: 117 }, { t: 'staand part', x: 44, y: 82, naar: [44, 102] }, { t: '1 elke streng onder een andere door', x: 150, y: 206 }, { t: '2 daarna over en onder verder', x: 150, y: 308 }],
  },
  // Korte splits: 1, the strands of both ends pushed into each other, a seizing round one side; 2, done.
  'touw-korte-splits': {
    w: 320, h: 206, titel: 'Korte splits: de strengen van twee touwen om en om in elkaar geschoven, en daarna in het andere touw gestoken. De splits wordt dikker dan het touw.',
    strengen: strengen('korte-splits'),
    labels: [{ t: 'vliegertouw', x: 262, y: 14, naar: [212, 34] }, { t: '1 strengen om en om in elkaar', x: 160, y: 108 }, { t: '2 ingestoken: de splits is dikker', x: 160, y: 198 }],
  },
  // Takeling: the twine led through the loop, and done.
  'touw-takeling': {
    w: 320, h: 292, titel: 'Takeling: garen strak om het eind van een touw gewikkeld, over een lus heen. Het lange eind gaat door de lus. Daarna trek je aan het korte eindje en knip je de eindjes af.',
    strengen: strengen('takeling'),
    labels: [{ t: 'lus', x: 112, y: 132, naar: [147, 76] }, { t: 'wikkeling', x: 196, y: 24, naar: [196, 48] }, { t: 'kort eindje', x: 284, y: 44, naar: [272, 66] }, { t: 'lang eind', x: 96, y: 24, naar: [136, 22], anker: 'end' },
      { t: '1 door de lus', x: 160, y: 190 }, { t: '2 aangetrokken en afgeknipt', x: 160, y: 284 }],
  },
  // Zeilmakerstakeling: the same wrapping, with the twine also laid over it along the grooves between the strands.
  'touw-zeilmakerstakeling': {
    w: 300, h: 160, titel: 'Genaaide takeling: een takeling waarbij het garen ook over de wikkeling heen in de groeven tussen de strengen ligt.',
    strengen: strengen('zeilmakerstakeling'),
    labels: [{ t: 'garen in de groef', x: 90, y: 26, naar: [179, 95] }, { t: 'wikkeling', x: 236, y: 26, naar: [204, 52] }],
  },
};
