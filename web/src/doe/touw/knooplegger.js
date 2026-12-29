// Lays a knot: turns what the hands do (./knoopvormen.js) into the shape of the rope at every moment. Each step gives
// the shape the hands make at a point of it, as control points and which of them is held; the rope is led there and
// put right by ./knoopsim.js, so it keeps its length and thickness and slides along where nobody holds it. The last
// step pulls the knot tight. Nothing here moves by itself, so nothing swings or trembles.
import { kromme, maakSim } from './knoopsim.js';

const H = 0.45;                         // distance between nodes, in diameters
const glad = (x) => x * x * (3 - 2 * x);
const af = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);

/** The point at place `i` of the control points; `i` may lie between two. */
const plek = (p, i) => { const j = i < 0 ? i + p.length : i; const a = Math.min(p.length - 1, Math.floor(j)); const b = Math.min(p.length - 1, a + 1); return p[a].map((v, k) => v + (j - a) * (p[b][k] - v)); };

/** Control points to a function of the distance along the rope from control point `anker`; straight on beyond both ends. */
function volg({ p, anker }) {
  const q = kromme(p); const s = [0];
  for (let i = 1; i < q.length; i++) s.push(s[i - 1] + af(q[i - 1], q[i]));
  const w = Math.min(anker * 24, s.length - 1); const w0 = Math.floor(w); const nul = s[w0] + (w - w0) * ((s[w0 + 1] ?? s[w0]) - s[w0]); const n = q.length;
  const rand = (a, b, d) => { const l = af(a, b) || 1; return a.map((v, k) => v + ((v - b[k]) / l) * d); };
  const f = (c) => {
    const t = c + nul;
    if (t <= 0) return rand(q[0], q[2], -t);
    if (t >= s[n - 1]) return rand(q[n - 1], q[n - 3], t - s[n - 1]);
    let a = 0; let b = n - 1; while (b - a > 1) { const m = (a + b) >> 1; if (s[m] <= t) a = m; else b = m; }
    const g = (t - s[a]) / (s[b] - s[a] || 1); return q[a].map((v, k) => v + g * (q[b][k] - v));
  };
  return { f, voor: nul, na: s[n - 1] - nul, bij: (i) => s[Math.min(s.length - 1, Math.round(i * 24))] - nul };
}

/**
 * How the rope grows. The nodes hang on the held point, so when more rope comes into the knot they all slide along. In the
 * picture what lies there already stays still, and the rope gets longer where the hand leads it: at the tip, or at the
 * top of a bight. This keeps, per rope, how far the lines of the strands are put back: per step { naden, terug }, the
 * places along the rope where it grows (from the held point), and how far every part between them has been put back.
 * Rope that is taken out again (pulling tight) does slide.
 */
function groeier(knoop, st, t, deel, vast, nul, nulLijn) {
  const tip = st.houd === 'tip'; const eind = knoop.eind?.[t]; const v0 = [st.vorm(0)].flat()[t];
  if (eind === 'dicht' || st.houd === 'midden' || (!tip && v0.anker === 0)) return () => null;
  const c0 = tip ? 0 : (vast - deel.a - nul) * deel.h; let voor = 0; let na = 0;
  return (vorm, lijn) => {
    voor = Math.max(voor, lijn.voor - nulLijn.voor);
    if (tip) return { naden: [], terug: [voor] };
    if (!eind) na = Math.max(na, lijn.na - nulLijn.na);      // a tip that nobody holds is drawn along
    const plekken = (st.hand ?? []).map((k) => lijn.bij(typeof k === 'string' ? vorm[k] : k)); if (!plekken.length || t) plekken.splice(0, 9, 0);
    const [l, r] = [Math.min(...plekken), Math.max(...plekken)];
    if (l > 0.5) return { naden: [c0 + r], terug: [0, -na] };      // all of it on one side of the held point
    if (r < -0.5) return { naden: [c0 + l], terug: [voor, 0] };
    return r - l < 1 ? { naden: [c0], terug: [voor, -na] } : { naden: [c0 + l, c0 + r], terug: [voor, 0, -na] };
  };
}

