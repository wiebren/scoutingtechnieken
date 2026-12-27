// Lays a knot: turns what the hands do (./knoopvormen.js) into the shape of the rope at every moment. Each step gives
// the shape the hands make at a point of it, as control points and which of them is held; the rope is led there and
// put right by ./knoopsim.js, so it keeps its length and thickness and slides along where nobody holds it. The last
// step pulls the knot tight. Nothing here moves by itself, so nothing swings or trembles.
import { kromme, maakSim } from './knoopsim.js';

const H = 0.45;                         // distance between nodes, in diameters
const glad = (x) => x * x * (3 - 2 * x);
const af = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);

/** Control points to a function of the distance along the rope from control point `anker`; straight on beyond both ends. */
function volg({ p, anker }) {
  const q = kromme(p); const s = [0];
  for (let i = 1; i < q.length; i++) s.push(s[i - 1] + af(q[i - 1], q[i]));
  const nul = s[Math.min(anker * 24, s.length - 1)]; const n = q.length;
  const rand = (a, b, d) => { const l = af(a, b) || 1; return a.map((v, k) => v + ((v - b[k]) / l) * d); };
  const f = (c) => {
    const t = c + nul;
    if (t <= 0) return rand(q[0], q[2], -t);
    if (t >= s[n - 1]) return rand(q[n - 1], q[n - 3], t - s[n - 1]);
    let a = 0; let b = n - 1; while (b - a > 1) { const m = (a + b) >> 1; if (s[m] <= t) a = m; else b = m; }
    const g = (t - s[a]) / (s[b] - s[a] || 1); return q[a].map((v, k) => v + g * (q[b][k] - v));
  };
  return { f, voor: nul, na: s[n - 1] - nul };
}

/**
 * @param knoop from ./knoopvormen.js
 * A generator, so a slow phone can do it bit by bit: each `next()` gives the same object, with more shapes in it.
 * @returns {{ beelden: { x: Float32Array[], h: number[] }[], grens: number[], nul: number[], fout: number[], handen }}
 *   the shapes, the index of the shape at the end of each step, per rope the node that is place 0, and per step how
 *   far the rope ended from where the hands meant it (diameters); `handen`: per shape the points where a hand holds the rope
 */
const klemf = (x) => Math.min(1, Math.max(0, x));

