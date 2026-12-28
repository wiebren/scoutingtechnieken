// A rope as a line of nodes with a thickness, pulled tight without dynamics: every small step moves the ends a little,
// follows the shape the hands give it, smooths the bends, and then puts back what a rope may not do - become longer, bend sharper than it can, or go
// through itself or through a pole. The steps are far smaller than the rope is thick, so it can never pass through
// itself and the knot stays the knot it was. Lengths are in rope diameters; z is towards you.

const hyp = Math.hypot;

/** A centripetal Catmull-Rom curve through `punten` ([x, y, z]), 24 points for each stretch. */
export function kromme(punten) {
  const n = punten.length; const fijn = [];
  const at = (i) => (i < 0 ? punten[0].map((v, k) => 2 * v - punten[1][k]) : i >= n ? punten[n - 1].map((v, k) => 2 * v - punten[n - 2][k]) : punten[i]);
  const knik = (a, b) => Math.max(hyp(b[0] - a[0], b[1] - a[1], b[2] - a[2]) ** 0.5, 1e-4);
  for (let i = 0; i < n - 1; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const t1 = knik(p0, p1); const t2 = t1 + knik(p1, p2); const t3 = t2 + knik(p2, p3);
    for (let k = 0; k < 24; k++) {
      const t = t1 + ((t2 - t1) * k) / 24;
      const m = (a, b, ta, tb) => a.map((v, q) => ((tb - t) * v + (t - ta) * b[q]) / (tb - ta));
      const a1 = m(p0, p1, 0, t1); const a2 = m(p1, p2, t1, t2); const a3 = m(p2, p3, t2, t3);
      fijn.push(m(m(a1, a2, 0, t2), m(a2, a3, t1, t3), t1, t2));
    }
  }
  fijn.push(punten[n - 1]);
  return fijn;
}

/** The same curve with its points at equal distances of about `h`. */
export function gelijk(q, h) {
  const s = [0];
  for (let i = 1; i < q.length; i++) s.push(s[i - 1] + hyp(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1], q[i][2] - q[i - 1][2]));
  const n = Math.max(2, Math.round(s.at(-1) / h)); const uit = []; let j = 0;
  for (let i = 0; i <= n; i++) {
    const d = (s.at(-1) * i) / n;
    while (j < q.length - 2 && s[j + 1] < d) j++;
    const f = (d - s[j]) / (s[j + 1] - s[j] || 1);
    uit.push(q[j].map((v, k) => v + f * (q[j + 1][k] - v)));
  }
  return uit;
}

/**
 * The ropes and what they are tied to.
 * @param touwen [{ x: [[x, y, z]...], r }] node positions at equal distances, and the radius (0.5 = the unit rope)
 * @param paal { y, z, r } a pole along x, or null; with `top` it stops at that x
 * @param buig how sharp a bend may be: the smallest radius of the centre line, in diameters of that rope
 */
