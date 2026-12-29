// A sjorring, step by step, in the player of the knots (../touw/knoop.js). The steps are in ./sjorvormen.js, how the rope
// lies in ./standen/, a file for each sjorring.
import { speler } from '../touw/knoop.js';
import { sjorring } from './sjorvormen.js';

/** The piece for DOE (./index.js): `standen` loads the file of this sjorring. */
export const leggen = (naam, standen) => ({ default: () => speler(sjorring(naam, standen)) });