/**
 * @param knoop from ./knoopvormen.js
 * A generator, so a slow phone can do it bit by bit: each `next()` gives the same object, with more shapes in it.
 * @returns {{ beelden: { x: Float32Array[], h: number[] }[], grens: number[], nul: number[], fout: number[], handen }}
 *   `groei`: per shape and rope what groeier() says of every step so far
 *   the shapes, the index of the shape at the end of each step, per rope the node that is place 0, and per step how
 *   far the rope ended from where the hands meant it (diameters); `handen`: per shape the points where a hand holds the rope
 */
/** Out of a solid thing: a barrel (`ton`: { r, y0, y1 }, upright) or a plank along x (`plank`: { x0, x1, y, z }, half
 *  its thickness and its width) or a fixed ring (`ring`: { x, R, r, kant }, turned over round x), or a hook (`haak`: { p, r },
 *  its middle line in the plane of the picture). A node inside goes to the nearest side. */
function uitLijf({ ton, plank, ring, haak }) {
  const m = 0.5;
  if (haak) return (X, vast) => {
    // a bent bar: away from the nearest point of its middle line
    const { p, r } = haak; const wijd = r + m;
    for (let i = 0; i < X.length; i += 3) {
      const [x, y, z] = [X[i], X[i + 1], X[i + 2]]; if (vast?.[i / 3] || Math.abs(z) >= wijd || Math.abs(x) > 6 || y < -5) continue;
      let best = 1e9; let bx = 0; let by = 0;
      for (let k = 1; k < p.length; k++) {
        const [ax, ay] = p[k - 1]; const ux = p[k][0] - ax; const uy = p[k][1] - ay; const t = Math.min(1, Math.max(0, ((x - ax) * ux + (y - ay) * uy) / (ux * ux + uy * uy))); const [qx, qy] = [ax + t * ux, ay + t * uy]; const d = (x - qx) ** 2 + (y - qy) ** 2;
        if (d < best) { best = d; bx = qx; by = qy; }
      }
      const d = Math.sqrt(best + z * z) || 1e-9; if (d >= wijd) continue;
      const k = wijd / d; X[i] = bx + (x - bx) * k; X[i + 1] = by + (y - by) * k; X[i + 2] = z * k;
    }
  };
  if (ring) return (X, vast) => {
    const [c, s] = [Math.cos(ring.kant), Math.sin(ring.kant)];
    for (let i = 0; i < X.length; i += 3) {
      const a = X[i] - ring.x; if (vast?.[i / 3] || Math.abs(a) > ring.R + ring.r + m) continue;
      const b = X[i + 1] * c + X[i + 2] * s; const l = Math.hypot(a, b) || 1e-9; const q = [ring.x + (ring.R * a) / l, (ring.R * b * c) / l, (ring.R * b * s) / l];
      const d = Math.hypot(X[i] - q[0], X[i + 1] - q[1], X[i + 2] - q[2]) || 1e-9; const k = (ring.r + m) / d; if (k <= 1) continue;
      for (let j = 0; j < 3; j++) X[i + j] = q[j] + (X[i + j] - q[j]) * k;
    }
  };
  if (ton) return (X, vast) => {
    for (let i = 0; i < X.length; i += 3) {
      const y = X[i + 1]; if (vast?.[i / 3] || y <= ton.y0 - m || y >= ton.y1 + m) continue;
      const l = Math.hypot(X[i], X[i + 2]); const zij = ton.r + m - l; if (zij <= 0) continue;
      const op = ton.y1 + m - y; const neer = y - ton.y0 + m;
      if (zij <= Math.min(op, neer) && l > 1e-6) { X[i] *= (l + zij) / l; X[i + 2] *= (l + zij) / l; } else X[i + 1] += op < neer ? op : -neer;
    }
  };
  if (plank) return (X, vast) => {
    for (let i = 0; i < X.length; i += 3) {
      const [x, y, z] = [X[i], X[i + 1], X[i + 2]]; if (vast?.[i / 3]) continue;
      const weg = [[plank.x1 + m - x, 0, 1], [plank.y + m - y, 1, 1], [plank.y + m + y, 1, -1], [plank.z + m - z, 2, 1], [plank.z + m + z, 2, -1]];
      if (x < plank.x0 || weg.some(([d]) => d <= 0)) continue;
      const [d, k, r] = weg.reduce((a, b) => (b[0] < a[0] ? b : a)); X[i + k] += d * r;
    }
  };
  return null;
}
const klemf = (x) => Math.min(1, Math.max(0, x));