export function maakSim({ touwen, paal = null, buig = 0.8, glad = 0.25 }) {
  const N = touwen.reduce((a, t) => a + t.x.length, 0);
  const X = new Float64Array(3 * N); const R = new Float64Array(N); const T = new Int32Array(N);
  const vast = new Uint8Array(N); const W = new Float64Array(N).fill(1);
  const deel = []; let o = 0;
  touwen.forEach((t, k) => {
    t.x.forEach((p, i) => { X.set(p, 3 * (o + i)); R[o + i] = t.r; T[o + i] = k; });
    let L = 0; for (let i = 1; i < t.x.length; i++) L += hyp(...t.x[i].map((v, q) => v - t.x[i - 1][q]));
    const h = L / (t.x.length - 1);
    // the distance between nodes two apart in the sharpest bend
    const rho = buig * 2 * t.r; const hoek = Math.min(h / (2 * rho), 0.7);
    deel.push({ r: t.r, a: o, b: o + t.x.length, h, min2: 2 * h * Math.cos(hoek), ver: Math.ceil((Math.PI * rho * 0.95) / h) });
    o += t.x.length;
  });
  let paren = [];
  const zoek = (extra) => {
    // pairs of nodes that may touch soon; neighbours along the rope only from half a sharpest turn on
    paren = []; const cel = new Map(); const c = 2 * Math.max(...R) + extra;
    for (const dd of deel) for (let i = dd.a; i < dd.b; i++) {
      const [a, b, d] = [Math.floor(X[3 * i] / c), Math.floor(X[3 * i + 1] / c), Math.floor(X[3 * i + 2] / c)];
      for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) for (let w = -1; w < 2; w++) {
        for (const j of cel.get(`${a + u},${b + v},${d + w}`) ?? []) {
          if (T[i] === T[j] && i - j < deel[T[i]].ver) continue;
          const m = R[i] + R[j] + extra;
          if (hyp(X[3 * i] - X[3 * j], X[3 * i + 1] - X[3 * j + 1], X[3 * i + 2] - X[3 * j + 2]) < m) paren.push(j, i);
        }
      }
      const k = `${a},${b},${d}`; if (!cel.has(k)) cel.set(k, []); cel.get(k).push(i);
    }
  };
  /** Move two nodes to a distance; `soort` 0 always, 1 only when closer. Heavy nodes (held) stay. */
  const afstand = (i, j, d, kleiner, stijf = 1) => {
    const [a, b] = [3 * i, 3 * j]; const dx = X[b] - X[a]; const dy = X[b + 1] - X[a + 1]; const dz = X[b + 2] - X[a + 2];
    const l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-9;
    if (kleiner && l >= d) return;
    const wi = vast[i] ? 0 : W[i]; const wj = vast[j] ? 0 : W[j]; if (!wi && !wj) return;
    const f = (stijf * (l - d)) / l / (wi + wj);
    X[a] += dx * f * wi; X[a + 1] += dy * f * wi; X[a + 2] += dz * f * wi;
    X[b] -= dx * f * wj; X[b + 1] -= dy * f * wj; X[b + 2] -= dz * f * wj;
  };
  let teller = 0;
  /** One step: `beweeg(X)` moves what is held; then smooth and put right. */
  function stap(beweeg, { rondes = 30, plat = 0, krimp = 0, pennen = [], buiten = null } = {}) {
    if (krimp) for (const d of deel) {
      if (d.strak) continue;
      d.h *= 1 - krimp; const rho = buig * 2 * d.r;
      d.min2 = 2 * d.h * Math.cos(Math.min(d.h / (2 * rho), 0.7)); d.ver = Math.ceil((Math.PI * rho * 0.95) / d.h);
    }
    if (teller++ % 8 === 0) zoek(0.5);
    beweeg?.(X);
    const oud = X.slice();
    for (const d of deel) for (let i = d.a + 1; i < d.b - 1; i++) {
      if (vast[i]) continue;
      for (let k = 0; k < 3; k++) {
        // towards the smooth line through the neighbours: the fourth difference where there is room, else the second
        const q = 3 * i + k;
        const v = i > d.a + 1 && i < d.b - 2
          ? (4 * (oud[q - 3] + oud[q + 3]) - oud[q - 6] - oud[q + 6]) / 6 - oud[q] : (oud[q - 3] + oud[q + 3]) / 2 - oud[q];
        X[q] += glad * v;
      }
      if (plat) X[3 * i + 2] *= 1 - plat;
    }
    for (let r = 0; r < rondes; r++) {
      for (const d of deel) {
        for (let i = d.a; i + 2 < d.b; i++) afstand(i, i + 2, d.min2, true, 0.6);
        if (r % 2) for (let i = d.a; i + 1 < d.b; i++) afstand(i, i + 1, d.h, false);
        else for (let i = d.b - 2; i >= d.a; i--) afstand(i, i + 1, d.h, false);
      }
      for (let k = 0; k < paren.length; k += 2) afstand(paren[k], paren[k + 1], R[paren[k]] + R[paren[k + 1]], true);
      // pegs towards you, for a loop to stay round
      for (const [px, py, pr] of pennen) for (let i = 0; i < N; i++) {
        const dx = X[3 * i] - px; const dy = X[3 * i + 1] - py; const l = hyp(dx, dy) || 1e-9; const m = pr + R[i];
        if (l < m && !vast[i]) { X[3 * i] = px + (dx * m) / l; X[3 * i + 1] = py + (dy * m) / l; }
      }
      if (buiten) buiten(X, vast);
      if (paal) for (let i = 0; i < N; i++) {
        if (vast[i] || X[3 * i] > (paal.top ?? 1e9)) continue;
        const dy = X[3 * i + 1] - paal.y; const dz = X[3 * i + 2] - paal.z; const l = hyp(dy, dz) || 1e-9; const m = paal.r + R[i];
        if (l < m) { X[3 * i + 1] = paal.y + (dy * m) / l; X[3 * i + 2] = paal.z + (dz * m) / l; }
      }
    }
  }
  /** The nodes of a rope at equal distances again along the line they are on: the rope slides, its shape stays. */
  function verdeel(d) {
    const n = d.b - d.a; const q = X.slice(3 * d.a, 3 * d.b); const s = new Float64Array(n);
    for (let i = 1; i < n; i++) s[i] = s[i - 1] + hyp(q[3 * i] - q[3 * i - 3], q[3 * i + 1] - q[3 * i - 2], q[3 * i + 2] - q[3 * i - 1]);
    for (let i = 1, j = 0; i < n - 1; i++) {
      const c = (s[n - 1] * i) / (n - 1); while (s[j + 1] < c) j++;
      const f = (c - s[j]) / (s[j + 1] - s[j] || 1);
      for (let k = 0; k < 3; k++) X[3 * (d.a + i) + k] = q[3 * j + k] + f * (q[3 * j + 3 + k] - q[3 * j + k]);
    }
  }
  return {
    X, N, verdeel, deel, vast, W, stap,
    /** How much the ropes are stretched at the worst place, and how deep they are in each other (0 = just touching). */
    maat() {
      let rek = 0; let diep = 0; let gem = 0;
      for (const d of deel) for (let i = d.a; i + 1 < d.b; i++) rek = Math.max(rek, hyp(X[3 * i] - X[3 * i + 3], X[3 * i + 1] - X[3 * i + 4], X[3 * i + 2] - X[3 * i + 5]) / d.h - 1);
      // the stretch over a whole rope: how tight it is
      for (const d of deel) {
        let L = 0; for (let i = d.a; i + 1 < d.b; i++) L += hyp(X[3 * i] - X[3 * i + 3], X[3 * i + 1] - X[3 * i + 4], X[3 * i + 2] - X[3 * i + 5]);
        gem = Math.max(gem, L / d.h / (d.b - d.a - 1) - 1);
      }
      zoek(0);
      for (let k = 0; k < paren.length; k += 2) { const [i, j] = [3 * paren[k], 3 * paren[k + 1]]; diep = Math.max(diep, R[i / 3] + R[j / 3] - hyp(X[i] - X[j], X[i + 1] - X[j + 1], X[i + 2] - X[j + 2])); }
      zoek(0.5);
      return { rek, diep, gem };
    },
    knopen: () => deel.map((d) => Array.from({ length: d.b - d.a }, (_, i) => [X[3 * (d.a + i)], X[3 * (d.a + i) + 1], X[3 * (d.a + i) + 2]])),
  };
}