export function* leg(knoop) {
  const { stappen, r = [0.5] } = knoop; const paal = knoop.paal ? { ...knoop.paal } : null;
  const touwen = r.length;
  const eerst = stappen[0].vorm(0); const lijnen = (Array.isArray(eerst) ? eerst : [eerst]).map(volg);
  const voor = knoop.voor ?? 75; const na = knoop.na ?? 75;
  const nul = []; const start = [];
  for (let t = 0; t < touwen; t++) {
    // a rope with a tip ends where its first shape ends
    const [v, w] = [Math.round((knoop.eind?.[t] === 'dicht' ? lijnen[t].voor : voor) / H), Math.round((knoop.eind?.[t] ? lijnen[t].na : na) / H)];
    nul.push(v); start.push({ r: r[t], x: Array.from({ length: v + w + 1 }, (_, i) => lijnen[t].f((i - v) * H)) });
  }
  const sim = maakSim({ touwen: start, paal, buig: knoop.buig ?? 0.75, glad: 0.12 });
  const { X, deel } = sim;
  const beeld = () => ({ x: deel.map((d) => Float32Array.from(X.subarray(3 * d.a, 3 * d.b))), h: deel.map((d) => d.h), top: paal?.top });
  const beelden = [beeld()]; const fout = [];
  const grens = []; stappen.forEach((st, i) => grens.push((grens[i - 1] ?? 0) + st.beelden));
  const uit = { beelden, grens, nul, fout, handen: [[]] }; yield uit;

  for (const st of stappen) {
    const n = st.beelden;
    if (st.trek) { yield* strak(st, n); fout.push(0); continue; }
    // which place on each rope is held: the node nearest to the held point as the step begins
    const v0 = [st.vorm(0)].flat(); const vast = v0.map((v, t) => {
      if (st.houd === 'tip') return deel[t].b - 1;
      if (st.houd === 'midden') return deel[t].a + nul[t];
      const a = v.p[v.anker]; let best = 0; let d = 1e9;
      for (let i = deel[t].a; i < deel[t].b; i++) { const e = Math.hypot(X[3 * i] - a[0], X[3 * i + 1] - a[1], X[3 * i + 2] - a[2]); if (e < d) { d = e; best = i; } }
      return best;
    });
    let ver = 0;
    for (let b = 1; b <= n; b++) {
      for (let k = 1; k <= 5; k++) {
        const f = (b - 1 + k / 5) / n;
        if (st.stok) paal.top = st.stok[0] + klemf((f - 0.35) / 0.65) * (st.stok[1] - st.stok[0]);      // the stick comes in from the left
        const doel = [st.vorm(st.recht ? f : glad(f))].flat().map(volg);
        sim.stap(() => {
          deel.forEach((d, t) => { for (let i = d.a; i < d.b; i++) { const q = doel[t].f((i - vast[t]) * d.h); for (let c = 0; c < 3; c++) X[3 * i + c] += 0.4 * (q[c] - X[3 * i + c]); } });
        }, { rondes: 8 });
        if (b === n && k === 5) deel.forEach((d, t) => { for (let i = d.a; i < d.b; i++) { const q = doel[t].f((i - vast[t]) * d.h); if (Math.hypot(q[0], q[1]) < 16) ver = Math.max(ver, Math.hypot(q[0] - X[3 * i], q[1] - X[3 * i + 1], q[2] - X[3 * i + 2])); } });
      }
      const nu = [st.vorm(st.recht ? b / n : glad(b / n))].flat()[0];
      uit.handen[beelden.length] = (st.hand ?? []).map((k) => nu.p.at(typeof k === 'string' ? nu[k] : k));
      beelden.push(beeld()); yield uit;
    }
    fout.push(ver);
  }

  /** Pull tight: what is held stays where it is, and the rope between is taken in until it is under tension. */
  function* strak(st, n) {
    // only what is in view: from where the rope comes into it to where it leaves it (or to its tip)
    const houd = []; const heel = deel.map((d) => ({ a: d.a, b: d.b })); const [kx, ky, kb, kh] = knoop.staand ? [knoop.kader[1], -knoop.kader[0], knoop.kader[3], knoop.kader[2]] : knoop.kader;
    const buiten = (i) => Math.abs(X[3 * i] - kx) > kb / 2 + 1 || Math.abs(X[3 * i + 1] - ky) > kh / 2 + 1;
    for (const d of deel) {
      let a = d.a; let b = d.b - 1;
      while (buiten(a + 1) && a < d.b - 4) a++; while (buiten(b - 1) && b > a + 4) b--;
      d.a = a; d.b = b + 1;
    }
    /** The rope out of view: straight on from where it leaves. */
    const verder = () => deel.forEach((d, t) => {
      for (const [rand, bin, stap, eind] of [[d.a, d.a + 1, -1, heel[t].a - 1], [d.b - 1, d.b - 2, 1, heel[t].b]]) {
        const u = [0, 1, 2].map((k) => (k < 2 ? X[3 * rand + k] - X[3 * bin + k] : 0)); const l = Math.hypot(...u) || 1;
        for (let i = rand + stap, k = 1; i !== eind; i += stap, k++) for (let c = 0; c < 3; c++) X[3 * i + c] = X[3 * rand + c] + (u[c] / l) * d.h * k;
      }
    });
    const opname = () => { verder(); const kort = deel.map((d) => ({ a: d.a, b: d.b })); deel.forEach((d, t) => Object.assign(d, heel[t])); const b = beeld(); deel.forEach((d, t) => Object.assign(d, kort[t])); return b; };
    deel.forEach((d, t) => { houd.push(d.a, d.a + 1, d.b - 1, d.b - 2); });
    for (const i of houd) sim.vast[i] = 1;
    const alle = [];
    // `schuif`: the turns are pushed together along the pole, the ends to this far from the middle
    const { schuif } = st.trek; let dicht = !schuif;
    const duw = schuif ? () => {
      dicht = true;
      for (const d of deel) for (let i = d.a; i < d.b; i++) {
        const rand = sim.vast[i] || Math.abs(X[3 * i + 1]) > knoop.paal.r + 1.2;
        if (!rand) X[3 * i] *= 0.997; else if (sim.vast[i] && Math.abs(X[3 * i]) > 6) continue; else if (Math.abs(X[3 * i]) > schuif) { X[3 * i] *= 0.997; dicht = false; }
      }
    } : null;
    // `eind`: the hand with the working end goes along this way while the rope tightens (one way, or one per rope)
    const mee = st.trek.eind && (Array.isArray(st.trek.eind[0]) ? st.trek.eind : [st.trek.eind]); const sleep = st.trek.sleep ?? 0;      // so much of the rope before it is pushed along: a hitch that slides
    let nog = mee ? Math.max(...mee.map((m) => Math.hypot(...m))) : 0; const heleWeg = nog;
    // `samen`: the ends at the left and the right come this much closer to the middle line while it tightens
    const { samen } = st.trek; const TEL = 500;
    const gespannen = (d) => { let L = 0; for (let i = d.a + 1; i < d.b; i++) L += Math.hypot(X[3 * i] - X[3 * i - 3], X[3 * i + 1] - X[3 * i - 2], X[3 * i + 2] - X[3 * i - 1]); return L / (d.h * (d.b - d.a - 1)) - 1 > (st.trek.rek ?? 0.02); };
    for (let i = 0; i < 4000; i++) {
      if (nog > 0) { const v = Math.min(nog, 0.012); nog -= v; mee.forEach((w, t) => { const d = deel.at(t - mee.length); for (const j of [d.b - 1, d.b - 2]) w.forEach((m, c) => { X[3 * j + c] += (m / heleWeg) * v; });
        for (let j = d.b - 3; j > d.b - sleep / d.h && j > d.a + 1; j--) w.forEach((m, c) => { X[3 * j + c] += (m / heleWeg) * v; }); if (st.trek.geef) d.h += (st.trek.geef * v) / heleWeg / (d.b - d.a - 1); }); }
      if (samen && i < TEL) for (const j of houd) if (Math.abs(X[3 * j]) > 5) X[3 * j + 1] *= samen ** (1 / TEL);
      for (const d of deel) d.strak = gespannen(d);      // each rope is taken in until it is tight itself
      sim.stap(duw, { rondes: 25, krimp: 0.0008, plat: st.trek.plat ?? 0, pennen: (st.trek.pen ?? []).map(([x, y, pr, dx = 0, dy = 0]) => { const g = heleWeg ? 1 - nog / heleWeg : 1; return [x + g * dx, y + g * dy, pr]; }) });
      if (i % 3 === 2) deel.forEach((d) => sim.verdeel(d));       // the rope slides freely through the knot
      if (i % 4 === 0) { alle.push(opname()); if (dicht && nog <= 0 && (!samen || i >= TEL) && deel.every(gespannen)) break; yield uit; }
    }
    // shapes evenly over the way the rope goes
    const weg = [0]; for (let i = 1; i < alle.length; i++) { let m = 0; alle[i].x.forEach((a, t) => { for (let j = 0; j < a.length; j += 3) m = Math.max(m, Math.hypot(a[j] - alle[i - 1].x[t][j], a[j + 1] - alle[i - 1].x[t][j + 1], a[j + 2] - alle[i - 1].x[t][j + 2])); }); weg.push(weg[i - 1] + m); }
    for (let b = 1; b <= n; b++) beelden.push(alle[Math.max(0, weg.findIndex((w) => w >= (weg.at(-1) * b) / n - 1e-9))]);
    for (const i of houd) sim.vast[i] = 0;
    leg.maat = sim.maat(); deel.forEach((d, t) => Object.assign(d, heel[t]));
  }
  return uit;
}