export function* leg(knoop) {
  const { stappen, r = [0.5] } = knoop; const paal = knoop.paal ? { ...knoop.paal } : null;
  const touwen = r.length;
  const eerst = stappen[0].vorm(0); const lijnen = (Array.isArray(eerst) ? eerst : [eerst]).map(volg);
  const voor = knoop.voor ?? 75; const na = knoop.na ?? 75;
  const nul = []; const start = [];
  for (let t = 0; t < touwen; t++) {
    // a rope with a tip ends where its first shape ends
    const [v, w] = [Math.round((['dicht', 'beide'].includes(knoop.eind?.[t]) ? lijnen[t].voor : voor) / H), Math.round((knoop.eind?.[t] ? lijnen[t].na : na) / H)];
    nul.push(v); start.push({ r: r[t], x: Array.from({ length: v + w + 1 }, (_, i) => lijnen[t].f((i - v) * H)) });
  }
  const sim = maakSim({ touwen: start, paal, buig: knoop.buig ?? 0.75, glad: 0.12 });
  const { X, deel } = sim;
  let vingers = knoop.vingers ? { draai: 0, uit: 0, kantel: 0, ...stappen[0].vingers?.(0) } : undefined;      // how the two fingers are turned
  // a cleat is solid: horns along x (radius 1, 8.2 to each side) and an oval foot below them
  const buitenKikker = () => {
    for (let i = 0; i < X.length / 3; i++) {
      const [x, y, z] = [X[3 * i], X[3 * i + 1], X[3 * i + 2]]; const ex = Math.sign(x) * Math.max(0, Math.abs(x) - 8.2);
      const d = Math.hypot(ex, y, z); if (d < 1.54 && d > 1e-6) { const m = 1.54 / d; X[3 * i] += ex * (m - 1); X[3 * i + 1] = y * m; X[3 * i + 2] = z * m; }
      if (z < -0.6) { const e = Math.hypot(x / 4.1, y / 1.85); if (e < 1 && e > 1e-6) { X[3 * i] = x / e; X[3 * i + 1] = y / e; } }
    }
  };
  const lijf = uitLijf(knoop);
  /** More of a rope comes in: its nodes move on along the line they are on, so what lies still keeps its shape. */
  const schuifDoor = (d, meer) => {
    if (Math.abs(meer) < 1e-6) return; const q = X.slice(3 * d.a, 3 * d.b); const m = d.b - d.a;
    for (let i = 0; i < m; i++) { const s = i + meer / d.h; const j = Math.min(m - 2, Math.max(0, Math.floor(s))); const g = s - j; for (let k = 0; k < 3; k++) {
        const p1 = q[3 * j + k]; const p2 = q[3 * j + 3 + k]; if (g < 0 || g > 1) { X[3 * (d.a + i) + k] = p1 + g * (p2 - p1); continue; }
        const p0 = j ? q[3 * j - 3 + k] : 2 * p1 - p2; const p3 = j + 2 < m ? q[3 * j + 6 + k] : 2 * p2 - p1;
        X[3 * (d.a + i) + k] = 0.5 * (2 * p1 + (p2 - p0) * g + (2 * p0 - 5 * p1 + 4 * p2 - p3) * g * g + (3 * p1 - p0 - 3 * p2 + p3) * g * g * g);
      } }
  };
  // `groeit`: how much of each rope there is up to its tip, for schuifDoor()
  let toevoer = knoop.groeit ? lijnen.map((l) => l.voor) : undefined;
  const beeld = () => ({ x: deel.map((d) => Float32Array.from(X.subarray(3 * d.a, 3 * d.b))), h: deel.map((d) => d.h), top: paal?.top, vingers });
  const beelden = [beeld()]; const fout = [];
  const grens = []; stappen.forEach((st, i) => grens.push((grens[i - 1] ?? 0) + st.beelden));
  const uit = { beelden, grens, nul, fout, handen: [[]], groei: [deel.map(() => [])] }; yield uit; let gegroeid = uit.groei[0];

  for (const st of stappen) {
    const n = st.beelden;
    if (st.stil) { for (let b = 0; b < n; b++) beelden.push(beelden.at(-1)); fout.push(0); yield uit; continue; }      // the rope lies still: something else is done
    if (st.trek) { yield* strak(st, n); fout.push(0); continue; }
    // which place on each rope is held: the node nearest to the held point as the step begins
    const v0 = [st.vorm(0)].flat(); const vast = v0.map((v, t) => {
      if (st.houd === 'tip') return deel[t].b - 1;
      if (st.houd === 'midden') return deel[t].a + nul[t];
      const a = plek(v.p, v.anker); let best = 0; let d = 1e9;
      for (let i = deel[t].a; i < deel[t].b; i++) { const e = Math.hypot(X[3 * i] - a[0], X[3 * i + 1] - a[1], X[3 * i + 2] - a[2]); if (e < d) { d = e; best = i; } }
      return best;
    });
    const eerste = v0.map(volg); const groei = v0.map((_, t) => groeier(knoop, st, t, deel[t], vast[t], nul[t], eerste[t])); const klaar = gegroeid;
    let ver = 0;
    for (let b = 1; b <= n; b++) {
      for (let k = 1; k <= 5; k++) {
        const f = (b - 1 + k / 5) / n;
        if (st.stok) paal.top = st.stok[0] + klemf((f - 0.35) / 0.65) * (st.stok[1] - st.stok[0]);      // the stick comes in from the left
        const doel = [st.vorm(st.recht ? f : glad(f))].flat().map(volg);
        if (toevoer) { doel.forEach((d, t) => schuifDoor(deel[t], d.voor - toevoer[t])); toevoer = doel.map((d) => d.voor); }
        sim.stap(() => {
          deel.forEach((d, t) => { for (let i = d.a; i < d.b; i++) { const q = doel[t].f((i - vast[t]) * d.h); for (let c = 0; c < 3; c++) X[3 * i + c] += 0.4 * (q[c] - X[3 * i + c]); } });
          if (knoop.kikker) buitenKikker();
        }, { rondes: 8, buiten: lijf });
        if (knoop.kikker) buitenKikker();
        if (b === n && k === 5) deel.forEach((d, t) => { for (let i = d.a; i < d.b; i++) { const q = doel[t].f((i - vast[t]) * d.h); if (Math.hypot(q[0], q[1]) < 16) ver = Math.max(ver, Math.hypot(q[0] - X[3 * i], q[1] - X[3 * i + 1], q[2] - X[3 * i + 2])); } });
      }
      const vormen = [st.vorm(st.recht ? b / n : glad(b / n))].flat(); const nu = vormen[0];
      gegroeid = klaar.map((k, t) => { const g = groei[t](vormen[t], volg(vormen[t])); return g ? [...k, g] : k; }); uit.groei[beelden.length] = gegroeid;
      uit.handen[beelden.length] = (st.hand ?? []).map((k) => plek(nu.p, typeof k === 'string' ? nu[k] : k));
      if (vingers) vingers = { ...vingers, ...st.vingers?.(st.recht ? b / n : glad(b / n)) };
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
    // `knijp` [from, to, end]: the hitches at both sides, on the way in and on the way out between those distances from the
    // middle, are slid towards it until they are `end` away
    const { schuif, knijp } = st.trek; let dicht = !schuif && !knijp; const steken = [];
    if (knijp) for (const d of deel) for (const stap of [1, -1]) {
      const l = []; let i = stap > 0 ? d.a : d.b - 1; while (Math.abs(X[3 * i]) > knijp[1]) i += stap;
      for (; Math.abs(X[3 * i]) > knijp[0]; i += stap) l.push(i);
      steken.push(l);
    }
    const duw = knijp ? () => {
      dicht = true;
      for (const l of steken) { const m = l.reduce((t, i) => t + X[3 * i], 0) / l.length; if (Math.abs(m) > knijp[2]) { dicht = false; for (const i of l) X[3 * i] -= Math.sign(m) * 0.008; } }
    } : schuif ? () => {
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
      sim.stap(duw, { rondes: 25, krimp: 0.0008, buiten: lijf, plat: st.trek.plat ?? 0, pennen: (st.trek.pen ?? []).map(([x, y, pr, dx = 0, dy = 0]) => { const g = heleWeg ? 1 - nog / heleWeg : 1; return [x + g * dx, y + g * dy, pr]; }) });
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
