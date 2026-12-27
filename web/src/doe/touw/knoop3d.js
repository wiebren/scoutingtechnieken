// The picture of a knot that is being laid (three.js, loaded only with knoop.js). A rope is a tube along a line of
// nodes, drawn flat: a dark edge, one colour, a light stripe and the thin lines of the strands, in the colours of the
// drawings (--tw-* in ../../plaatjes/touw.css). It is a real 3D tube, so what lies on top is on top, from any side.
// Lengths are in rope diameters, z towards you; a place on a rope is its distance from the working end.
import {
  BufferAttribute, BufferGeometry, Color, CylinderGeometry, DynamicDrawUsage, CircleGeometry, Group, Mesh, MeshBasicMaterial, OrthographicCamera, Path, Scene,
  ShaderMaterial, Shape, ShapeGeometry, WebGLRenderer,
} from 'three';

const RING = 0.22;                  // distance between rings, in diameters
const ZIJ = 14;                     // sides of the tube
const SLAG = 2.1;                   // the lay: a strand goes round once in this many diameters

const VERTEX = `
attribute float langs; attribute float hoek;
varying vec3 vN; varying float vS; varying float vH;
void main() { vN = normalize(normalMatrix * normal); vS = langs; vH = hoek; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const FRAGMENT = `
uniform vec3 lijf; uniform vec3 rand; uniform vec3 kern; uniform float van; uniform float tot; uniform float touw; uniform float lijn; uniform float straal;
varying vec3 vN; varying float vS; varying float vH;
void main() {
  vec3 n = normalize(vN);
  float buiten = length(n.xy);                                   // 0 in the middle of the rope, 1 at its edge
  float aa = fwidth(buiten);
  float glans = distance(n.xy, vec2(-0.16, 0.24));               // the light comes from the top left
  vec3 k = mix(lijf, kern, 1.0 - smoothstep(0.17, 0.17 + max(aa, 0.03), glans));
  if (touw > 0.5) {
    float streng = fract(3.0 * (vH - vS / ${SLAG.toFixed(1)}));
    float w = fwidth(3.0 * (vH - vS / ${SLAG.toFixed(1)}) );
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
function buis(r, materiaal, van, tot, tip) {
  const ringen = Math.ceil((tot - van) / RING) + 5; const n = ringen * ZIJ;
  const pos = new Float32Array(n * 3); const nor = new Float32Array(n * 3); const langs = new Float32Array(n); const hoek = new Float32Array(n);
  // per ring: its place, how wide it is, and how far it sticks out past the end
  const ring = Array.from({ length: ringen }, (_, i) => {
    const e = Math.min(i, ringen - 1 - i); const s = Math.min(tot, Math.max(van, van + ((i - 2) * (tot - van)) / (ringen - 5)));
    const aan = i < 3 ? tip[0] : i > ringen - 4 ? tip[1] : false;
    return { s, wijd: e === 0 ? 0 : e === 1 ? (aan ? 0.75 : 1) : 1, uit: !aan ? 0 : (e === 0 ? 0.9 : e === 1 ? 0.6 : 0) * r * (i < 3 ? -1 : 1), bol: aan && e < 2 ? (i < 3 ? -1 : 1) * (e ? 0.7 : 1) : 0 };
  });
  const index = [];
  for (let i = 0; i < ringen - 1; i++) for (let j = 0; j < ZIJ - 1; j++) {
    const a = i * ZIJ + j; index.push(a, a + 1, a + ZIJ, a + 1, a + ZIJ + 1, a + ZIJ);   // facing out
  }
  for (let i = 0; i < ringen; i++) for (let j = 0; j < ZIJ; j++) { langs[i * ZIJ + j] = ring[i].s; hoek[i * ZIJ + j] = j / (ZIJ - 1); }
  const g = new BufferGeometry(); g.setIndex(index);
  for (const [naam, a, m] of [['position', pos, 3], ['normal', nor, 3], ['langs', langs, 1], ['hoek', hoek, 1]]) g.setAttribute(naam, new BufferAttribute(a, m).setUsage(DynamicDrawUsage));
  const mesh = new Mesh(g, materiaal); mesh.frustumCulled = false;
  function zet(p) {
    const q = ring.map((x) => p(x.s));
    let u = null;                       // a direction across the rope, carried along it so the strands do not jump
    for (let i = 0; i < ringen; i++) {
      const a = q[Math.max(2, Math.min(i, ringen - 3) - 1)]; const b = q[Math.min(ringen - 3, Math.max(i, 2) + 1)];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1; const t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l];
      if (!u) u = Math.abs(t[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
      const d = u[0] * t[0] + u[1] * t[1] + u[2] * t[2]; u = [u[0] - d * t[0], u[1] - d * t[1], u[2] - d * t[2]];
      const m = Math.hypot(u[0], u[1], u[2]) || 1; u = [u[0] / m, u[1] / m, u[2] / m];
      const w = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]];
      const { wijd, uit, bol } = ring[i]; const vlak = Math.sqrt(1 - bol * bol);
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
  return { mesh, zet };
}

/**
 * @param knoop from ./knoopvormen.js
 * @param gelegd what ./knooplegger.js made of it
 * @param kleuren per rope 'a', 'b' or 'c'
 * @returns {{ el, teken(b: number), draai(x, y), start(), weg() }} `teken(b)`: the shape at b, also between two shapes
 */
export function knoopBeeld({ knoop, gelegd, kleuren = ['a', 'b'] }) {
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
    uniforms: { lijf: { value: new Color() }, rand: { value: new Color() }, kern: { value: new Color() }, touw: { value: touw }, lijn: { value: lijn }, straal: { value: 8 }, van: { value: -1e4 }, tot: { value: 1e4 } },
    userData: { naam, kernNaam },
  });
  const materialen = [];
  const verf = () => { for (const m of materialen) if (m.userData.vlak) m.color.set(stijl.getPropertyValue(`--tw-${m.userData.vlak}`).trim() || '#888'); else for (const [u, n] of [['lijf', m.userData.naam], ['rand', `${m.userData.naam}-rand`], ['kern', m.userData.kernNaam]]) m.uniforms[u].value.set(stijl.getPropertyValue(`--tw-${n}`).trim() || '#888'); };

  const buizen = nul.map((v, t) => {
    const n = beelden[0].x[t].length / 3; const h = beelden[0].h[t]; const tip = [false, knoop.eind?.[t] === 'eind']; const dicht = knoop.eind?.[t] === 'dicht';
    // an end that is no tip goes on far enough to stay out of view when the knot takes rope in
    const [van, tot] = [-v * h - (tip[0] ? 0 : dicht ? 0.5 : 30), (n - 1 - v) * h + (tip[1] ? 0 : dicht ? 0.5 : 30)];
    const m = mat(kleuren[t]); m.userData.straal = (knoop.r ?? [0.5])[t]; materialen.push(m); if (tip[0]) m.uniforms.van.value = van; if (tip[1]) m.uniforms.tot.value = tot;
    const b = buis((knoop.r ?? [0.5])[t], m, van, tot, tip); wereld.add(b.mesh);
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
    g.children.forEach((c, i) => { c.material.userData.dekking = i ? 1 : 0.28; c.material.depthTest = false; c.renderOrder = 5 + i; }); scene.add(g); return g;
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
    buizen.forEach((b, t) => b.zet((c) => op(beelden[i], beelden[i + 1], f, t, c)));
    const z = Math.min(1, Math.max(0, (w - strakVan) / (eind - strakVan))); const g = z * z * (3 - 2 * z);
    const [x, y, , hoog] = knoop.kader.map((v, k) => v + g * (knoop.strak[k] - v)); const h = hoog / 2;
    // the knot is taken off the hand before it is pulled tight
    const weg = Math.min(1, z * 2.2); hand.visible = weg < 1; hand.position.y = -14 * weg * weg;
    for (const c of hand.children) c.material.opacity = 1 - weg;
    const A = gelegd.handen[i] ?? []; const B = gelegd.handen[i + 1] ?? A;
    // a ring comes and goes at the ends of a step
    const st = grens.findIndex((g) => w < g); const [v0, v1] = [st > 0 ? grens[st - 1] : 0, grens[st] ?? eind]; const zicht = st < 0 ? 0 : Math.min(1, (w - v0) / 4, (v1 - w) / 4);
    grepen.forEach((g, k) => {
      g.visible = Boolean(B[k]) && zicht > 0; if (!g.visible) return;
      const a = A[k] ?? B[k]; const [px, py, pz] = a.map((v, c) => v + f * (B[k][c] - v)); g.position.set(knoop.staand ? -py : px, knoop.staand ? px : py, knoop.staand ? pz : 0); g.quaternion.copy(camera.quaternion);
      for (const c of g.children) c.material.opacity = zicht * c.material.userData.dekking;
    });
    const px = el.height / hoog; for (const m of materialen) if (m.uniforms) m.uniforms.straal.value = px * m.userData.straal;
    camera.top = h; camera.bottom = -h; camera.right = h * verhouding; camera.left = -h * verhouding;
    const [a, b] = [kijk[0], kijk[1] + (knoop.boven ?? 0)]; 
    camera.position.set(x + Math.sin(a) * Math.cos(b), y + Math.sin(b), Math.cos(a) * Math.cos(b)); camera.lookAt(x, y, 0);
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
