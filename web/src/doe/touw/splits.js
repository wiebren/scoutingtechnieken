// The splitsen and takelingen, step by step, in the player of the knots (./knoop.js): the three strands of the rope
// and the twine each have their own shape, from ./splitsvormen.js and ./takelvormen.js.
import { speler } from './knoop.js';
import { SPLITSEN } from './splitsvormen.js';
import { TAKELINGEN } from './takelvormen.js';

export default function maak({ splits }) { return speler(SPLITSEN[splits] ?? TAKELINGEN[splits]); }
