// The picture of a knot that is being laid (three.js, loaded only with knoop.js). A rope is a tube along a line of
// nodes, drawn flat: a dark edge, one colour, a light stripe and the thin lines of the strands, in the colours of the
// drawings (--tw-* in ../../plaatjes/touw.css). It is a real 3D tube, so what lies on top is on top, from any side.
// Lengths are in rope diameters, z towards you; a place on a rope is its distance from the working end.
import { DoubleSide,
  BoxGeometry, BufferAttribute, BufferGeometry, Color, CylinderGeometry, DynamicDrawUsage, CircleGeometry, Group, Mesh, MeshBasicMaterial, OrthographicCamera, Path, Scene,
  ShaderMaterial, SphereGeometry, Shape, ShapeGeometry, TorusGeometry, Vector3, WebGLRenderer, CatmullRomCurve3, TubeGeometry,
} from 'three';

const RING = 0.22;                  // distance between rings, in diameters
const ZIJ = 14;                     // sides of the tube
const SLAG = 2.1;                   // the lay: a strand goes round once in this many diameters

const VERTEX = `
attribute float langs; attribute float hoek; attribute float slag;
varying vec3 vN; varying float vS; varying float vH; varying float vL;
void main() { vN = normalize(normalMatrix * normal); vS = langs; vH = hoek; vL = langs + slag; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const FRAGMENT = `
uniform vec3 lijf; uniform vec3 rand; uniform vec3 kern; uniform float van; uniform float tot; uniform float touw; uniform float lijn; uniform float straal; uniform float draai;
varying vec3 vN; varying float vS; varying float vH; varying float vL;
void main() {
  vec3 n = normalize(vN);
  float buiten = length(n.xy);                                   // 0 in the middle of the rope, 1 at its edge
  float aa = fwidth(buiten);
  float glans = distance(n.xy, vec2(-0.16, 0.24));               // the light comes from the top left
  vec3 k = mix(lijf, kern, 1.0 - smoothstep(0.17, 0.17 + max(aa, 0.03), glans));
  if (touw > 0.5) {
    float streng = fract(3.0 * (vH - vL / draai));
    float w = fwidth(3.0 * (vH - vL / draai) );
    float naad = 1.0 - smoothstep(0.045, 0.045 + min(w, 0.2), min(streng, 1.0 - streng));
    k = mix(k, rand, 0.34 * naad * (1.0 - smoothstep(0.1, 0.5, w)));
    float t = min(vS - van, tot - vS);
    float bind = step(0.75, t) * step(t, 1.3);                   // the whipping behind a tip
    k = mix(k, rand, bind);
  }
  // the edge is as wide everywhere, also where the rope bends away from you: measured in pixels to the outline
  float ver = (1.0 - buiten) / max(length(vec2(dFdx(buiten), dFdy(buiten))), 1e-4); float breed = max(lijn * straal, 1.6);
  k = mix(k, rand, 1.0 - smoothstep(breed - 0.7, breed + 0.7, ver));
  gl_FragColor = vec4(k, 1.0);
  #include <colorspace_fragment>
}`;

const COS = Array.from({ length: ZIJ }, (_, j) => Math.cos((j / (ZIJ - 1)) * 2 * Math.PI)); const SIN = Array.from({ length: ZIJ }, (_, j) => Math.sin((j / (ZIJ - 1)) * 2 * Math.PI));

/** The tube of one rope from place `van` to `tot` along it (diameters); `zet(p)` lays it along p(place). A tip is
 *  rounded off; an end that is no tip lies out of view. */
function buis(r, materiaal, van, tot, tip, anker = van) {
  const ringen = Math.ceil((tot - van) / RING) + 5; const n = ringen * ZIJ;
  const pos = new Float32Array(n * 3); const nor = new Float32Array(n * 3); const langs = new Float32Array(n); const hoek = new Float32Array(n); const slag = new Float32Array(n);
  // per ring: its place, how wide it is, and how far it sticks out past the end
  const ring = Array.from({ length: ringen }, (_, i) => {
    const e = Math.min(i, ringen - 1 - i); const s = Math.min(tot, Math.max(van, van + ((i - 2) * (tot - van)) / (ringen - 5)));
    const aan = i < 3 ? tip[0] : i > ringen - 4 ? tip[1] : false;
    return { s, wijd: e === 0 ? 0 : e === 1 ? (aan ? 0.75 : 1) : 1, uit: !aan ? 0 : (e === 0 ? 0.9 : e === 1 ? 0.6 : 0) * r * (i < 3 ? -1 : 1), bol: aan && e < 2 ? (i < 3 ? -1 : 1) * (e ? 0.7 : 1) : 0 };
  });
  const eerst = Math.max(0, ring.findIndex((x) => x.s >= anker));   // from this ring on, both ways, the direction across is carried
  const volgorde = [...Array.from({ length: ringen - eerst }, (_, i) => eerst + i), ...Array.from({ length: eerst }, (_, i) => eerst - 1 - i)];
  const index = [];
  for (let i = 0; i < ringen - 1; i++) for (let j = 0; j < ZIJ - 1; j++) {
    const a = i * ZIJ + j; index.push(a, a + 1, a + ZIJ, a + 1, a + ZIJ + 1, a + ZIJ);   // facing out
  }
  for (let i = 0; i < ringen; i++) for (let j = 0; j < ZIJ; j++) { langs[i * ZIJ + j] = ring[i].s; hoek[i * ZIJ + j] = j / (ZIJ - 1); }
  const g = new BufferGeometry(); g.setIndex(index);
  for (const [naam, a, m] of [['position', pos, 3], ['normal', nor, 3], ['langs', langs, 1], ['hoek', hoek, 1], ['slag', slag, 1]]) g.setAttribute(naam, new BufferAttribute(a, m).setUsage(DynamicDrawUsage));
  const mesh = new Mesh(g, materiaal); mesh.frustumCulled = false;
  /** Put the lines of the strands back by `terug(place)`. */
  function draaiTerug(terug) {
    for (let i = 0; i < ringen; i++) slag.fill(terug(ring[i].s), i * ZIJ, (i + 1) * ZIJ);
    g.attributes.slag.needsUpdate = true;
  }
  /** `eind`: how far the rope goes now, for a rope that grows (`gelegd.beelden[].tot`); what comes after it lies in its tip.
   *  `begin`: the same at its start (`beelden[].van`). */
  function zet(p, eind, begin = -Infinity) {
    const plek = (s) => (eind === undefined ? s : Math.max(begin, Math.min(s, eind)));
    if (eind !== undefined) { for (let i = 0; i < ringen; i++) langs.fill(plek(ring[i].s), i * ZIJ, (i + 1) * ZIJ); g.attributes.langs.needsUpdate = true; }
    const q = ring.map((x) => p(plek(x.s)));
    let u = null; let was = [1, 0, 0]; let thuis = null;  // a direction across the rope, carried along it so the strands do not jump
    for (const i of volgorde) {
      if (i === eerst - 1) [u, was] = thuis;
      const a = q[Math.max(2, Math.min(i, ringen - 3) - 1)]; const b = q[Math.min(ringen - 3, Math.max(i, 2) + 1)];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1; const t = l < 1e-5 ? was : [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l]; was = t;
      if (!u) u = Math.abs(t[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
      const d = u[0] * t[0] + u[1] * t[1] + u[2] * t[2]; u = [u[0] - d * t[0], u[1] - d * t[1], u[2] - d * t[2]];
      const m = Math.hypot(u[0], u[1], u[2]) || 1; u = [u[0] / m, u[1] / m, u[2] / m];
      const w = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]];
      thuis ??= [u, was]; const { wijd, uit, bol } = ring[i]; const vlak = Math.sqrt(1 - bol * bol);
      for (let j = 0; j < ZIJ; j++) {
        const c = COS[j]; const z = SIN[j]; const o = 3 * (i * ZIJ + j);
        for (let k = 0; k < 3; k++) {
          const v = c * u[k] + z * w[k];
          pos[o + k] = q[i][k] + v * r * wijd + t[k] * uit; nor[o + k] = v * vlak + t[k] * bol;
        }
      }
    }
    g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true;
  }
  return { mesh, zet, draaiTerug };
}

/** How far the lines of the strands are put back at each place of a rope (groeier() in ./knooplegger.js), between two shapes.
 *  Where the rope grows the lines on both sides are joined over a short bit; one strand further looks the same. */
const NAAD = SLAG / 3;
function terugVan(A = [], B = [], f = 0) {
  const stappen = B.map((b, i) => { const a = A[i]; const m = (x, y) => x + f * (y - x); return { naden: b.naden.map((c, k) => m(a?.naden[k] ?? c, c)), terug: b.terug.map((v, k) => m(a?.terug[k] ?? 0, v)) }; });
  return (c) => {
    let som = 0;
    for (const { naden, terug } of stappen) {
      som += terug[0];
      naden.forEach((n, k) => { const d = terug[k + 1] - terug[k]; som += (d - NAAD * Math.round(d / NAAD)) * Math.min(1, Math.max(0, (c - n) / 3 + 0.5)); });
    }
    return som;
  };
}

/**
 * @param knoop from ./knoopvormen.js
 * @param gelegd what ./knooplegger.js made of it
 * @param kleuren per rope 'a', 'b' or 'c' (or 'garen', 'ring'); `knoop.tip`: per rope which ends are tips, `knoop.kaal`: a tip
 *   without a whipping, `knoop.strengen`: the ropes are strands of a rope (./splitsvormen.js)
 * @returns {{ el, teken(b: number), draai(x, y), start(), weg() }} `teken(b)`: the shape at b, also between two shapes
 */
export function knoopBeeld({ knoop, gelegd, kleuren = knoop.kleuren ?? ['a', 'b'] }) {
  const { beelden, grens, nul } = gelegd; const verhouding = knoop.kader[2] / knoop.kader[3];
  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(3, Math.max(2, window.devicePixelRatio || 1)));
  const el = renderer.domElement; el.className = 'kn-canvas'; el.setAttribute('aria-hidden', 'true');
  const scene = new Scene();
  // a standing pole: everything is worked out with the pole along x, and turned upright here
  const wereld = new Group(); if (knoop.staand) wereld.rotation.z = Math.PI / 2; scene.add(wereld);
  const camera = new OrthographicCamera(-1, 1, 1, -1, -200, 200);

  const stijl = getComputedStyle(document.documentElement);
  const mat = (naam, { touw = 1, lijn = 0.19, kernNaam = `${naam}-kern` } = {}) => new ShaderMaterial({
    vertexShader: VERTEX, fragmentShader: FRAGMENT,
    uniforms: { lijf: { value: new Color() }, rand: { value: new Color() }, kern: { value: new Color() }, touw: { value: touw }, lijn: { value: lijn }, straal: { value: 8 }, draai: { value: SLAG }, van: { value: -1e4 }, tot: { value: 1e4 } },
    userData: { naam, kernNaam },
  });
  const materialen = [];
  const verf = () => { for (const m of materialen) if (m.userData.vlak) m.color.set(stijl.getPropertyValue(`--tw-${m.userData.vlak}`).trim() || '#888'); else for (const [u, n] of [['lijf', m.userData.naam], ['rand', `${m.userData.naam}-rand`], ['kern', m.userData.kernNaam]]) m.uniforms[u].value.set(stijl.getPropertyValue(`--tw-${n}`).trim() || '#888'); };

  const buizen = nul.map((v, t) => {
    const n = beelden[0].x[t].length / 3; const h = beelden[0].h[t]; const tip = knoop.tip?.[t] ?? [knoop.eind?.[t] === 'beide', ['eind', 'beide'].includes(knoop.eind?.[t])]; const dicht = knoop.eind?.[t] === 'dicht';
    // an end that is no tip goes on far enough to stay out of view when the knot takes rope in
    const [van, tot] = [-v * h - (tip[0] || knoop.tip ? 0 : dicht ? 0.5 : 30), (n - 1 - v) * h + (tip[1] || knoop.tip ? 0 : dicht ? 0.5 : 30)];
    // twine and a needle have no strands to see; the strands of a rope are twisted the other way than the rope itself
    const glad = knoop.strengen && ['garen', 'ring'].includes(kleuren[t]); const m = mat(kleuren[t], glad ? { touw: 0, lijn: 0.24, kernNaam: kleuren[t] === 'garen' ? 'garen' : 'ring-kern' } : {});
    if (knoop.strengen) m.uniforms.draai.value = -3.2; m.userData.straal = (knoop.r ?? [0.5])[t]; materialen.push(m); if (tip[0] && !knoop.kaal?.[t]) m.uniforms.van.value = van; if (tip[1] && !knoop.kaal?.[t]) m.uniforms.tot.value = tot;
    const b = buis((knoop.r ?? [0.5])[t], m, van, tot, tip, knoop.anker); wereld.add(b.mesh);
    return { ...b, van, tot, n, vastTip: tip[1] ? 1 : 0 };
  });
  const kop = [];      // what moves along with the end of the pole
  if (knoop.paal?.touw) {
    // a thick rope instead of a pole
    const m = mat(knoop.paal.touw); m.userData.straal = knoop.paal.r; materialen.push(m);
    const b = buis(knoop.paal.r, m, -40, 40, [false, false]); b.zet((c) => [c, knoop.paal.y, knoop.paal.z]); wereld.add(b.mesh);
  } else if (knoop.paal) {
    const g = new CylinderGeometry(knoop.paal.r, knoop.paal.r, 120, 40, 1, true);
    const leeg = new Float32Array(g.attributes.position.count); g.setAttribute('langs', new BufferAttribute(leeg, 1)); g.setAttribute('hoek', new BufferAttribute(leeg, 1));
    const m = mat('paal', { touw: 0, lijn: 0.07, kernNaam: 'paal' }); m.userData.straal = knoop.paal.r; materialen.push(m);
    const p = new Mesh(g, m); p.rotation.z = Math.PI / 2; p.position.set(knoop.paal.top === undefined ? 0 : knoop.paal.top - 60, knoop.paal.y, knoop.paal.z); wereld.add(p); if (knoop.paal.top !== undefined) kop.push([p, -60]);
  }

  const lichaam = (g, naam) => { const m = new MeshBasicMaterial(); m.userData.vlak = naam; materialen.push(m); const v = new Mesh(g, m); wereld.add(v); return v; };
  const ribben = (punten, r = 0.09) => { for (const [a, b] of punten) { const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const v = lichaam(new CylinderGeometry(r, r, l + r, 8), 'paal-rand'); v.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); v.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).divideScalar(l)); } };
  /** The two ends of a pole or a stick of length `lang` along the y of `mesh`: a cut face with a ring in it. */
  const koppen = (mesh, r, lang) => { for (const kant of [1, -1]) for (const [naam, r0, uit] of [['paal-rand', r, 0], ['paal-kop', r - 0.13, 0.03], ['paal-rand', r * 0.5, 0.05], ['paal-kop', r * 0.5 - 0.07, 0.07]]) {
    const m = new MeshBasicMaterial(); m.userData.vlak = naam; materialen.push(m); const v = new Mesh(new CircleGeometry(r0, 40), m); v.rotation.x = (-kant * Math.PI) / 2; v.position.y = kant * (lang / 2 + uit); mesh.add(v);
  } };
  // the poles of a sjorring (../sjorren/sjorvormen.js): a point on the axis, its direction and how thick
  for (const { p: m0, v, r, l = [-60, 60] } of knoop.palen ?? []) {
    const p = m0.map((q, c) => q + ((l[0] + l[1]) / 2) * v[c]); const g = new CylinderGeometry(r, r, l[1] - l[0], 48, 1, true); for (const n of ['langs', 'hoek']) g.setAttribute(n, new BufferAttribute(new Float32Array(g.attributes.position.count), 1));
    const m = mat('paal', { touw: 0, lijn: 0.07, kernNaam: 'paal' }); m.userData.straal = r; materialen.push(m);
    const c = new Mesh(g, m); c.position.set(...p); c.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), new Vector3(...v)); wereld.add(c); koppen(c, r, l[1] - l[0]);
  }

  // what moves along with a sjorring (../sjorren/dingen.js): a stick along x, or a wedge given by its eight corners
  const dingen = (knoop.dingen ?? []).map(({ soort, r, l, hoeken }) => {
    const groep = new Group(); wereld.add(groep);
    if (soort === 'stok') {
      const lang = l[1] - l[0]; const g = new CylinderGeometry(r, r, lang, 32, 1, true); for (const n of ['langs', 'hoek']) g.setAttribute(n, new BufferAttribute(new Float32Array(g.attributes.position.count), 1));
      const m = mat('paal', { touw: 0, lijn: 0.16, kernNaam: 'paal' }); m.userData.straal = r; materialen.push(m); const c = new Mesh(g, m); c.rotation.z = -Math.PI / 2; c.position.x = (l[0] + l[1]) / 2; groep.add(c); koppen(c, r, lang);
    } else {
      const [t, p] = hoeken; const vlakken = [[...t], [...p], ...[0, 1, 2, 3].map((i) => [t[i], t[(i + 1) % 4], p[(i + 1) % 4], p[i]])];
      const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(vlakken.flatMap(([a, b, c, d]) => [a, b, c, a, c, d]).flat()), 3)); const m = new MeshBasicMaterial({ side: DoubleSide }); m.userData.vlak = 'paal-kop'; materialen.push(m); groep.add(new Mesh(g, m));
      const naast = wereld.children.length; ribben([0, 1, 2, 3].flatMap((i) => [[t[i], t[(i + 1) % 4]], [p[i], p[(i + 1) % 4]], [t[i], p[i]]])); for (const v of wereld.children.slice(naast)) groep.add(v);
    }
    return groep;
  });
  // a cleat seen from above: the two horns along x, and its foot below them
  if (knoop.kikker) {
    const leeg = (g) => { for (const n of ['langs', 'hoek']) g.setAttribute(n, new BufferAttribute(new Float32Array(g.attributes.position.count), 1)); return g; };
    const m = mat('ring', { touw: 0, lijn: 0.12 }); m.userData.straal = 1; materialen.push(m);
    const voet = new Mesh(leeg(new SphereGeometry(1, 40, 24)), m); voet.scale.set(3.6, 1.35, 1.2); voet.position.z = -1.5;
    const hoorn = new Mesh(leeg(new CylinderGeometry(1, 1, 16.4, 40, 1, true)), m); hoorn.rotation.z = Math.PI / 2; wereld.add(voet, hoorn);
    for (const x of [-8.2, 8.2]) { const b = new Mesh(leeg(new SphereGeometry(1, 32, 16)), m); b.position.x = x; wereld.add(b); }
  }
  // a ring fixed to what is at its right
  if (knoop.ring) {
    const { x, R, r, kant } = knoop.ring; const leeg = (g) => { for (const n of ['langs', 'hoek']) g.setAttribute(n, new BufferAttribute(new Float32Array(g.attributes.position.count), 1)); return g; };
    const m = mat('ring', { touw: 0, lijn: 0.12 }); m.userData.straal = r; materialen.push(m);
    const v = new Mesh(leeg(new TorusGeometry(R, r, 32, 96)), m); v.position.x = x; v.rotation.x = kant;
    const steel = new Mesh(leeg(new CylinderGeometry(r, r, 3, 32, 1, true)), m); steel.rotation.z = Math.PI / 2; steel.position.x = x + R + r * 0.6 + 1.5; wereld.add(v, steel);
  }
  // the hook of a block (./haakvormen.js): a bent bar with a round point, and the kraag it turns in at the top
  const haak = new Group(); wereld.add(haak);
  if (knoop.haak) {
    const { p, r, kraag: lang = 30 } = knoop.haak; const leeg = (g) => { for (const n of ['langs', 'hoek']) g.setAttribute(n, new BufferAttribute(new Float32Array(g.attributes.position.count), 1)); return g; };
    const m = mat('ring', { touw: 0, lijn: 0.12 }); m.userData.straal = r; materialen.push(m); const lijn = new CatmullRomCurve3(p.map((q) => new Vector3(...q)));
    const punt = new Mesh(leeg(new SphereGeometry(r, 32, 16)), m); punt.position.set(...p.at(-1)); haak.add(new Mesh(leeg(new TubeGeometry(lijn, 160, r, 32)), m), punt);
    const k = mat('ring', { touw: 0, lijn: 0.08 }); k.userData.straal = r * 1.9; materialen.push(k); const kraag = new Mesh(leeg(new CylinderGeometry(r * 1.9, r * 1.9, lang, 40)), k); kraag.position.set(p[0][0], p[0][1] + lang / 2 - 1.8, 0); haak.add(kraag);
  }
  // a few turns of twine round two parts beside each other, that come on in step `stap`
  let bindsel = null;
  if (knoop.bindsel) {
    const { x, y, z, b, slagen = 5 } = knoop.bindsel; const leeg = (g) => { for (const n of ['langs', 'hoek']) g.setAttribute(n, new BufferAttribute(new Float32Array(g.attributes.position.count), 1)); return g; }; const punten = [];
    for (let i = 0; i <= slagen * 24; i++) { const a = (i / 12) * Math.PI; const c = Math.cos(a); punten.push(new Vector3(x + Math.sign(c) * b * Math.min(1, Math.abs(c) * 3) + 0.62 * c, y - i * (0.36 / 24), z + 0.62 * Math.sin(a))); }
    const m = mat('garen', { touw: 0, lijn: 0.24, kernNaam: 'garen' }); m.userData.straal = 0.17; materialen.push(m); const g = leeg(new TubeGeometry(new CatmullRomCurve3(punten), slagen * 40, 0.17, 10)); const v = new Mesh(g, m); wereld.add(v);
    bindsel = (w) => { const f = Math.min(1, Math.max(0, (w - grens[knoop.bindsel.stap - 2]) / (grens[knoop.bindsel.stap - 1] - grens[knoop.bindsel.stap - 2]))); v.visible = f > 0.01; g.setDrawRange(0, Math.floor(slagen * 40 * f) * 60); };
  }
  const leegte = (g) => { for (const n of ['langs', 'hoek']) g.setAttribute(n, new BufferAttribute(new Float32Array(g.attributes.position.count), 1)); return g; };
  // a barrel that stands up: its side, two hoops, the lid and the bottom
  if (knoop.ton) {
    const { r, y0, y1 } = knoop.ton; const m = mat('paal', { touw: 0, lijn: 0.03, kernNaam: 'paal' }); m.userData.straal = r; materialen.push(m);
    const w = new Mesh(leegte(new CylinderGeometry(r, r, y1 - y0, 64, 1, true)), m); w.position.y = (y0 + y1) / 2; wereld.add(w);
    const rond = (naam, r0, y, kant = 1) => { const v = lichaam(new CircleGeometry(r0, 64), naam); v.rotation.x = (-kant * Math.PI) / 2; v.position.y = y; };
    rond('paal-rand', r, y1); rond('paal-kop', r - 0.13, y1 + 0.03); rond('paal-rand', r - 0.45, y1 + 0.05); rond('paal-kop', r - 0.54, y1 + 0.07);
    rond('paal-rand', r, y0, -1); rond('paal', r - 0.24, y0 - 0.02, -1);      // the bottom, when you turn it to look from below
    for (const y of [y0 + 0.02, y0 + (y1 - y0) * 0.2]) { const v = lichaam(new CylinderGeometry(r + 0.03, r + 0.03, 0.13, 64, 1, true), 'paal-rand'); v.position.y = y; }
  }
  // a plank along x
  if (knoop.plank) {
    const { x0, x1, y, z } = knoop.plank;
    const b = lichaam(new BoxGeometry(x1 - x0, 2 * y, 2 * z), 'paal'); b.position.x = (x0 + x1) / 2;
    const v = lichaam(new BoxGeometry(x1 - x0 - 0.02, 0.02, 2 * z - 0.02), 'paal-kop'); v.position.set((x0 + x1) / 2, y + 0.01, 0);
    ribben([1, -1].flatMap((s) => [1, -1].map((q) => [[x0, s * y, q * z], [x1, s * y, q * z]])).concat([1, -1].flatMap((s) => [[[x1, s * y, -z], [x1, s * y, z]], [[x1, -y, s * z], [x1, y, s * z]]])));
  }
  // two fingers the rope goes round, that turn over with the hand: next to each other, the tips to the right
  const vingers = new Group();
  if (knoop.vingers) {
    const { r, tip } = knoop.vingers; const leeg = (g) => { for (const n of ['langs', 'hoek']) g.setAttribute(n, new BufferAttribute(new Float32Array(g.attributes.position.count), 1)); return g; };
    const huid = mat('hand', { touw: 0, lijn: 0.05, kernNaam: 'hand' }); huid.userData.straal = r; materialen.push(huid);
    const nagel = mat('nagel', { touw: 0, lijn: 0.09, kernNaam: 'nagel' }); nagel.userData.straal = r * 0.6; materialen.push(nagel);
    for (const [k, x] of tip.entries()) {
      const y = k ? -r : r; const L = 60;
      const v = new Mesh(leeg(new CylinderGeometry(r, r, L, 40, 1, true)), huid); v.rotation.z = Math.PI / 2; v.position.set(x - L / 2, y, 0);
      const t = new Mesh(leeg(new SphereGeometry(r, 40, 24)), huid); t.position.set(x, y, 0);
      const n = new Mesh(leeg(new SphereGeometry(1, 32, 16)), nagel); n.scale.set(r * 0.62, r * 0.5, 0.35); n.position.set(x + r * 0.05, y, -r * 0.98);
      vingers.add(v, t, n);
    }
    vingers.traverse((o) => { o.frustumCulled = false; }); wereld.add(vingers);
  }

  // the hand the rope goes round, flat, between the turns in front of it and behind it: an edge with the skin on top
  const vlak = (naam, vorm, z) => { const m = new MeshBasicMaterial({ transparent: true }); m.userData.vlak = naam; materialen.push(m); const v = new Mesh(new ShapeGeometry(vorm, 10), m); v.position.z = z; return v; };
  const staaf = (x, y0, y1, b) => { const v = new Shape(); v.moveTo(x - b, y0); v.lineTo(x - b, y1); v.absarc(x, y1, b, Math.PI, 0, true); v.lineTo(x + b, y0); v.closePath(); return v; };
  const palm = (u) => { const v = new Shape(); v.moveTo(-6.6 - u, 3.4); v.lineTo(6.6 + u, 3.4); v.lineTo(6.6 + u, -5); v.quadraticCurveTo(6.4 + u, -9, 4.6 + u, -12); v.lineTo(4.4 + u, -40); v.lineTo(-4.4 - u, -40); v.lineTo(-4.6 - u, -12); v.quadraticCurveTo(-6.4 - u, -9, -6.6 - u, -5); v.closePath(); return v; };
  const hand = new Group();
  if (knoop.greep) {
    const vingers = [[-4.95, 9.2], [-1.65, 11.4], [1.65, 10.8], [4.95, 7.6]];
    hand.add(vlak('hand-rand', palm(0.22), -0.8)); hand.add(vlak('hand', palm(0), -0.7));
    for (const [x, y] of vingers) { hand.add(vlak('hand-rand', staaf(x, 2, y, 1.72), -0.8)); hand.add(vlak('hand', staaf(x, 2.6, y, 1.48), -0.7)); }
    scene.add(hand);
  }
  // the top of a standing pole, seen from a little above
  if (knoop.paal?.top !== undefined) {
    for (const [naam, r0, op] of [['paal-rand', knoop.paal.r, 0.01], ['paal-kop', knoop.paal.r - 0.13, 0.03], ['paal-rand', knoop.paal.r * 0.5, 0.05], ['paal-kop', knoop.paal.r * 0.5 - 0.07, 0.07]]) {
      const m = new MeshBasicMaterial(); m.userData.vlak = naam; materialen.push(m);
      const v = new Mesh(new CircleGeometry(r0, 40), m); v.rotation.y = Math.PI / 2; v.position.set(knoop.paal.top + op, knoop.paal.y, knoop.paal.z); wereld.add(v); kop.push([v, op]);
    }
  }
  // where a hand holds the rope: a ring round it
  const grepen = [0, 1].map(() => {
    const kring = (r, gat) => { const v = new Shape(); v.absarc(0, 0, r, 0, 2 * Math.PI); if (gat) { const g = new Path(); g.absarc(0, 0, gat, 0, 2 * Math.PI, true); v.holes.push(g); } return v; };
    const g = new Group(); g.add(vlak('greep', kring(1.5), 60), vlak('greep', kring(1.62, 1.36), 61));
    g.children.forEach((c, i) => { c.material.userData.dekking = i ? 1 : 0.28; c.material.depthTest = false; c.renderOrder = 5 + i; }); g.scale.setScalar(knoop.greepMaat ?? 1); scene.add(g); return g;
  });
  verf();

  /** A point of rope t at `c` along it, in the shape between two shapes; past its nodes it goes straight on. */
  function op(A, B, f, t, c) {
    const { n, vastTip, tot } = buizen[t]; const a = A.x[t]; const b = B.x[t]; const h = A.h[t] + f * (B.h[t] - A.h[t]);
    // pulled tight, the nodes lie closer: count from the tip, or from the middle if there is none
    let s = vastTip ? n - 1 - (tot - c) / h : nul[t] + c / h;
    const rond = knoop.eind?.[t] === 'dicht'; if (rond) s = (s + n - 1) % (n - 1);      // the first and the last node are the same place
    const i = Math.min(n - 2, Math.max(0, Math.floor(s))); const g = s - i; const uit = [0, 0, 0];
    for (let k = 0; k < 3; k++) {
      const x = (j) => a[3 * j + k] + f * (b[3 * j + k] - a[3 * j + k]); const p1 = x(i); const p2 = x(i + 1);
      if (g < 0 || g > 1) { uit[k] = p1 + g * (p2 - p1); continue; }
      const p0 = i > 0 ? x(i - 1) : rond ? x(n - 2) : 2 * p1 - p2; const p3 = i + 2 < n ? x(i + 2) : rond ? x(1) : 2 * p2 - p1;
      uit[k] = 0.5 * (2 * p1 + (p2 - p0) * g + (2 * p0 - 5 * p1 + 4 * p2 - p3) * g * g + (3 * p1 - p0 - 3 * p2 + p3) * g * g * g);
    }
    return uit;
  }
  let laatste = 0; let kijk = [0, 0];
  const strakVan = grens.at(-2); const eind = grens.at(-1);
  function teken(w) {
    w = Math.min(w, beelden.length - 1); laatste = w; const i = Math.min(beelden.length - 2, Math.max(0, Math.floor(w))); const f = w - i; if (beelden.length < 2) return;
    if (kop.length) for (const [v, bij] of kop) v.position.x = beelden[i].top + f * (beelden[i + 1].top - beelden[i].top) + bij;
    const [gA, gB] = [i, i + 1].map((j) => gelegd.groei?.[Math.min(j, gelegd.groei.length - 1)]);
    buizen.forEach((b, t) => {
      b.mesh.visible = !beelden[i].weg?.[t]; if (!b.mesh.visible) return;
      const [eA, eB] = [beelden[i].tot?.[t], beelden[i + 1].tot?.[t]]; const eind = eA === undefined ? undefined : eA + f * (eB - eA); if (eind !== undefined) b.mesh.material.uniforms.tot.value = eind;
      const [vA, vB] = [beelden[i].van?.[t], beelden[i + 1].van?.[t]]; const begin = vA === undefined ? undefined : vA + f * (vB - vA); if (begin !== undefined && !knoop.doorloop) b.mesh.material.uniforms.van.value = begin;
      b.zet((c) => op(beelden[i], beelden[i + 1], f, t, c), eind, begin); if (gB) b.draaiTerug(terugVan(gA[t], gB[t], f));
    });
    dingen.forEach((g, k) => { const [a, b] = [beelden[i].dingen[k], beelden[i + 1].dingen[k]]; g.visible = !a.weg || !b.weg; g.position.set(...a.p.map((v, c) => v + f * (b.p[c] - v))); g.rotation.y = a.draai + f * (b.draai - a.draai); });
    if (beelden[i].haak) { const [a, b] = [beelden[i].haak, beelden[i + 1].haak]; haak.position.set(a.x + f * (b.x - a.x), a.y + f * (b.y - a.y), 0); haak.rotation.z = a.draai + f * (b.draai - a.draai); }
    bindsel?.(w);
    if (knoop.vingers) {
      const [a, b] = [beelden[i].vingers, beelden[i + 1].vingers]; const m = (k) => a[k] + f * (b[k] - a[k]); const uit = m('uit');
      vingers.rotation.set(m('draai'), m('kantel'), 0, 'YXZ'); vingers.position.set(-uit * Math.cos(m('kantel')), 0, uit * Math.sin(m('kantel'))); vingers.visible = uit < 39;
    }
    const z = Math.min(1, Math.max(0, (w - strakVan) / (eind - strakVan))); const g = z * z * (3 - 2 * z);
    // `kaders`: what is in view at the start and after every step; without it only the last step comes closer
    const nr = Math.min(grens.length - 1, grens.findIndex((v) => w <= v)); const bij = Math.max(0, nr); const deel = bij ? (w - grens[bij - 1]) / (grens[bij] - grens[bij - 1]) : w / grens[0];
    const [k0, k1, m] = knoop.kaders ? [knoop.kaders[bij], knoop.kaders[bij + 1], deel * deel * (3 - 2 * deel)] : [knoop.kader, knoop.strak, g];
    const [x, y, , hoog] = k0.map((v, k) => v + m * (k1[k] - v)); const h = hoog / 2;
    // the knot is taken off the hand before it is pulled tight
    const weg = Math.min(1, z * 2.2); hand.visible = weg < 1; hand.position.y = -14 * weg * weg;
    for (const c of hand.children) c.material.opacity = 1 - weg;
    const A = gelegd.handen[i] ?? []; const B = gelegd.handen[i + 1] ?? A;
    // a ring comes and goes at the ends of a step
    const st = grens.findIndex((g) => w < g); const [v0, v1] = [st > 0 ? grens[st - 1] : 0, grens[st] ?? eind]; const zicht = st < 0 ? 0 : Math.min(1, (w - v0) / 4, (v1 - w) / 4);
    grepen.forEach((g, k) => {
      g.visible = Boolean(B[k]) && zicht > 0; if (!g.visible) return;
      const a = A[k] ?? B[k]; const [px, py, pz] = a.map((v, c) => v + f * (B[k][c] - v)); g.position.set(knoop.staand ? -py : px, knoop.staand ? px : py, knoop.staand || knoop.strengen || knoop.palen || knoop.plank || knoop.ton ? pz : 0);
      for (const c of g.children) c.material.opacity = zicht * c.material.userData.dekking;
    });
    const px = el.height / hoog; for (const m of materialen) if (m.uniforms) m.uniforms.straal.value = px * m.userData.straal;
    camera.top = h; camera.bottom = -h; camera.right = h * verhouding; camera.left = -h * verhouding;
    // `blikken`: from where you look at the start and after every step, in place of `opzij` and `boven`
    const m2 = Math.min(1, deel * 2.5); const blik = knoop.blikken ? [0, 1].map((k) => { const [u, v] = [knoop.blikken[bij][k], knoop.blikken[bij + 1][k]]; return u + m2 * m2 * (3 - 2 * m2) * (v - u); }) : [knoop.opzij ?? 0, knoop.boven ?? 0];
    const [a, b] = [kijk[0] + blik[0], kijk[1] + blik[1]];
    camera.position.set(x + Math.sin(a) * Math.cos(b), y + Math.sin(b), Math.cos(a) * Math.cos(b)); camera.lookAt(x, y, 0); for (const g of grepen) g.quaternion.copy(camera.quaternion);
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }
  const maat = () => { const b = el.parentElement?.clientWidth; if (!b) return; renderer.setSize(b, b / verhouding, false); teken(laatste); };
  const kijker = new ResizeObserver(maat);
  const opThema = () => { verf(); teken(laatste); }; const media = matchMedia('(prefers-color-scheme: dark)'); media.addEventListener('change', opThema);
  const thema = new MutationObserver(opThema); thema.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  return {
    el, teken, start: () => { kijker.observe(el.parentElement); maat(); },
    draai: (a, b) => { kijk = [a, b]; teken(laatste); },
    weg() { kijker.disconnect(); thema.disconnect(); media.removeEventListener('change', opThema); scene.traverse((o) => o.geometry?.dispose()); for (const m of materialen) m.dispose(); renderer.dispose(); renderer.forceContextLoss(); },
  };
}
