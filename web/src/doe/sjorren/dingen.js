// What a sjorring needs besides poles and one rope: the wedges of the steigersjorring, the woelhout of the woelsjorring
// and the bit of twine that ties it down. Also used for the drawings (scripts/sjorstanden.mjs). Lengths are in rope
// diameters, y up, z towards you.
const { PI, cos, sin } = Math;
const meng = (a, b, f) => a + (b - a) * f;
const reeks = (a, b, n, f) => Array.from({ length: n + 1 }, (_, i) => f(meng(a, b, i / n), i / n));

/** The wedge: how wide, how thick at the top and at the tip, how long; its flat side lies against the rope. */
export const WIG = { breed: 2, dik: [2.1, 0.5], lang: 13 };
/** The corners of the wedge with its tip at height y, in front (kant 1) or behind (-1): the four at the top, the four at the tip. */
export const wigHoeken = (y, kant, voor = 2.55) => [[WIG.lang, WIG.dik[0]], [0, WIG.dik[1]]].map(([h, d]) => [[-1, 0], [1, 0], [1, 1], [-1, 1]].map(([x, z]) => [(x * WIG.breed) / 2, y + h, kant * (voor - z * d)]));

/** The twine that ties the woelhout to the opsluitrib: two turns round both, at x. */
function bindsel(palen, stokY, r) {
  const rib = palen.at(-1); const [laag, hoog] = [rib.p[1] - rib.r - 0.4, stokY + r + 0.4]; const x = 5.4;
  const om = (g, t) => { const b = meng(rib.r + 0.4, r + 0.4, (1 - cos(g)) / 2); const m = (laag + hoog) / 2; return [x - 1 + 2 * t, m - ((hoog - laag) / 2) * cos(g), b * sin(g) * 1.02]; };
  return [...reeks(3.2, 0, 8, (s) => { const q = om(PI * 0.62, 0); return [q[0] - 0.55 * s, q[1] + 0.25 * s, q[2] + 0.35 * s]; }), ...reeks(PI * 0.62, PI * 6.4, 150, om).slice(1), ...reeks(0.4, 3.2, 7, (s) => { const q = om(PI * 6.4, 1); return [q[0] + 0.55 * s, q[1] - 0.2 * s, q[2] + 0.35 * s]; })];
}

/** Everything of sjorring `naam` as it lies at the end, for its drawing. */
export function dingenBij(naam, { palen, stok }) {
  if (naam === 'steigersjorring') {
    const [t, p] = wigHoeken(-3.4, 1); const vlakken = [[t[0], t[1], p[1], p[0]], [t[0], t[1], t[2], t[3]]];
    const [ta, pa] = wigHoeken(-3.4, -1);
    return { touwen: [], dingen: [], vormen: [{ laag: 0, vlakken: [[ta[0], ta[1], pa[1], pa[0]]] }, { laag: 2, vlakken }] };
  }
  if (naam === 'woelsjorring') { const y = stok.hoogte.at(-1); return { touwen: [bindsel(palen, y, stok.r)], vormen: [], dingen: [{ p: [0, y, 0], v: [1, 0, 0], r: stok.r, l: [-4, 12] }] }; }
  return { touwen: [], dingen: [], vormen: [] };
}
export { bindsel };
