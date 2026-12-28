// A sjorring, step by step, in the player of the knots (../touw/knoop.js). The shapes are in ./sjorvormen.js.
import { speler } from '../touw/knoop.js';
import { SJORRINGEN } from './sjorvormen.js';

export default function sjorring({ sjorring: naam = 'kruissjorring' } = {}) { return speler(SJORRINGEN[naam]); }
