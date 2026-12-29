// Drawings for touw en knopen: each knot as it looks when it is done, not the steps (those come from the knopen side
// project later, with the same ABOK numbers). See ../plaatjes.js and ./basis.js; the colours are in ./touw.css.
//
// All knots are drawn with one helper, `knoop()`, so they look like one family. A rope is a smooth line through a
// few points; it is drawn as a thick band with a dark edge, a body and a lighter core. Where two parts cross, the
// part that lies on top is drawn again over the other, so you always see which one goes over. Which one that is
// comes from `z` in the points: at a crossing the part with the higher z is on top (each crossing is listed by
// `kruisingen()`, which scripts can use to check a drawing). A pole or a ring is a "rope" of its own (soort 'paal',
// 'ring'), so a turn around a pole goes behind it where its z is lower than the pole's (0).
import { r1, svg, tekst } from './basis.js';
import STANDEN from './knoopstanden.js';
import { plattingen } from './plattingen.js';
import SPLITSEN from './splitsen.js';

// ---- the rope helper ----

/** Points along a centripetal Catmull-Rom curve through the control points [x, y, z?]; z is interpolated. */
function bocht(punten, dicht) {
  const p = punten.map(([x, y, z = 0]) => ({ x, y, z }));
  const n = p.length;
  const uit = [];
  const knik = (a, b) => Math.max(Math.hypot(b.x - a.x, b.y - a.y) ** 0.5, 1e-3);
  const laatste = dicht ? n : n - 1;
  for (let i = 0; i < laatste; i++) {
    const p1 = p[i]; const p2 = p[(i + 1) % n];
    const p0 = dicht ? p[(i - 1 + n) % n] : i > 0 ? p[i - 1] : { x: 2 * p1.x - p2.x, y: 2 * p1.y - p2.y };
    const p3 = dicht ? p[(i + 2) % n] : i + 2 < n ? p[i + 2] : { x: 2 * p2.x - p1.x, y: 2 * p2.y - p1.y };
    const t0 = 0; const t1 = t0 + knik(p0, p1); const t2 = t1 + knik(p1, p2); const t3 = t2 + knik(p2, p3);
    const stappen = Math.max(4, Math.ceil(Math.hypot(p2.x - p1.x, p2.y - p1.y) / 2.5));
    for (let k = 0; k < stappen; k++) {
      const t = t1 + ((t2 - t1) * k) / stappen;
      const m = (a, b, ta, tb) => ({ x: ((tb - t) * a.x + (t - ta) * b.x) / (tb - ta), y: ((tb - t) * a.y + (t - ta) * b.y) / (tb - ta) });
      const a1 = m(p0, p1, t0, t1); const a2 = m(p1, p2, t1, t2); const a3 = m(p2, p3, t2, t3);
      const b1 = m(a1, a2, t0, t2); const b2 = m(a2, a3, t1, t3);
      const c = m(b1, b2, t1, t2);
      uit.push({ x: c.x, y: c.y, z: p1.z + ((p2.z - p1.z) * k) / stappen });
    }
  }
  if (dicht) uit.push({ ...uit[0] });
  else uit.push({ x: p[n - 1].x, y: p[n - 1].y, z: p[n - 1].z });
  let s = 0;
  uit.forEach((q, i) => { if (i) s += Math.hypot(q.x - uit[i - 1].x, q.y - uit[i - 1].y); q.s = s; });
  return uit;
}

/** Where segment a1-a2 crosses b1-b2: the fractions along both, or null. */
function snij(a1, a2, b1, b2) {
  const dx = a2.x - a1.x; const dy = a2.y - a1.y; const ex = b2.x - b1.x; const ey = b2.y - b1.y;
  const d = dx * ey - dy * ex;
  if (Math.abs(d) < 1e-9) return null;
  const u = ((b1.x - a1.x) * ey - (b1.y - a1.y) * ex) / d;
  const v = ((b1.x - a1.x) * dy - (b1.y - a1.y) * dx) / d;
  const e = 1e-7;
  return u > -e && u < 1 + e && v > -e && v < 1 + e ? [u, v] : null;
}

const STANDAARD_DIK = { paal: 26, tros: 24, kikker: 18, ton: 110, kern: 24, ring: 7, garen: 3.2 };

/** The strands of a drawing, sampled. */
function strengen(def) {
  return def.strengen.map((st, nr) => {
    const dik = st.dik ?? STANDAARD_DIK[st.soort] ?? 11;
    const q = bocht(st.p, st.dicht);
    return { ...st, nr, dik, q, lengte: q.at(-1).s, soort: st.soort ?? 'a' };
  });
}

/** Every crossing in a drawing: which strands, where along each (s), and which one is on top. */
export function kruisingen(def, al = strengen(def)) {
  const uit = [];
  for (const A of al) for (const B of al) {
    if (B.nr < A.nr) continue;
    const zelf = A === B;
    for (let i = 0; i < A.q.length - 1; i++) {
      const a1 = A.q[i]; const a2 = A.q[i + 1];
      for (let j = zelf ? i + 2 : 0; j < B.q.length - 1; j++) {
        const b1 = B.q[j]; const b2 = B.q[j + 1];
        if (zelf) {
          const afstand = Math.abs(b1.s - a1.s);
          if (afstand < 1.6 * A.dik || (A.dicht && A.lengte - afstand < 1.6 * A.dik)) continue;
        }
        if (Math.max(a1.x, a2.x) < Math.min(b1.x, b2.x) || Math.max(b1.x, b2.x) < Math.min(a1.x, a2.x)) continue;
        if (Math.max(a1.y, a2.y) < Math.min(b1.y, b2.y) || Math.max(b1.y, b2.y) < Math.min(a1.y, a2.y)) continue;
        const r = snij(a1, a2, b1, b2);
        if (!r) continue;
        const [u, v] = r;
        const sa = a1.s + u * (a2.s - a1.s); const sb = b1.s + v * (b2.s - b1.s);
        if (uit.some((k) => k.a === A.nr && k.b === B.nr && Math.abs(k.sa - sa) < 2 && Math.abs(k.sb - sb) < 2)) continue;
        const za = a1.z + u * (a2.z - a1.z); const zb = b1.z + v * (b2.z - b1.z);
        const hoek = Math.abs(((a2.x - a1.x) * (b2.y - b1.y) - (a2.y - a1.y) * (b2.x - b1.x))
          / (Math.hypot(a2.x - a1.x, a2.y - a1.y) * Math.hypot(b2.x - b1.x, b2.y - b1.y)));
        uit.push({ a: A.nr, b: B.nr, sa, sb, za, zb, sin: hoek, x: a1.x + u * (a2.x - a1.x), y: a1.y + u * (a2.y - a1.y) });
      }
    }
  }
  if (def.afwisselend) wissel(uit, al);
  return uit;
}

/** For an alternating knot (Turkse knoop, karaaksteek): over, under, over, ... along each strand in turn. */
function wissel(lijst, al) {
  const langs = [];
  for (const k of lijst) { langs.push({ k, st: k.a, s: k.sa, kant: 'a' }); langs.push({ k, st: k.b, s: k.sb, kant: 'b' }); }
  for (const st of al) {
    const hier = langs.filter((l) => l.st === st.nr).sort((x, y) => x.s - y.s);
    let boven = st.afwisselendBegin ?? true;
    const al1 = hier.find((l) => l.k.boven !== undefined);
    if (al1) boven = (al1.k.boven === al1.kant) === (hier.indexOf(al1) % 2 === 0);
    hier.forEach((l, i) => {
      const hierBoven = i % 2 === 0 ? boven : !boven;
      if (l.k.boven === undefined) l.k.boven = hierBoven ? l.kant : l.kant === 'a' ? 'b' : 'a';
    });
  }
  for (const k of lijst) { k.za = k.boven === 'a' ? 1 : -1; k.zb = -k.za; }
}

/** The part of a strand from s1 to s2 (s may wrap around on a closed strand). */
function stuk(st, s1, s2) {
  const q = st.q; const L = st.lengte;
  if (st.dicht && (s1 < 0 || s2 > L)) {
    if (s1 < 0) return [...stuk(st, s1 + L, L), ...stuk(st, 0, s2).slice(1)];
    return [...stuk(st, s1, L), ...stuk(st, 0, s2 - L).slice(1)];
  }
  s1 = Math.max(0, s1); s2 = Math.min(L, s2);
  const punt = (s) => {
    let i = q.findIndex((p) => p.s >= s);
    if (i <= 0) return q[Math.max(i, 0)];
    const a = q[i - 1]; const b = q[i]; const f = (s - a.s) / (b.s - a.s || 1);
    return { x: a.x + f * (b.x - a.x), y: a.y + f * (b.y - a.y), s };
  };
  return [punt(s1), ...q.filter((p) => p.s > s1 && p.s < s2), punt(s2)];
}

const pad = (pts) => `M${pts.map((p) => `${r1(p.x)} ${r1(p.y)}`).join('L')}`;

/** A piece of rope: edge, body and core (a pole and a ring have their own look, in ./touw.css). For a piece that
 *  lies on the same rope below (over a crossing, or in front of a pole), `binnen` is the same piece a little longer:
 *  body and core run on over the rope below, which hides the seam where the edge stops. */
function band(st, pts, metEind = { begin: false, eind: false }, binnen = pts) {
  if (st.streng) return strengBand(st, pts, metEind, binnen);
  const k = st.soort;
  const d = pad(binnen);
  let uit = `<path d="${pad(pts)}" class="tw-rand ${k}" stroke-width="${st.dik}"/><path d="${d}" class="tw-lijf ${k}" stroke-width="${r1(st.dik - (st.dik > 6 ? 3 : 1.4))}"/>`;
  if (k !== 'garen' && !st.effen) uit += `<path d="${d}" class="tw-kern ${k}" stroke-width="${r1(st.dik * (k === 'paal' ? 0.12 : 0.28))}"/>`;
  if (metEind.begin && st.begin === 'eind') uit += tamp(st, pts[0], pts[Math.min(3, pts.length - 1)]);
  if (metEind.eind && st.eind === 'eind') uit += tamp(st, pts.at(-1), pts[Math.max(pts.length - 4, 0)]);
  return uit;
}

/** The same piece in the look of the animations (../doe/touw/knoop3d.js): one flat colour with a thin edge, the lines
 *  between the strands, a light spot where the rope catches the light from the top left, one dark band at the tip. */
const SLAG = 2.1;                      // a strand goes round once in this many times the thickness
const LICHT = [-0.16, -0.24];
function strengBand(st, pts, metEind, binnen) {
  const { soort: k, dik } = st; const R = dik / 2; const L = st.lengte;
  let uit = ''; let q = binnen;
  // a rounded tip: the last bit of the rope is the cap
  const kap = (p, straal, klasse) => `<circle cx="${r1(p.x)}" cy="${r1(p.y)}" r="${r1(straal)}" class="${klasse} ${k}"/>`;
  const einden = [[metEind.begin && st.begin === 'eind', pts[0], 0], [metEind.eind && st.eind === 'eind', pts.at(-1), L]].filter(([aan]) => aan);
  const rand = Math.max(st.fijn ? 0.6 : 1.1, dik * 0.095);
  for (const [, p] of einden) uit += kap(p, R, 'tw-rand-vul') + kap(p, R - rand, 'tw-lijf-vul');
  const d = pad(q);
  uit += `<path d="${pad(pts)}" class="tw-rand ${k}" stroke-width="${dik}"/><path d="${d}" class="tw-lijf ${k}" stroke-width="${r1(dik - 2 * rand)}"/>`;
  // the point at place s, off the middle by `opzij` (-1..1, to the left of the way the rope goes)
  const n = q.length; const [van, tot] = [q[0].s, q[n - 1].s]; let i = 1;
  const op = (s, opzij) => {
    while (i < n - 1 && q[i].s < s) i++; while (i > 1 && q[i - 1].s > s) i--;
    const a = q[i - 1]; const b = q[i]; const l = Math.hypot(b.x - a.x, b.y - a.y) || 1; const f = (s - a.s) / (b.s - a.s || 1);
    return { x: a.x + f * (b.x - a.x) + ((b.y - a.y) / l) * opzij * (R - rand * 0.8), y: a.y + f * (b.y - a.y) - ((b.x - a.x) / l) * opzij * (R - rand * 0.8), rx: (b.x - a.x) / l, ry: (b.y - a.y) / l };
  };
  if (k === 'garen' && st.effen) return uit;
  // the light: where the rope lies across the light, a spot on the side the light comes from
  let vlek = []; const licht = [];
  for (let s = van; s <= tot; s += Math.max(dik * 0.12, 0.8)) {
    const m = op(s, 0); const langs = m.rx * LICHT[0] + m.ry * LICHT[1]; const breed = 0.03 - langs * langs;
    if (breed > 0) vlek.push([s, m.ry * LICHT[0] - m.rx * LICHT[1], Math.sqrt(breed) * 0.55]);
    else if (vlek.length) { licht.push(vlek); vlek = []; }
  }
  if (vlek.length) licht.push(vlek);
  let glans = '';
  for (const v of licht) if (v.length > 2) glans += `${pad([...v.map(([s, o, b]) => op(s, o + b)), ...v.toReversed().map(([s, o, b]) => op(s, o - b))])}Z`;
  if (glans && !st.fijn) uit += `<path d="${glans}" class="tw-lichtvlek ${k}"/>`;
  // the lines between the strands, each half round the rope
  const spoed = SLAG * (st.spoed ?? 1); const om = st.slag ?? 1; const stap = (dik * spoed) / (st.delen ?? 3); let naden = '';
  for (let m = Math.floor(van / stap) - 1; m * stap < tot + stap; m++) {
    const lijn = [];
    // up to the very ends of the piece, so a line runs on in the next piece
    const [a0, a1] = [Math.max(-6, ((van - m * stap) * 24) / (spoed * dik)), Math.min(6, ((tot - m * stap) * 24) / (spoed * dik))];
    if (a0 < a1) for (const a of [a0, ...(st.fijn ? [-3, 0, 3] : [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5]).filter((v) => v > a0 && v < a1), a1]) lijn.push(op(m * stap + (a / 24) * spoed * dik, -om * Math.sin((a * Math.PI) / 12)));
    if (lijn.length > 1) naden += pad(lijn);
  }
  if (naden) uit += `<path d="${naden}" class="tw-naad-lijn ${k}" stroke-width="${r1(dik * 0.07)}"/>`;
  if (!st.kaal) for (const [, , s0] of einden) { const v = s0 ? [L - 0.8 * dik, L - 0.3 * dik] : [0.3 * dik, 0.8 * dik]; uit += `<path d="${pad(stuk(st, ...v))}" class="tw-rand ${k}" stroke-width="${dik}"/>`; }
  return uit;
}

/** A working end: rounded, with a whipping just behind the tip, so you see where the rope stops. */
function tamp(st, p, terug) {
  const k = st.soort; const r = st.dik / 2;
  const dx = p.x - terug.x; const dy = p.y - terug.y; const l = Math.hypot(dx, dy) || 1;
  const ux = dx / l; const uy = dy / l;
  let uit = `<circle cx="${r1(p.x)}" cy="${r1(p.y)}" r="${r1(r)}" class="tw-rand-vul ${k}"/><circle cx="${r1(p.x)}" cy="${r1(p.y)}" r="${r1(r - 1.5)}" class="tw-lijf-vul ${k}"/>`;
  if (st.dik >= 8) {
    for (const terugAf of [0.9, 1.5]) {
      const cx = p.x - ux * r * terugAf; const cy = p.y - uy * r * terugAf;
      uit += `<path d="M${r1(cx - uy * r)} ${r1(cy + ux * r)}L${r1(cx + uy * r)} ${r1(cy - ux * r)}" class="tw-takel ${k}"/>`;
    }
  }
  return uit;
}

/** A thin line with an arrowhead, for the direction you pull in. */
export function pijl([x1, y1], [x2, y2], klasse = '') {
  const l = Math.hypot(x2 - x1, y2 - y1); const ux = (x2 - x1) / l; const uy = (y2 - y1) / l;
  const a = [x2 - ux * 8 - uy * 4.5, y2 - uy * 8 + ux * 4.5]; const b = [x2 - ux * 8 + uy * 4.5, y2 - uy * 8 - ux * 4.5];
  return `<path d="M${r1(x1)} ${r1(y1)}L${r1(x2 - ux * 4)} ${r1(y2 - uy * 4)}" class="tw-pijl ${klasse}"/><path d="M${r1(a[0])} ${r1(a[1])}L${r1(x2)} ${r1(y2)}L${r1(b[0])} ${r1(b[1])}Z" class="tw-pijlpunt ${klasse}"/>`;
}

/** A name with a thin line to what it names. */
function label({ t, x, y, naar, anker = 'middle', maat = 11 }) {
  let uit = '';
  if (naar) {
    const [nx, ny] = naar;
    uit += `<path d="M${r1(x)} ${r1(y + (ny > y ? 3 : -8))}L${r1(nx)} ${r1(ny)}" class="tw-wijs"/><circle cx="${r1(nx)}" cy="${r1(ny)}" r="1.8" class="tw-wijs-punt"/>`;
  }
  return uit + tekst(x, y, t, { maat, anker, klasse: 'stil' });
}

/** The inside of a knot drawing (without the <svg> around it), so a drawing can hold several knots. */
function knoopBinnen(def) {
  const al = strengen(def);
  const lijst = kruisingen(def, al);
  const isPaal = (st) => ['paal', 'tros', 'kikker', 'ton', 'kern'].includes(st.soort);
  const palen = al.filter(isPaal);
  const touwen = al.filter((st) => !isPaal(st));
  // A piece of a strand from s1 to s2: as the whole strand, or with round caps that sit on the same rope below.
  const deel = (st, s1, s2, los) => {
    if (!los) return band(st, stuk(st, s1, s2), { begin: s1 <= 0, eind: s2 >= st.lengte });
    const verleng = (e) => stuk(st, s1 - (s1 > 0 || st.dicht ? e : 0), s2 + (s2 < st.lengte || st.dicht ? e : 0));
    return band(st, verleng(def.alles ? 0.2 : 0.8), { begin: !st.dicht && s1 <= 0, eind: !st.dicht && s2 >= st.lengte }, verleng(2.5));
  };
  // Over every crossing, the part on top again; the highest last, so a crossing near another stays right. A pole
  // needs none: what goes behind it is drawn before it, what goes in front after it.
  const streng = touwen.length && touwen.every((st) => st.streng) && !def.afwisselend;
  const boven = streng ? stukjesBoven(touwen, def.alles) : lijst.filter((k) => !isPaal(al[k.a]) && !isPaal(al[k.b])).map((k) => (k.za >= k.zb
    ? { st: al[k.a], s: k.sa, z: k.za, onder: al[k.b], sin: k.sin }
    : { st: al[k.b], s: k.sb, z: k.zb, onder: al[k.a], sin: k.sin }));
  boven.sort((x, y) => x.z - y.z);
  const opnieuw = ({ st, s, onder, sin, half: vast }) => {
    if (vast) return deel(st, s - vast, s + vast, true);
    const half = Math.min((onder.dik / 2 + 2) / Math.max(sin, 0.3) + 1, 60);
    return deel(st, s - half, s + half, true);
  };

  let uit = def.voor ?? '';
  if (!palen.length) {
    for (const st of touwen) uit += deel(st, 0, st.lengte, false);
    for (const b of boven) uit += opnieuw(b);
  } else {
    // With a pole: first what lies behind it (z < 0), then the pole, then the rest.
    const stukken = touwen.map((st) => [st, achterVoor(st)]);
    for (const [st, runs] of stukken) for (const r of runs) if (r.achter) uit += deel(st, r.s1, r.s2, r.s1 > 0);
    for (const b of boven) if (b.z < 0) uit += opnieuw(b);
    for (const st of palen) uit += deel(st, 0, st.lengte, false);
    for (const [st, runs] of stukken) for (const r of runs) if (!r.achter) uit += deel(st, r.s1, r.s2, r.s1 > 0);
    for (const b of boven) if (b.z >= 0) uit += opnieuw(b);
  }
  uit += def.na ?? '';
  for (const l of def.labels ?? []) uit += label(l);
  return `<g class="tw">${uit}</g>`;
}

/**
 * A knot drawing. Soorten 'paal', 'tros', 'kikker' and 'ton' are objects: a rope with z < 0 goes behind them.
 * @param def {w, h, titel, strengen: [{p: [[x, y, z?], ...], soort?: 'a'|'b'|'c'|'paal'|'tros'|'kikker'|'ton'|'ring'|'garen', dik?, dicht?,
 *   begin?: 'eind'|'staand', eind?: 'eind'|'staand'}], labels?: [{t, x, y, naar?}], voor?, na?, afwisselend?}
 *   `voor` is drawn under the ropes, `na` on top of them (SVG strings).
 */
export function knoop(def) {
  return svg(def.w, def.h, def.titel, knoopBinnen(def));
}

/** A finished sjorring (./sjorstanden.js, made from the animation) with its poles: the layers of rope between them. */
export function sjorBinnen({ palen, lagen, dik, vormen = [] }, labels = []) {
  let uit = ''; const touw = (laag) => (laag.length ? knoopBinnen({ alles: true, strengen: laag.map((st) => ({ begin: 'staand', eind: 'staand', soort: 'a', ...st, dik, streng: true })) }) : '');
  const kop = ({ x, y, rx, ry, hoek }) => [1, 0.5].map((m, i) => `<ellipse cx="${x}" cy="${y}" rx="${rx * m}" ry="${ry * m}" transform="rotate(${hoek} ${x} ${y})" class="${i ? 'tw-nerf' : 'tw-hout-licht'}"/>`).join('');
  lagen.forEach((laag, i) => {
    uit += vormen.filter((v) => v.laag === i).map((v) => `<path d="${v.d}" class="tw-hout-licht"/>`).join('') + touw(laag);
    if (palen[i]) { const { kop: k, ...paal } = palen[i]; uit += knoopBinnen({ strengen: [{ ...paal, soort: 'paal', effen: true }] }) + (k ? kop(k) : ''); }
  });
  return uit + knoopBinnen({ strengen: [], labels });
}

/** The runs of a strand behind a pole (z < 0) and in front of it, split where z passes 0. */
/** The drawings made from an animation have a real height everywhere: every short piece that lies over some other piece,
 *  also where two ropes only touch side by side. Drawn again from low to high they cover each other as they should. */
function stukjesBoven(touwen, alles) {
  const stukjes = [];
  for (const st of touwen) {
    const n = Math.max(1, Math.ceil(st.lengte / (0.6 * st.dik))); const l = st.lengte / n; let j = 1;
    for (let i = 0; i < n; i++) {
      const s = (i + 0.5) * l; while (j < st.q.length - 1 && st.q[j].s < s) j++;
      const [a, b] = [st.q[j - 1], st.q[j]]; const f = (s - a.s) / (b.s - a.s || 1);
      stukjes.push({ st, s, half: l / 2, x: a.x + f * (b.x - a.x), y: a.y + f * (b.y - a.y), z: a.z + f * (b.z - a.z) });
    }
  }
  // the last bit of a working end stays one piece, with its cap and whipping
  const heel = (p) => { const L = p.st.lengte; if (p.st.eind !== 'eind' || p.s + p.half < L - 1.2 * p.st.dik) return p; const van = p.s - p.half; return { ...p, s: (van + L + 1) / 2, half: (L + 1 - van) / 2 }; };
  return stukjes.filter((p) => alles || stukjes.some((q) => q.z < p.z && Math.hypot(p.x - q.x, p.y - q.y) < (p.st.dik + q.st.dik) / 2 + p.half
    && !(p.st === q.st && (Math.abs(p.s - q.s) < 1.7 * p.st.dik || (p.st.dicht && p.st.lengte - Math.abs(p.s - q.s) < 1.7 * p.st.dik))))).map(heel);
}
function achterVoor(st) {
  const q = st.q; const runs = [];
  let begin = 0; let achter = q[0].z < 0;
  for (let i = 1; i < q.length; i++) {
    const nu = q[i].z < 0;
    if (nu === achter) continue;
    const f = q[i - 1].z / (q[i - 1].z - q[i].z);
    const s = q[i - 1].s + f * (q[i].s - q[i - 1].s);
    runs.push({ s1: begin, s2: s, achter }); begin = s; achter = nu;
  }
  runs.push({ s1: begin, s2: st.lengte, achter });
  return runs;
}


// ---- helpers for the drawings of rope itself (afwerken, touwkunde) ----

/** A plain piece of rope along a curve, without crossings. */
export function stukTouw(punten, soort = 'a', dik = 11, { begin, eind, dicht } = {}) {
  const st = { soort, dik, begin, eind, dicht };
  return band(st, bocht(punten, dicht), { begin: true, eind: true });
}

/** Rope in the look of the knots along a curve, without crossings. */
export const touwStuk = (punten, dik = 11, soort = 'a', { begin, eind, ...rest } = {}) => { const st = { soort, dik, begin, eind, streng: true, ...rest }; const q = bocht(punten); st.lengte = q.at(-1).s; st.q = q; return band(st, q, { begin: true, eind: true }); };

/** The three strands of a laid rope of thickness `dik` round the line (x, y(x)), from x1 to x2, right-hand laid (`om` -1:
 *  the other way), each with its yarns turned the other way. `open(x)`: how far the strands lie apart there (0: laid,
 *  they touch); `waar(x, k)`: another place for strand k, [y, z], with `los(x)` how much of that (0..1). */
const STRENG = 1 / 2.155;                      // a strand is this part of the thickness of the rope
function strengenVan(x1, x2, y, dik, { soort = 'a', om = 1, spoed = 3.1, fase = 0, stap = dik / 5, los = () => 0, waar = () => [0, 0], ...rest } = {}) {
  const d = dik * STRENG; const n = Math.max(2, Math.ceil((x2 - x1) / stap));
  return [0, 1, 2].map((k) => ({ soort: Array.isArray(soort) ? soort[k] : soort, dik: d, streng: true, slag: -om, delen: 5, spoed: 1.5, ...rest,
    p: Array.from({ length: n + 1 }, (_, i) => {
      const x = x1 + ((x2 - x1) * i) / n; const a = fase + om * 2 * Math.PI * (x / (spoed * dik) + k / 3); const f = los(x); const [wy, wz] = waar(x, k);
      return [x, y + (1 - f) * d * 0.577 * Math.sin(a) + f * wy, (1 - f) * d * 0.577 * Math.cos(a) + f * wz];
    }) }));
}
/** `van`, `tot`: cut off straight there. */
const teken = (al, van, tot1) => { const binnen = knoopBinnen({ strengen: al, alles: true }); return van === undefined ? binnen : `<svg x="${van}" y="0" width="${tot1 - van}" height="400" viewBox="${van} 0 ${tot1 - van} 400">${binnen}</svg>`; };

/**
 * A rope coiled up to hang (the drawing touw-opschieten): loops of the same size, a few turns round the bundle, and a
 * bight of the end through the eye above, to hang it by. The top of the bight is at (150, 12), the bottom at about
 * y 200; place it elsewhere with a transform. Without `begin`, the start of the rope is left out (to draw it on).
 */
export function opgeschotenBos({ begin = true } = {}) {
  // the bight goes through the eye, behind the tops of the loops
  let uit = stukTouw([[147, 66], [141, 40], [142, 20], [150, 12], [158, 20], [159, 40], [153, 66]], 'a', 7);
  // the start of the rope, out from under the loops at the bottom
  if (begin) uit += stukTouw([[140, 192], [124, 192], [112, 194], [100, 198]], 'a', 6, { eind: 'eind' });
  for (let i = 0; i < 6; i++) {
    const dx = (i - 2.5) * 5; const breed = 28 + (i % 3) * 3; const onder = 186 + ((i * 7) % 4) * 4;
    uit += stukTouw([[150, 50], [161, 58], [164, 80], [172 + dx / 2, 112], [150 + dx + breed, 160], [150 + dx + breed * 0.7, onder - 10],
      [150 + dx, onder], [150 + dx - breed * 0.7, onder - 10], [150 + dx - breed, 160], [128 + dx / 2, 112], [136, 80], [139, 58]], 'a', 6, { dicht: true });
  }
  // the turns round the bundle, the end going up behind them
  for (const y of [72, 80, 88, 96]) uit += stukTouw([[129, y - 2], [150, y + 2], [171, y - 2]], 'a', 8);
  return uit;
}

const glad = (x) => x * x * (3 - 2 * x);
const tussen01 = (x) => Math.min(1, Math.max(0, x));
/** A coiled rope, hung up (from the animation): the top of the bight at (152, 12), the bottom at about y 210. */
const bosBinnen = () => knoopBinnen({ strengen: [{ p: STANDEN.opschieten, dik: 6, streng: true, begin: 'eind', eind: 'eind' }] });

// ---- touwslaan, at any point of it (the drawing, and the piece in ../doe/touw/touwslaan.js) ----
// 0: the bundles hang between the hooks; 1: each turned into a strand; 2: the klos has moved to the draaier, the rope is
// laid behind it. The hooks go on turning all the time.
export function touwslaanStand(w) {
  const draai = Math.min(w, 2) * 7; const schuif = glad(tussen01(w - 1)); const klos = 268 - 178 * schuif; const Y = 100;
  const hoogte = [58, 100, 142]; const naar = [-7, 0, 7];
  let uit = '<rect x="298" y="78" width="16" height="44" rx="3" class="tw-hout"/><path d="M300 100h-9a5 5 0 1 0 0 8" class="tw-metaal-lijn"/>';
  const strak = tussen01(w); const x0 = 55;
  // the strands from the hooks to the klos; behind it they lie round each other
  const n = 44; const D = 24; const d = D * STRENG;
  const al = hoogte.map((h0, k) => ({ soort: 'a', dik: d, streng: true, slag: -1, delen: 5, spoed: 1.5 + 14 * (1 - glad(strak)) ** 2, p: Array.from({ length: n + 1 }, (_, i) => {
    const x = x0 + ((290 - x0) * i) / n; const voor = tussen01((x - x0) / Math.max(1, klos - x0));
    const y1 = h0 + (Y + naar[k] * 1.1 - h0) * voor + (1 - strak) * 9 * Math.sin(Math.PI * voor) * (x < klos ? 1 : 0);
    const f = glad(tussen01((x - klos - 4) / 12));
    const b = 2 * Math.PI * ((x - klos) / (3.1 * D) + (k + 2) / 3); const eind = 1 - 0.4 * tussen01((x - 278) / 12);
    return [x, y1 * (1 - f) + (Y + d * 0.577 * Math.sin(b) * eind) * f, f * d * 0.577 * Math.cos(b) + (k === 1 ? 0.1 : 0)];
  }) }));
  uit += teken(al);
  uit += band({ soort: 'garen', dik: 26, effen: true }, [{ x: 282, y: Y }, { x: 289, y: Y }]) + `<path d="M284.5 ${Y - 12}v24M287 ${Y - 12}v24" class="tw-patroon dun"/><path d="M300 100h-9" class="tw-metaal-lijn"/>`;
  // the klos lies over the strands: they go through its grooves
  uit += `<path d="M${r1(klos - 13)} 74L${r1(klos + 11)} 87V113L${r1(klos - 13)} 126Z" class="tw-hout-licht"/><path d="M${r1(klos - 13)} 89H${r1(klos + 10)}M${r1(klos - 13)} 100H${r1(klos + 11)}M${r1(klos - 13)} 111H${r1(klos + 10)}" class="tw-nerf"/>`;
  // the draaier: a board, three hooks that turn, a crank
  hoogte.forEach((h0) => { const c = Math.cos(draai * 2 * Math.PI); uit += `<path d="M36 ${h0}h11q6 ${r1(-7 * c)} 11 ${r1(-3 * c)}t-1 ${r1(6 * c)}" class="tw-metaal-lijn"/>`; });
  uit += '<rect x="14" y="36" width="22" height="128" rx="3" class="tw-hout"/>';
  const hoek = draai * 2 * Math.PI; uit += `<path d="M25 100L${r1(25 + 13 * Math.sin(hoek))} ${r1(100 + 13 * Math.cos(hoek))}" class="tw-metaal-lijn"/><circle cx="25" cy="100" r="3" class="tw-metaal"/><circle cx="${r1(25 + 13 * Math.sin(hoek))}" cy="${r1(100 + 13 * Math.cos(hoek))}" r="4" class="tw-metaal"/>`;
  return uit;
}
/** A flame, its foot at x, y. */
const vlam = (x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M0 0C-13 -3 -14 -17 -6 -27C-5 -21 -2 -20 -1 -23C1 -30 -2 -36 1 -42C5 -32 15 -24 13 -11C12 -4 7 0 0 0Z" class="tw-vlam"/><path d="M0 -1C-7 -3 -7 -11 -2 -17C0 -13 3 -15 3 -20C8 -13 9 -3 0 -1Z" class="tw-vlam-binnen"/></g>`;

// ---- the drawings ----

// The Turkse knoop laid flat, 3 leads and 4 bights, as it lies on the knopenbord.
const TURKS_PLAT = { w: 210, h: 200, afwisselend: true, strengen: [{ p: Array.from({ length: 96 }, (_, i) => {
    const t = (i / 96) * 6 * Math.PI; const r = 60 + 24 * Math.cos((4 * t) / 3);
    return [r1(105 + r * Math.sin(t)), r1(100 - r * Math.cos(t)), 0];
  }), dicht: true, dik: 15, streng: true }] };

// Platte knoop and oudewijvenknoop: the same two ropes, the same shape; only four crossings differ. Laid out like the
// public-domain drawings Square knot.svg and Granny knot.svg on Wikimedia Commons (CountingPine), crossings checked
// against them: in the platte knoop both parts of a rope go over (or both under) the bight of the other.
const PLAT_A = [[10, 120], [98, 120], [122, 121], [158, 140], [186, 160], [212, 150], [218, 120], [218, 64], [212, 34], [186, 24], [158, 44], [122, 63], [98, 64], [58, 64]];
const PLAT_B = [[306, 120], [218, 120], [194, 120], [158, 140], [130, 160], [104, 150], [98, 120], [98, 64], [104, 34], [130, 24], [158, 44], [194, 64], [218, 64], [258, 64]];
const metZ = (punten, z) => punten.map(([x, y], i) => [x, y, z[i]]);
const platLabels = [
  { t: 'staand part', x: 40, y: 150, naar: [30, 122] },
  { t: 'werkend eind', x: 52, y: 36, naar: [64, 62] },
];

/** Points moved: x' = ax*x + bx*y + cx, y' = ay*x + by*y + cy (to turn, mirror or shrink a drawing). */
const zet = (punten, [ax, bx, cx, ay, by, cy]) => punten.map(([x, y, z]) => [r1(ax * x + bx * y + cx), r1(ay * x + by * y + cy), z]);

// Schootsteek: the thin rope (A) comes in under the bight of the thick one (B), wraps around both legs of the bight
// and goes out under itself; both short ends on the same side. Traced from the public-domain photo
// "Schotstek rechts.jpg" (Markus Bärlocher, Wikimedia Commons).
const SCHOOT_A = [[318, 100, -1], [274, 100, -1], [243, 104, 0], [200, 124, 1], [161, 144, 1], [134, 154, 1], [100, 160, 0.5], [60, 152, 0],
  [40, 130, -1], [38, 108, -1], [40, 80, -1], [42, 66, -1], [50, 40, 0], [73, 28, 0.5], [110, 28, 1], [140, 40, 1], [151, 60, 1], [158, 90, 0.5],
  [161, 118, 0], [161, 144, -1], [159, 168, 1], [158, 214, 1]];
/** A quarter turn to the left, for the paalsteek. */
const KWART = [0, 1, 40, -1, 0, 330];
const SCHOOT_B = [[5, 66, 0], [42, 66, 1], [107, 64, 0], [151, 58, -1], [192, 52, 0], [236, 54, 0.5], [263, 80, 1], [269, 100, 1], [264, 130, 0.5],
  [243, 162, 0], [202, 174, 0], [170, 172, -0.5], [158, 169, -1], [134, 158, -1], [110, 142, 0], [90, 128, 0.5], [42, 112, 1], [25, 108, 1]];

/** The mastworp around a lying pole at y = 96 (see touw-mastworp), from the working end to the standing part. */
const MASTWORP = [[150, 12, 1], [150, 40, 1], [150, 96, 1], [150, 118, 1], [140, 132, 0.4], [127, 137, 0], [114, 132, -0.4], [106, 118, -1], [104, 96, -1],
        [106, 74, -1], [114, 58, -0.4], [126, 53, 0], [137, 60, 1], [150, 80, 2], [170, 104, 2], [190, 122, 1], [204, 134, 0.4], [214, 136, 0],
        [223, 126, -0.4], [227, 112, -1], [227, 80, -1], [222, 64, -0.4], [208, 54, 0], [190, 58, 0.6], [174, 72, 1], [170, 96, 1], [170, 150, 1], [170, 210, 1]];

/** Vlinderknoop, as it comes off the hand (Animated Knots, hand method): the rope along x (y about 20 to 28), the
 *  loop toward -y. */
const VLINDER = [[-98, 20, 1], [-40, 20, 1], [0, 20, 1], [40, 20, 1], [46, 16, 0], [46, 10, 0], [40, 8, -1], [0, -4, -1], [-40, -16, -1], [-48, -19, 0],
  [-38, -19, 1], [-29, -4, 2], [-26, 20, 2], [-24, 28, 2], [-22, 42, 1.5], [-16, 52, 1], [-10, 44, 0.5], [-10, 28, 0.5], [-10, 20, 0.5], [-11, 4, 0.5],
  [-13, -30, 0.5], [-13, -62, 0.5], [-8, -86, 0.5], [0, -92, 0.5], [8, -86, 0.5], [13, -62, 0.5], [13, -30, 0.5], [11, 4, 0.5], [10, 20, 0.5], [10, 28, 0.5],
  [10, 44, 0.5], [16, 52, 1], [22, 42, 1.5], [24, 28, 2], [26, 20, 2], [29, -4, 2], [38, -19, 1], [48, -19, 0], [40, -16, -2], [0, 6, -2], [-40, 28, -2],
  [-48, 30, 0], [-40, 28, 1], [0, 28, 1], [40, 28, 1], [98, 28, 1]];

/** The achtknoop, from the standing part to the end: half of it up to the middle, the other half the same turned
 *  half round, so both loops are alike and the two ends lie on one line. */
const ACHT_HELFT = [[6, 80, 0], [60, 80, 1], [96, 80, 1], [120, 72, 0], [146, 50, -1], [180, 40, 0], [212, 52, 0.5], [224, 80, 1], [212, 108, 0.5],
  [184, 120, 0], [162, 110, -1]];
const ACHT = [...ACHT_HELFT, [150, 80, 0], ...ACHT_HELFT.toReversed().map(([x, y, z]) => [300 - x, 160 - y, -z])];

/** Mastworp met voorslag around a lying pole at y = 96, from the working end to the standing part. */
const VOORSLAG = [[128, 10, 1], [128, 40, 1], [128, 96, 1], [128, 118, 1], [122, 132, 0.4], [112, 136, 0], [104, 128, -0.4], [102, 110, -1], [102, 82, -1],
  [106, 64, -0.4], [112, 56, 0], [118, 60, 0.6], [124, 70, 1.5], [128, 76, 2], [150, 98, 2], [170, 118, 2], [180, 128, 1], [186, 136, 0.4], [192, 138, 0],
  [188, 122, -0.6], [176, 104, -1], [158, 80, -1], [146, 64, -0.4], [140, 56, 0], [146, 60, 0.6], [152, 68, 1.5], [170, 86, 2], [190, 108, 2],
  [204, 126, 1], [210, 135, 0.4], [218, 138, 0], [220, 124, -0.6], [212, 100, -1], [196, 72, -1], [186, 58, -0.4], [178, 54, 0], [172, 62, 0.6],
  [170, 80, 1], [170, 96, 1], [170, 118, 1], [171, 140, 1], [178, 172, 1], [194, 208, 1]];

/** Vissersknoop: one rope with its overhand knot around the other (which runs along y = 72): a round turn around it,
 *  and the end back through that turn, out alongside the other rope. */
const VISSER = [[6, 100, 0], [60, 100, 0], [140, 100, 0], [172, 100, 1], [200, 100, 0], [222, 100, -1], [236, 92, 0], [240, 80, 1], [234, 64, 1],
  [218, 52, 0.5], [198, 50, 0], [180, 58, -0.5], [170, 72, -1], [168, 88, -1], [172, 100, -1], [182, 114, 0], [200, 122, 0], [214, 116, 0.5],
  [222, 100, 1], [230, 90, 0], [240, 84, -1], [256, 82, -0.5], [272, 82, 0], [300, 82, 0]];

/** Kikker beleggen from above, with the cleat at y = 84: the line straight from the boat to the far side of the base,
 *  once round it, an eight over the horns, and then `slot` (the last half hitch, from the near side); see
 *  touw-kikker-beleggen. */
function kikker(slot, titel, labels = []) {
  return {
    w: 280, h: 184, titel, voor: '<rect x="128" y="72" width="64" height="24" rx="8" class="tw-metaal"/>',
    strengen: [{ p: [[78, 84], [242, 84]], soort: 'kikker', dik: 18 }, { p: [...KIKKER, ...slot].map(([x, y, z]) => [160 + 9 * x, 84 - 9 * y, z]), dik: 9, streng: true, begin: 'staand', eind: 'eind' }],
    labels: [{ t: 'kikker', x: 272, y: 30, anker: 'end' }, { t: 'naar de boot', x: 60, y: 176, anker: 'start' }, ...labels],
  };
}

/** A rope round something solid, in the pieces behind it (`laag(false)`) and in front of it (`laag(true)`): points with a
 *  fourth number 1 are out of sight. */
function achterEnVoor(p, dik, extra = {}) {
  const stukken = [];
  // what is behind goes on a little under what is in front
  p.forEach((q, i) => { const voor = !q[3]; const st = stukken.at(-1); if (st?.voor === voor) { st.p.push(q); return; } if (st && !st.voor) st.p.push(q, ...p.slice(i + 1, i + 3)); stukken.push({ voor, p: voor ? [q] : [...p.slice(Math.max(0, i - 3), i), q] }); });
  return (voor) => knoopBinnen({ strengen: stukken.filter((st) => st.voor === voor && st.p.length > 1).map((st) => ({ p: st.p.map((q) => q.slice(0, 3)), dik, ...extra, streng: true, begin: 'staand', eind: st === stukken.at(-1) ? 'eind' : 'staand' })), labels: [] });
}

/** A pole across the drawing at height y. */
const paal = (y, x1 = 8, x2 = 312, dik = 30) => ({ p: [[x1, y], [x2, y]], soort: 'paal', dik });

const PAALSTEEK = [[120, 2, 0], [120, 28, 0], [120, 46, 1], [122, 62, 0], [130, 82, -1], [146, 100, -1], [160, 114, -1], [172, 124, -0.5], [178, 138, 0],
        [170, 151, 0.5], [160, 154, 1], [128, 156, 1], [96, 155, 1], [80, 148, 0.5], [72, 128, 0], [78, 104, -0.5], [96, 88, -1], [114, 84, 0],
        [130, 84, 1], [146, 85, 0], [160, 86, -1], [176, 90, -0.5], [192, 102, 0], [200, 128, 0], [200, 182, 0], [188, 228, 0], [152, 252, 0],
        [110, 250, 0], [86, 228, 0], [86, 196, 0], [96, 172, 0], [96, 155, -1], [96, 120, 0], [96, 88, 1], [98, 62, 0], [106, 44, -0.5], [122, 37, -1],
        [142, 40, -0.5], [157, 54, 0], [160, 86, 1], [160, 114, 1], [160, 154, -1], [160, 176, 0], [160, 196, 0]];

const HALVE_STEEK = [[314, 70, 1], [200, 70, 1], [162, 70, 1], [130, 70, -1], [100, 70, 0], [60, 70, 1], [44, 76, 0.5], [38, 92, 0], [46, 106, -0.5], [60, 111, -1],
        [82, 112, 0], [118, 112, 1], [146, 108, 0.5], [161, 92, 0], [163, 70, -1], [157, 51, 0], [142, 44, 0.5], [129, 53, 1], [130, 70, 1],
        [123, 94, 0], [118, 112, -1], [112, 132, -1], [104, 152, -1]];
const PLAT_LINKS = metZ(PLAT_A, [1, 1, 0, -1, 0, 0.5, 1, 1, 0.5, 0, -1, 0, 1, 1]);
const PLAT_RECHTS = metZ(PLAT_B, [-1, -1, 0, 1, 0, -0.5, -1, -1, -0.5, 0, 1, 0, -1, -1]);

const CONSTRICTOR = [[170, 212, 1], [170, 150, 1], [170, 96, 1], [172, 74, 0.8], [182, 58, 0.4], [196, 52, 0], [212, 58, -0.4], [222, 76, -1], [222, 112, -1],
        [216, 130, -0.4], [206, 138, 0], [198, 132, 0.6], [186, 116, 2], [170, 101, 2], [150, 80, 2], [134, 64, 1], [126, 56, 0.4], [116, 52, 0],
        [106, 58, -0.4], [102, 76, -1], [102, 112, -1], [106, 128, -0.4], [116, 138, 0], [128, 130, 0.4], [146, 116, 0.5], [170, 112, 0.5],
        [186, 114, 0.5], [230, 110, 0.6], [262, 106, 0.6]];
const WERPANKER = [[120, 216, 0], [120, 170, 0], [120, 110, 0], [120, 70, 0.5], [120, 40, 1], [121, 22, 0.5], [128, 13, 0], [135, 21, -0.5], [136, 40, -1],
        [138, 60, -0.5], [144, 68, 0], [150, 60, 0.5], [152, 40, 1], [153, 22, 0.5], [160, 13, 0], [167, 21, -0.5], [168, 40, -1], [170, 60, -0.5],
        [176, 74, 0], [150, 84, 0.5], [120, 87, 1], [98, 80, 0.5], [90, 64, 0], [96, 46, 0.3], [110, 41, 0.5], [120, 40, 0.5], [152, 40, 0.5],
        [176, 41, 0.5], [192, 48, 0.5], [202, 66, 0.5], [202, 100, 0.5], [194, 122, 0.5], [176, 130, 0.5], [150, 132, 0.5], [120, 133, -1], [102, 128, 0],
        [99, 116, 0.3], [108, 110, 0.6], [120, 109, 1], [136, 113, 1], [148, 123, 0], [155, 134, -1], [161, 150, -1], [164, 166, -0.5]];
const SCHEERLIJN = [[316, 96, 0], [240, 96, 0], [150, 96, 0], [80, 96, 0], [44, 98, 0.5], [28, 102, 1], [16, 112, 0], [18, 124, -0.5], [28, 128, -1], [46, 132, 0],
        [90, 140, 0], [130, 142, 0], [176, 138, 0], [190, 128, 0.4],
        // two turns, toward the peg
        [189, 112, 1], [187, 96, 1], [184, 86, 1], [180, 79, 0.5], [175, 77, 0], [170, 80, -0.5], [168, 96, -1], [166, 110, -0.5], [162, 116, 0],
        [157, 112, 0.5], [155, 104, 1], [154, 96, 1], [152, 87, 1], [149, 80, 0.5], [144, 78, 0], [140, 82, -0.5], [138, 96, -1], [136, 110, -0.5],
        [138, 117, 0], [145, 117, 0.6],
        // over both turns, and one turn outside them, under itself
        [156, 110, 2], [180, 98, 2], [204, 86, 2], [218, 79, 1], [226, 79, 0], [230, 86, -0.6], [231, 96, -1], [231, 107, -0.6], [228, 114, 0],
        [222, 112, 0.6], [218, 96, 1], [213, 86, 0.6], [208, 76, 0.6], [204, 66, 0.8], [202, 56, 1]];
const CHIRURG_A = [[10, 120, 1], [98, 120, 1], [122, 122, 0], [140, 140, -1], [150, 147, 0], [158, 140, 1], [166, 133, 0], [176, 140, -1], [190, 158, 0],
        [212, 150, 0.5], [218, 120, 1], [218, 64, 1], [212, 34, 0.5], [186, 24, 0], [158, 44, -1], [122, 63, 0], [98, 64, 1], [58, 64, 1]];
const CHIRURG_B = [[306, 120, -1], [218, 120, -1], [194, 122, 0], [176, 140, 1], [166, 147, 0], [158, 140, -1], [150, 133, 0], [140, 140, 1], [126, 158, 0],
        [104, 150, -0.5], [98, 120, -1], [98, 64, -1], [104, 34, -0.5], [130, 24, 0], [158, 44, 1], [194, 64, 0], [218, 64, -1], [258, 64, -1]];
const WIJF_A = metZ(PLAT_A, [1, 1, 0, -1, 0, 0.5, 1, -1, -0.5, 0, 1, 0, -1, -1]);
const WIJF_B = metZ(PLAT_B, [-1, -1, 0, 1, 0, -0.5, -1, 1, 0.5, 0, -1, 0, 1, 1]);
const MARL = (() => {
        // Each turn has two square corners: the line comes in and turns down round the boom (at x + 14); the
        // turn comes back over the top, straight down over the line and turns along the boom (at x - 6, lower),
        // under the part going down. From there the line runs straight to the corner of the next turn.
        const [Y1, Y2] = [89, 103];
        const k = (Y2 - Y1) / 98; // how much the line rises per unit along the boom, from one corner to the next
        const lijn = ([x1, y1], [x2, y2], z1, z2) => [0.15, 0.35, 0.55, 0.75, 0.9].map((t) => [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, z1 + (z2 - z1) * t]);
        const xs = [64, 150, 236];
        const begin = [4, Y1 + k * 70];
        const p = [[...begin, 1], ...lijn(begin, [xs[0] + 10, Y1], 1, 1)];
        xs.forEach((x, i) => {
          const [R, G] = [x + 14, x - 6];
          p.push([R - 4, Y1, 1], [R - 1.2, Y1 + 1.2, 1], [R, Y1 + 4, 1], [R, 116, 1], [R, 126, 0.7], [R - 4, 134, 0], [R - 10, 130, -0.5], [x + 2, 100, -1],
            [G + 4, 70, -0.5], [G + 2, 61, 0], [G - 2, 63, 0.5], [G, 72, 1], [G, Y1, 2], [G, Y2 - 4, 1.5], [G + 1.2, Y2 - 1.2, 1], [G + 4, Y2, 0.6],
            [G + 12, Y2 - k * 8, 0.3], [R, Y2 - k * 16, 0.3]);
          const naar = i < xs.length - 1 ? [xs[i + 1] + 10, Y1] : [300, Y2 - k * 66];
          p.push(...lijn([R, Y2 - k * 16], naar, 0.3, 1));
          if (i === xs.length - 1) p.push([...naar, 1]);
        });
        return p;
      })();
const TOPREEP = (() => {
  const L = 92;
  const hoofd = [[L, 2, 0], [L, 26, 0], [L + 2, 40, 0], ...enkeleKnoop(132, 70), [L + 2, 100, 0], [L, 112, 0], [L + 2, 122, 0], ...enkeleKnoop(132, 152),
    [L + 2, 182, 0], [L, 196, 0], [L + 2, 216, 0], [112, 230, -0.5], [150, 234, -1], [186, 230, -0.5], [206, 212, 0], [214, 160, 0], [214, 60, 0],
    [206, 26, 0], [186, 12, 0], [164, 12, 0], [146, 18, 0], [138, 26, 0], [136, 34, 0]];
  // the end straight down through both knots: over, under, over, under where it crosses their parts
  const eind = [];
  [39, 59, 81, 101, 121, 141, 163, 183].forEach((y, i) => eind.push([136, y, i % 2 ? -2 : 2], [136, y + 10, 0]));
  return [...hoofd, ...eind.slice(0, -1), [136, 204, 0]];
})();
// the vriendschapsknoop laid loose: from one end up, round the neck and to the other end
const VRIEND = [
      [63, 309, 0], [63, 274, 0], [63, 248, -1], [62, 237, -1], [62, 217, 0], [61, 196, 1], [62, 179, 0], [64, 165, 1], [68, 146, 0], [76, 134, 0],
      [88, 130, 0], [102, 135, 0], [108, 149, 0], [109, 166, -1], [108, 182, 0], [107, 197, -1], [106, 217, 0], [105, 237, -1], [105, 252, 0],
      [107, 270, 0], [120, 281, 0], [135, 277, 0], [145, 265, 0], [147, 243, 1], [147, 217, 0], [146, 197, 1], [143, 179, 0], [141, 164, -1],
      [139, 146, 0], [140, 116, 0], [141, 85, 0], [133, 41, 0], [109, 12, 0], [76, 8, 0], [45, 25, 0], [32, 63, 0], [33, 109, 0], [36, 142, 0],
      [43, 160, 0], [53, 165, 0], [63, 166, -1], [76, 164, 0], [107, 163, 1], [142, 161, 1], [164, 161, 0], [179, 164, 0], [187, 179, 0],
      [180, 193, 0], [164, 197, 0], [146, 197, -1], [127, 197, 0], [107, 197, 1], [85, 197, 0], [63, 196, -1], [45, 193, 0], [28, 193, 0],
      [18, 204, 0], [22, 223, 0], [39, 236, 0], [63, 237, 1], [85, 235, 0], [106, 235, 1], [127, 234, 0], [146, 238, -1], [168, 243, 0],
      [204, 256, 0], [237, 274, 0]];
// kikker beleggen from above, the cleat at y = 84: up to the last half hitch, and that hitch
// (in rope diameters from the middle of the cleat, y up; every turn tight round the horns)
const KIKKER = [[-28, -10.6, 0], [-14, -6.5, -0.3], [-4, -3.65, -0.7], [2.6, -1.8, -1.1], [4.3, -1.2, -1.3], [4.75, 0, -1.55], [4.2, 1.35, -1.3], [2.4, 1.9, -1.2], [0, 1.95, -1.2], [-2.4, 1.9, -1.2], [-4.2, 1.35, -1.3], [-4.75, 0, -1.55], [-4.3, -1.3, -0.9], [-3.4, -1.6, 0.1],
  [-1.9, -1, 1.3], [0, 0, 1.55], [2.3, 1.15, 1.3], [4.3, 1.8, 0.1], [5.5, 1.35, -1], [5.85, 0, -1.55], [5.5, -1.35, -1], [4.4, -1.9, 0.1], [2.3, -1.2, 1.4],
  [0, 0, 2.6], [-2.3, 1.2, 1.4], [-4.3, 1.85, 0.1], [-5.5, 1.35, -1], [-5.85, 0, -1.55], [-5.55, -1.4, -1], [-4.6, -2.15, 0.1], [-3, -2, 1.1]];
const KIKKER_SLOT = [[-1, -1.1, 2.4], [1, -0.15, 3.2], [3.2, 0.85, 2.75], [5.2, 1.8, 1.4], [6.6, 1.75, -0.2], [7.3, 1, -1.2], [7.4, 0, -1.55], [7, -1.3, -0.9], [6.1, -1.7, 0.6],
  [5.2, -0.7, 1.55], [4.5, 0.4, 1.65], [3.8, 1.6, 1.6], [2.9, 3.4, 1.5], [1.4, 6.4, 1.5]];
const KIKKER_FOUT = [[-1, -2.5, 1.2], [1.5, -2.7, 1.2], [4, -2.6, 1.1], [6, -2.1, 0.5], [7.1, -1.2, -0.9], [7.4, 0, -1.55], [7, 1.3, -0.9], [6.2, 1.7, 0.6], [5.6, 0.6, 1.55], [5.5, -0.9, 1.3], [5.7, -2.2, -0.4], [6, -4, -0.3], [6.6, -7.4, 0]];
const RONDTORN = [[120, 216, 0], [120, 170, 0], [120, 110, 0], [120, 70, 0.5], [120, 40, 1], [121, 22, 0.5], [128, 13, 0], [135, 21, -0.5], [136, 40, -1],
        [138, 60, -0.5], [144, 68, 0], [150, 60, 0.5], [152, 40, 1], [153, 22, 0.5], [160, 13, 0], [167, 21, -0.5], [168, 40, -1], [170, 60, -0.5],
        [176, 84, 0], [178, 104, 0.5], [168, 114, 1],
        ...zet(MASTWORP.slice(3, -1).reverse(), [0, 0.55, 120 - 96 * 0.55, -0.55, 0, 210]), [100, 128, 1], [86, 134, 0.5], [80, 150, 0], [79, 178, 0]];
const TIMMER = (() => {
        const p = [[136, 4, 0], [136, 50, 0], [136, 70, 0], [136, 86, -1], [136, 112, -1], [136, 140, -1], [138, 152, -0.6], [148, 161, 0], [160, 160, 0.5],
          [168, 150, 1], [170, 140, 1], [170, 112, 1], [170, 86, 1], [170, 66, 1], [167, 54, 0.6], [157, 46, 0.2], [136, 44, -1], [122, 48, -0.4],
          [118, 58, 0], [124, 66, 0.5], [136, 68, 1], [152, 70, 1], [162, 74, 0.6]];
        // twists round the part at x = 170: behind it (z 0.5 < 1), round, and over it (z 2); after the last one behind
        // it, the end comes out on the right and points down
        for (const y of [76, 94, 112]) p.push([170, y, 0.5], [182, y + 2, 0.6], [186, y + 6, 0.8], [180, y + 9, 1.6], [170, y + 10, 2],
          [158, y + 12, 1.2], [154, y + 15, 0.6], [162, y + 17, 0.5]);
        p.push([170, 130, 0.5], [182, 133, 0.6], [190, 142, 1], [200, 156, 1.2]);
        return p;
      })();

/** Knots laid out loose, from one end to the other: for the drawings made with them, and for laying them step by step
 *  (../doe/touw/knoopvormen.js). */
export const PADEN = { achtknoop: ACHT, paalsteek: PAALSTEEK, mastworp: MASTWORP, halveSteek: HALVE_STEEK, rondtorn: RONDTORN, timmer: TIMMER, vriend: VRIEND, kikker: [...KIKKER, ...KIKKER_SLOT], marl: MARL, topreep: TOPREEP, constrictor: CONSTRICTOR, werpanker: WERPANKER, scheerlijn: SCHEERLIJN, voorslag: VOORSLAG,
  chirurg: [CHIRURG_A, CHIRURG_B], wijf: [WIJF_A, WIJF_B], visser: [VISSER, zet(VISSER, [-1, 0, 320, 0, -1, 172])],
  plat: [PLAT_LINKS, PLAT_RECHTS], vlinderVast: STANDEN.vlinderVast };

export const TEKENINGEN = {
  // Mastworp around a lying pole, both ends hanging: the riding turn (the diagonal) crosses over both, and both come
  // out from under it. As Mastworp.svg and Webeleinenstek1.svg on Wikimedia Commons, and ABOK #1245.
  'touw-mastworp': {
    w: 320, h: 214, titel: 'Mastworp om een liggende paal: twee slagen om de paal, en de schuine slag in het midden ligt over beide einden heen.',
    strengen: [
      { ...paal(107, -10, 330, 52), effen: true },
      { p: STANDEN.mastworp, dik: 22, streng: true, begin: 'staand', eind: 'eind' },
    ],
    labels: [{ t: 'werkend eind', x: 236, y: 50, naar: [168, 34] }, { t: 'staand part', x: 246, y: 176, naar: [180, 196] }, { t: 'schuine slag', x: 62, y: 38, naar: [148, 88] }, { t: 'paal', x: 286, y: 62, naar: [286, 82] }],
  },
  // The same as two loops, pushed over the end of a standing pole; seen a little from above, as in the animation.
  'touw-mastworp-lussen': () => {
    const [mx, r, ry, y1] = [160, 25.5, 9.9, 59.5]; const laag = achterEnVoor(STANDEN['mastworp-lussen'], 17);
    const paal1 = `<path d="M${mx - r} ${y1}A${r} ${ry} 0 0 0 ${mx + r} ${y1}V226H${mx - r}Z" class="tw-hout"/><ellipse cx="${mx}" cy="${y1}" rx="${r}" ry="${ry}" class="tw-hout-licht"/><ellipse cx="${mx}" cy="${y1}" rx="${r / 2}" ry="${ry / 2}" class="tw-hout-licht"/>`;
    return svg(320, 214, 'Mastworp van twee lussen om een staande paal: de lussen zijn over de top geschoven, en het schuine stuk ligt over beide einden heen.',
      `${laag(false)}${paal1}${laag(true)}${knoopBinnen({ strengen: [], labels: [{ t: 'twee lussen', x: 62, y: 84, naar: [122, 118] }, { t: 'schuin stuk', x: 256, y: 192, naar: [178, 157] }, { t: 'staande paal', x: 250, y: 40, naar: [184, 60] }] })}`);
  },
  // Halve steek: around the pole, then the end once around its own standing part and under itself (an overhand
  // knot around the standing part; Scoutpedia "Halve steek", ABOK #50).
  'touw-halve-steek': {
    w: 320, h: 196, titel: 'Halve steek: het touw gaat om de paal, en het eind gaat één keer om het staande part en onder zichzelf door.',
    strengen: [{ p: [[65, -10], [65, 206]], soort: 'paal', dik: 35, effen: true }, { p: STANDEN['halve-steek'], dik: 15, streng: true, begin: 'staand', eind: 'eind' }],
    labels: [{ t: 'staand part', x: 262, y: 44, naar: [262, 66] }, { t: 'werkend eind', x: 176, y: 176, naar: [112, 150] }, { t: 'paal', x: 18, y: 178, naar: [46, 170] }],
  },
  // Achtknoop: an alternating figure of eight, four crossings (ABOK #570).
  'touw-achtknoop': {
    w: 300, h: 160, titel: 'Achtknoop: het eind maakt een acht om het staande part heen; een dikke stop aan het eind van het touw.',
    strengen: [
      { p: STANDEN.achtknoop, dik: 16, streng: true, begin: 'staand', eind: 'eind' },
    ],
    labels: [{ t: 'staand part', x: 40, y: 122, naar: [30, 80] }, { t: 'werkend eind', x: 250, y: 122, naar: [258, 80] }],
  },
  'touw-schootsteek': {
    w: 320, h: 200, titel: 'Schootsteek: het dunne touw gaat door de bocht van het dikke, om beide benen van de bocht heen en onder zichzelf door.',
    strengen: STANDEN.schootsteek.map((p, i) => ({ p, soort: 'ab'[i], dik: [24, 15][i], streng: true, begin: 'staand', eind: 'eind' })),
    labels: [{ t: 'bocht in het dikke touw', x: 96, y: 176, naar: [130, 122] }],
  },
  // Paalsteek: the bight of the end around the standing part, the small loop of the standing part around both legs of
  // that bight (as in the schootsteek), with the standing part hanging from the top. Crossings as the blad tells it:
  // in the small loop the part toward the end lies on top, the end comes up through it from below, goes behind the
  // standing part and back down. The short end lies inside the eye: the standard bowline, not the cowboy one.
  'touw-paalsteek': {
    w: 250, h: 262, titel: 'Paalsteek: een vaste lus. Het eind komt door het kleine lusje omhoog, gaat om het staande part heen en weer terug door het lusje.',
    strengen: [{ p: STANDEN.paalsteek, dik: 12, streng: true, begin: 'staand', eind: 'eind' }],
    labels: [{ t: 'staand part', x: 136, y: 16, anker: 'start' }, { t: 'lus', x: 118, y: 226 }, { t: 'werkend eind', x: 208, y: 236, naar: [160, 190] },
      { t: 'lusje', x: 40, y: 88, naar: [84, 110] }],
  },
  // Dubbele paalsteek (ABOK #1080): the paalsteek above with the rope doubled up to and around the lusje. The bight
  // comes up through the lusje and lies round the standing parts as the collar; the two strands of the doubled rope
  // each make a loop below.
  'touw-dubbele-paalsteek': {
    w: 280, h: 270, titel: 'Dubbele paalsteek: een paalsteek met het touw dubbel. De bocht komt door het lusje omhoog en ligt om de twee staande parten heen; onder hangen twee lussen.',
    strengen: [{ p: STANDEN['dubbele-paalsteek'], dik: 11, streng: true }],
    labels: [{ t: 'twee staande parten', x: 156, y: 16, anker: 'start', naar: [140, 20] }, { t: 'bocht', x: 60, y: 50, naar: [116, 62] },
      { t: 'lusje, dubbel', x: 70, y: 150, anker: 'end', naar: [96, 118] }, { t: 'twee lussen', x: 42, y: 250, naar: [110, 220] }],
  },
  'touw-rondtorn': {
    w: 300, h: 250, titel: 'Rondtorn met twee halve steken: twee keer om de paal, en dan met twee halve steken om het eigen staande part.',
    strengen: [{ ...paal(46, -10, 310, 28), effen: true }, { p: STANDEN.rondtorn, dik: 12, streng: true, begin: 'staand', eind: 'eind' }],
    labels: [{ t: 'rondtorn', x: 226, y: 20, naar: [160, 30] }, { t: 'twee halve steken', x: 214, y: 172, naar: [146, 112] }, { t: 'staand part', x: 158, y: 236, anker: 'start', naar: [140, 226] }],
  },
  'touw-timmersteek': {
    w: 300, h: 220, titel: 'Timmersteek: het touw gaat om de balk, het eind om het staande part, en dan drie keer om zijn eigen part gedraaid.',
    strengen: [{ ...paal(115.6, -10, 310, 75.4), effen: true }, { p: STANDEN.timmersteek, dik: 13, streng: true, begin: 'staand', eind: 'eind' }],
    labels: [{ t: 'balk', x: 262, y: 184, naar: [262, 146] }, { t: 'staand part', x: 196, y: 20, naar: [134, 26] },
      { t: 'eind om zijn eigen part gedraaid', x: 6, y: 208, anker: 'start', naar: [159, 138] }],
  },
  'touw-slipsteek': {
    w: 320, h: 230, titel: 'Slipsteek: een halve steek waarbij het eind dubbel (als bocht) onder zichzelf door gaat; trek je aan het korte eind, dan schiet hij los.',
    strengen: [{ p: [[64, -10], [64, 240]], soort: 'paal', dik: 33, effen: true }, { p: STANDEN.slipsteek, dik: 14, streng: true, begin: 'staand', eind: 'eind' }],
    labels: [{ t: 'staand part', x: 270, y: 100, naar: [270, 121] }, { t: 'trek hier: los', x: 200, y: 56, naar: [113, 38] }, { t: 'bocht', x: 170, y: 214, naar: [112, 194] }, { t: 'paal', x: 18, y: 214, naar: [46, 206] }],
  },
  // Mastworp met voorslag: a mastworp with an extra riding turn; both cross the standing part, and the pull goes
  // along the pole to the side of those turns (ABOK #1735, #1736; Theo Slijkerman, knoopenzo.nl, derdehandsteek).
  'touw-mastworp-voorslag': {
    w: 320, h: 214, titel: 'Mastworp met voorslag: twee schuine slagen over het staande part en een halve steek aan de andere kant. Trek schuin, naar de kant van de twee slagen.',
    na: pijl([216, 172], [250, 200]),
    strengen: [{ ...paal(104, -10, 330, 35.4), effen: true }, { p: STANDEN['mastworp-voorslag'], dik: 15, streng: true, begin: 'staand', eind: 'eind' }],
    labels: [{ t: 'werkend eind', x: 66, y: 22, naar: [120, 26] }, { t: 'trek', x: 262, y: 196, anker: 'start' }],
  },
  // Derdehandsteek: the same knot (De zeilsport, Van Kampen 1923, p. 94: "draaireepsteek, ook wel genoemd
  // derdehandsteek of mastworp met voorslag"), here on a rope, where a derdehand (a tackle) is hooked to it.
  'touw-derdehandsteek': {
    w: 320, h: 214, titel: 'Derdehandsteek: een mastworp met voorslag op een dikke tros, om er bijvoorbeeld een takel aan te hangen. Trek schuin, naar de kant van de twee slagen.',
    na: pijl([216, 172], [250, 200]),
    strengen: [{ p: [[-20, 104, 0], [340, 104, 0]], soort: 'b', dik: 35.4, streng: true }, { p: STANDEN.derdehandsteek, dik: 15, streng: true, begin: 'staand', eind: 'eind' }],
    labels: [{ t: 'tros', x: 286, y: 70, naar: [286, 88] }, { t: 'trek', x: 262, y: 196, anker: 'start' }],
  },
  // Constrictorknoop: a mastworp in which the end also goes under the first turn: an overhand knot under the riding
  // turn (ABOK #1249).
  'touw-constrictorknoop': {
    w: 300, h: 200, titel: 'Constrictorknoop: als een mastworp, maar het eind gaat ook onder de eerste slag door, zodat er een knoopje onder de schuine slag zit.',
    strengen: [{ ...paal(88, -10, 330, 37.76), effen: true }, { p: STANDEN['constrictorknoop'], dik: 16, streng: true, begin: 'staand', eind: 'eind' }],
    labels: [{ t: 'eind', x: 266, y: 136, naar: [256, 106] }, { t: 'staand part', x: 206, y: 184, naar: [142, 172] }, { t: 'schuine slag', x: 60, y: 24, naar: [126, 60] }],
  },
  'touw-dubbele-schootsteek': {
    w: 320, h: 200, titel: 'Dubbele schootsteek: als de schootsteek, maar het dunne touw gaat twee keer om de bocht heen en twee keer onder zichzelf door.',
    strengen: STANDEN['dubbele-schootsteek'].map((p, i) => ({ p, soort: 'ab'[i], dik: [23.2, 14.5][i], streng: true, begin: 'staand', eind: 'eind' })),
    labels: [{ t: 'twee slagen om de bocht', x: 130, y: 16, naar: [160, 34] }],
  },
  // Vissersknoop: two ropes side by side, each with an overhand knot around the other; the two knots are the
  // same, turned half round (ABOK #1414).
  'touw-vissersknoop': {
    w: 320, h: 120, titel: 'Vissersknoop: twee touwen naast elkaar, elk met een knoopje om het andere touw. Trek je aan de lange einden, dan schuiven de knoopjes tegen elkaar.',
    strengen: STANDEN['vissersknoop'].map((p, i) => ({ p, soort: 'ab'[i], dik: 14, streng: true, begin: 'staand', eind: 'eind' })),
    labels: [{ t: 'twee gelijke knoopjes', x: 160, y: 112 }],
  },
  // Chirurgenknoop: a platte knoop whose first half has one wrap extra (three crossings where the platte knoop has
  // one); the second half as in the platte knoop.
  'touw-chirurgenknoop': {
    w: 316, h: 162, titel: 'Chirurgenknoop: een platte knoop waarvan de eerste helft een slag extra heeft, zodat hij niet terugschiet.',
    strengen: STANDEN['chirurgenknoop'].map((p, i) => ({ p, soort: 'ab'[i], dik: 15, streng: true, begin: 'staand', eind: 'eind' })),
    labels: [{ t: 'extra slag', x: 158, y: 154, naar: [158, 128] }],
  },
  // Karaaksteek: the flat carrick bend, over and under in turn everywhere; the short ends diagonally opposite. Traced
  // from the public-domain figure "Chambers 1908 Carrick Bend.png" (Chambers's Twentieth Century Dictionary, 1908;
  // Wikimedia Commons): rope A comes in from the left, goes round the right-hand loop and leaves lower left; rope B
  // comes in lower right, goes round the left-hand loop and leaves upper right. A goes under the first time it meets
  // its own diagonal, as in that figure; the rest follows from over-and-under (ABOK #1439).
  'touw-karaaksteek': {
    w: 316, h: 160, titel: 'Karaaksteek: twee touwen die om en om over en onder elkaar door gaan. De korte einden komen schuin tegenover elkaar uit.',
    strengen: STANDEN['karaaksteek'].map((p, i) => ({ p, soort: 'ab'[i], dik: 12, streng: true, begin: 'staand', eind: 'eind' })),
    labels: [],
  },
  // Dubbele achtknoop: the achtknoop laid with the rope double; the bight at the end is the eye, on the line of the
  // standing part.
  'touw-dubbele-achtknoop': {
    w: 368, h: 150, titel: 'Dubbele achtknoop: een achtknoop met het touw dubbel; de bocht aan het eind is de vaste lus.',
    strengen: [{ p: STANDEN['dubbele-achtknoop'], dik: 13, streng: true }],
    labels: [{ t: 'vaste lus', x: 336, y: 132, anker: 'end', naar: [310, 88] }, { t: 'twee strengen naast elkaar', x: 6, y: 138, anker: 'start', naar: [40, 86] }],
  },
  // laid with the end, through a fixed ring; the ring as in the animation: aslant, its middle at (280, 74)
  'touw-dubbele-achtknoop-terug': {
    w: 368, h: 150, titel: 'Teruggestoken dubbele achtknoop: het touw gaat door een vaste ring en volgt de acht precies terug. Het korte eind komt naast het staande part uit.',
    strengen: [{ p: [[362, -10], [362, 160]], soort: 'paal', dik: 34, effen: true }, { p: [[319, 74, 0], [347, 74, 0]], soort: 'ring', dik: 13 },
      { p: Array.from({ length: 40 }, (_, i) => { const a = (2 * Math.PI * i) / 40; return [280 + 40 * Math.cos(a), 74 - 28.3 * Math.sin(a), -28.3 * Math.sin(a)]; }), soort: 'ring', dik: 13, dicht: true },
      { p: STANDEN['dubbele-achtknoop-terug'], dik: 10, streng: true, begin: 'staand', eind: 'eind' }],
    labels: [{ t: 'vaste ring', x: 280, y: 138, naar: [280, 108] }, { t: 'eind', x: 34, y: 138, naar: [28, 82] }, { t: 'staand part', x: 6, y: 24, anker: 'start', naar: [20, 60] }],
  },
  'touw-bunny-ears': {
    w: 400, h: 190, titel: 'Bunny-ears: een achtknoop op de bocht met twee lussen, de oren. Wat van de bocht over is, loopt voor de knoop langs en ligt achter de hals van de oren.',
    strengen: [{ p: STANDEN['bunny-ears'], dik: 12.5, streng: true, begin: 'staand', eind: 'staand' }],
    labels: [{ t: 'twee oren', x: 392, y: 98, anker: 'end' }, { t: 'rest van de bocht', x: 262, y: 22, anker: 'end', naar: [240, 72] }, { t: 'staand part', x: 8, y: 126, anker: 'start', naar: [26, 100] }],
  },
  // Vlinderknoop, as it comes off the hand (Animated Knots, hand method): two turns, the turn at the fingertips taken
  // over the other two and back under them; that bight is the loop.
  'touw-vlinderknoop': {
    w: 316, h: 220, titel: 'Vlinderknoop: een vaste lus midden in het touw. Beide einden en de lus kun je belasten.',
    strengen: [{ p: STANDEN.vlinderknoop, dik: 13, streng: true, begin: 'staand', eind: 'staand' }],
    labels: [{ t: 'lus', x: 216, y: 40, naar: [188, 48] }],
  },
  // Werpankersteek: the rondtorn, then the end round the standing part (in front of it) and under both turns, so it
  // wraps the standing part; then a half hitch, its end pointing away from the pole. As described by Van Kampen,
  // De zeilsport (1923), p. 94.
  'touw-werpankersteek': {
    w: 300, h: 230, titel: 'Werpankersteek: twee slagen om de paal, het eind om het staande part en onder beide slagen door, en dan een halve steek.',
    strengen: [{ ...paal(40, -10, 330, 30.68), effen: true }, { p: STANDEN['werpankersteek'], dik: 13, streng: true, begin: 'staand', eind: 'eind' }],
    labels: [{ t: 'onder de slagen', x: 6, y: 128, anker: 'start', naar: [122, 70] }, { t: 'halve steek', x: 222, y: 160, naar: [160, 108] }, { t: 'staand part', x: 90, y: 214, anker: 'end', naar: [116, 200] }],
  },
  // Prusikknoop, from the side of the legs: three turns above and three below, the legs coming out in the middle;
  // the bridge that joins them lies on the back.
  'touw-prusikknoop': {
    w: 280, h: 206, titel: 'Prusikknoop: een lus van dun touw drie keer om het dikke touw; de twee benen van de lus komen in het midden uit.',
    strengen: [{ p: [[104, -20, 0], [104, 226, 0]], soort: 'b', dik: 35, streng: true }, { p: STANDEN.prusikknoop, dik: 14, streng: true, dicht: true }],
    labels: [{ t: 'dik touw', x: 186, y: 22, naar: [121, 26] }, { t: 'prusiklus', x: 226, y: 150, naar: [214, 118] }],
  },
  'touw-trompetsteek': {
    w: 320, h: 130, titel: 'Trompetsteek: het touw in een S van drie parten, met aan elk eind een lusje van het staande part om de bocht heen.',
    strengen: [{ p: STANDEN.trompetsteek, dik: 11, streng: true, begin: 'staand', eind: 'staand' }],
    labels: [{ t: 'lusje', x: 60, y: 122, naar: [100, 104] }, { t: 'bocht', x: 34, y: 100, naar: [62, 80] }, { t: 'lusje', x: 262, y: 14, naar: [222, 28] }, { t: 'bocht', x: 290, y: 38, naar: [260, 52] }],
  },
  // Kikker beleggen, seen from above: the line comes straight from the boat, goes once round the base (under both
  // horns, close to it), then an eight over the horns, and the last turn as a half hitch over the far horn, laid so
  // that it lies across the cleat like the eight; the end comes out under it.
  'touw-kikker-beleggen': kikker(KIKKER_SLOT,
  'Kikker beleggen (van boven): eerst één keer rond de voet, dan een acht over de hoorns, en de laatste slag als halve steek die ook schuin ligt, als een acht.'),
  // The same with the last half hitch laid the wrong way round: it lies along the cleat instead of across it.
  'touw-kikker-fout': kikker(KIKKER_FOUT,
  'Zo niet: de laatste halve steek is verkeerd om gelegd. Hij ligt langs de kikker in plaats van schuin, en vormt geen acht.',
  [{ t: 'ligt recht, geen acht', x: 182, y: 172, naar: [182, 112] }]),
  // Scheerlijnknoop: a mastworp met voorslag around the line's own standing part, with the loop around a peg. The
  // part coming back from the peg makes two turns round the standing part, working toward the peg (inside the
  // loop); then it crosses over both turns, and one more turn outside them is tucked under itself.
  'touw-scheerlijnknoop': {
    w: 320, h: 222, titel: 'Scheerlijnknoop: de lijn gaat om de haring, en het eind maakt twee slagen om de lijn binnen de lus en één erbuiten. Schuif hem om de lijn strak te zetten.',
    voor: '<path d="M4 206H316" class="lijn stil"/>',
    strengen: [{ p: [[28, 58], [28, 214]], soort: 'paal', dik: 12, effen: true }, { p: STANDEN.scheerlijnknoop, dik: 9, streng: true, begin: 'staand', eind: 'eind' }],
    labels: [{ t: 'naar de tent', x: 312, y: 78, anker: 'end' }, { t: 'haring', x: 48, y: 196, anker: 'start' },
      { t: 'twee slagen binnen de lus', x: 110, y: 44, naar: [152, 80] }, { t: 'één slag erbuiten', x: 262, y: 156, naar: [208, 100] }],
  },
  // Marlsteek: the line runs along the boom; at every turn it goes round, first over the lengthwise line and then
  // under it (Scoutpedia, "Marlsteek"), so each turn clamps.
  'touw-marlsteek': {
    w: 320, h: 160, titel: 'Marlsteek: bij elke slag om de giek gaat de lijn eerst over de lijn in de lengte en dan eronder door.',
    strengen: [{ ...paal(74, -10, 330, 63), effen: true }, { p: STANDEN.marlsteek, dik: 9, streng: true, begin: 'staand', eind: 'eind' }],
    labels: [{ t: 'giek met opgerold zeil', x: 160, y: 150 }],
  },
  // Apenvuist, a little from above and from the side: three sets of three turns at right angles, the second set round
  // the first, the third through the first and round the second (apenvuistBol).
  'touw-apenvuist': {
    w: 300, h: 200, titel: 'Apenvuist: een bol van drie keer drie slagen. Elke set van drie slagen ligt dwars op de andere twee en houdt ze vast.',
    strengen: [{ p: STANDEN.apenvuist, dik: 17, streng: true, begin: 'staand', eind: 'eind' }],
    labels: [{ t: 'drie keer drie slagen', x: 296, y: 22, anker: 'end' }, { t: 'staand part', x: 84, y: 186, anker: 'start' }],
  },
  // Werplijnknoop: a long bight with the end wound round both its legs, and through the eye that is left.
  'touw-werplijnknoop': {
    w: 320, h: 160, titel: 'Werplijnknoop: het eind is een stuk of tien keer strak om een lange bocht gewikkeld en door het oog gestoken.',
    strengen: [{ p: STANDEN.werplijnknoop, dik: 11, streng: true, begin: 'staand', eind: 'eind' }],
    labels: [{ t: 'oog', x: 290, y: 100, anker: 'start' }, { t: 'staand part', x: 6, y: 112, anker: 'start' }],
  },
  // Tonsteek, from the animation, seen from a little above: the barrel stands on the rope, an enkele knoop over it is
  // opened round it, so that one half goes round the front and the other round the back and they hook into each other at
  // both sides (Handboek Scouting technieken, Vianney 2008, §2.3.16; Animated Knots, barrel hitch); above the barrel the
  // end is tied to the standing part with a paalsteek. What is behind the barrel is drawn first.
  'touw-tonsteek': () => {
    const [mx, r, ry, y1, y0] = [142, 40.5, 14.3, 170.1, 250.2];     // the middle of the barrel, its radius, and the middles of its lid and its foot
    const laag = achterEnVoor(STANDEN.tonsteek, 9);
    const rond = (y, straal, op) => `M${mx - straal} ${y}A${straal} ${r1((straal * ry) / r)} 0 0 ${op} ${mx + straal} ${y}`;
    const ton = `<path d="${rond(y1, r, 0)}V${y0}A${r} ${ry} 0 0 1 ${mx - r} ${y0}Z" class="tw-hout"/><ellipse cx="${mx}" cy="${y1}" rx="${r}" ry="${ry}" class="tw-hout-licht"/><ellipse cx="${mx}" cy="${y1}" rx="${r - 4.5}" ry="${r1(ry - 1.6)}" class="tw-hout-licht"/><path d="${rond(y0 - 16, r, 0)}" class="tw-hout" style="fill:none"/>`;
    return svg(320, 290, 'Tonsteek: de ton staat op het touw. Om de ton zit een enkele knoop, met een helft om de voorkant en een helft om de achterkant. Boven de ton is het eind met een paalsteek aan het staande part geknoopt.',
      `${laag(false)}${ton}${laag(true)}${knoopBinnen({ strengen: [], labels: [{ t: 'naar de haak', x: 156, y: 14, anker: 'start' }, { t: 'paalsteek', x: 200, y: 76, anker: 'start', naar: [152, 84] },
        { t: 'enkele knoop', x: 316, y: 156, anker: 'end', naar: [198, 192] }] })}`);
  },
  // Turkse knoop round two fingers: the basic pattern, from the same shape as the animation. What lies behind the fingers
  // is drawn first, then the fingers, then what lies in front.
  'touw-turkse-knoop': () => {
    const p = STANDEN['turkse-knoop']; const stukken = [];
    p.forEach((q, i) => { const voor = q[2] >= 0; const st = stukken.at(-1); if (!st || st.voor !== voor) { if (st) st.p.push(q); stukken.push({ voor, p: [...p.slice(Math.max(0, i - 2), i), q], eind: false }); } else st.p.push(q); });
    stukken.at(-1).eind = true;
    const laag = (voor) => knoopBinnen({ strengen: stukken.filter((st) => st.voor === voor && st.p.length > 1).map((st) => ({ p: st.p, dik: 10, streng: true, begin: 'staand', eind: st.eind ? 'eind' : 'staand' })), labels: [] });
    const vinger = (y, x) => `<path d="M-10 ${y - 30}H${x}a30 30 0 0 1 0 60H-10Z" class="tw-vinger"/>`;
    return svg(300, 206, 'Turkse knoop: het basispatroon om twee vingers. Het touw gaat drie keer rond en loopt om en om over en onder zichzelf door.',
      `${laag(false)}${vinger(65, 239)}${vinger(125, 223)}${laag(true)}${tekst(292, 199, 'daarna volg je dit nog een keer', { anker: 'end' })}`);
  },
  // Vriendschapsknoop (kruisknoop), laid loose, after Budworth, Knopen: one end goes up as a tall bight and down as the
  // bight below, the rope goes round as the lus om je nek, then makes a bight to the right and one to the left, and the
  // other end comes out to the right.
  'touw-vriendschapsknoop': {
    w: 280, h: 220, titel: 'Vriendschapsknoop, losjes gelegd: boven de lus om je nek, daaronder bochten die over en onder elkaar door lopen. Trek je hem aan, dan zie je aan de voorkant een vierkantje.',
    strengen: STANDEN.vriendschapsknoop.map((p, i) => ({ p, soort: 'ab'[i], dik: 12, streng: true, begin: 'staand', eind: 'eind' })),
    labels: [{ t: 'naar je nek', x: 196, y: 18 }, { t: 'losjes gelegd: trek nog aan', x: 274, y: 212, anker: 'end' }],
  },
  // Knopenbord: a board with some of the knots above, small.
  'touw-knopenbord': () => {
    const vakken = [['touw-achtknoop', 'achtknoop'], ['touw-platte-knoop', 'platte knoop'], ['touw-karaaksteek', 'karaaksteek'],
      ['touw-schootsteek', 'schootsteek'], [TURKS_PLAT, 'Turkse knoop'], ['touw-apenvuist', 'apenvuist']];
    let uit = '<rect x="6" y="6" width="308" height="218" rx="6" class="tw-hout-licht"/>';
    for (const [x, y] of [[18, 18], [302, 18], [18, 212], [302, 212]]) uit += `<circle cx="${x}" cy="${y}" r="3" class="tw-metaal"/>`;
    vakken.forEach(([naam, t], i) => {
      const def = TEKENINGEN[naam] ?? naam; const kx = 12 + (i % 3) * 100; const ky = 14 + Math.floor(i / 3) * 106;
      const f = Math.min(88 / def.w, 72 / def.h);
      uit += `<g transform="translate(${r1(kx + (96 - def.w * f) / 2)} ${r1(ky + (78 - def.h * f) / 2)}) scale(${r1(f * 1000) / 1000})">${knoopBinnen({ ...def, labels: [] })}</g>`;
      uit += tekst(kx + 48, ky + 94, t, { maat: 10, klasse: 'tw-bordtekst' });
    });
    return svg(320, 230, 'Een knopenbord: een plank met knopen en hun namen.', uit);
  },
  // Afbranden: a synthetic rope end melted into a smooth cap; not with natural rope.
  'touw-afbranden': () => {
    // above: the strands still loose, close to the flame; below: melted into a smooth tip
    const wijd = (x) => glad(tussen01((x - 172) / 40));
    const naar = [0, 18, -18];       // each strand opens to the side where it lies: 0 in front, 1 below, 2 above, at the back
    let uit = teken(strengenVan(-12, 214, 52, 30, { soort: 'b', los: wijd, waar: (x, k) => [naar[k], [6, 0, -6][k]] }));
    for (const dy of naar) for (let i = -2; i <= 2; i++) uit += `<path d="M213 ${r1(52 + dy + i * 2.2)}q5 ${i * 0.6} ${10 + ((i + 5) % 3) * 3} ${i * 2.2}" class="tw-vezel b"/>`;
    uit += vlam(262, 92, 1.25);
    uit += teken(strengenVan(-11, 200, 146, 30, { soort: 'b' }));
    uit += '<path d="M197 131.5C210 131 222 137 224 146C222 155 210 161 197 160.5C201 151 201 141 197 131.5Z" class="tw-smelt b"/><path d="M204 137.500C211 138 216 141 218 145" class="tw-smelt-glans"/>';
    uit += tekst(8, 22, '1 kort bij de vlam: smelten, niet branden', { maat: 11, anker: 'start', klasse: 'stil' }) + tekst(8, 118, '2 een glad puntje', { maat: 11, anker: 'start', klasse: 'stil' });
    return svg(320, 176, 'Afbranden: houd het eind van kunststof touw kort bij een vlam. De vezels smelten samen tot een glad puntje.', `<g class="tw">${uit}</g>`);
  },
  // Touwslaan: the draaier turns three hooks, each twisting its bundle into a strand; behind the klos the strands lay
  // up into rope, the other way round (nl.wikipedia, "Touwslager").
  'touw-touwslaan': () => {
    const uit = touwslaanStand(1.55) + label({ t: 'draaier', x: 22, y: 20 }) + label({ t: 'klos', x: 169, y: 156 }) + label({ t: 'strengen', x: 100, y: 28, naar: [106, 66] }) + label({ t: 'touw', x: 240, y: 66 });
    return svg(320, 172, 'Touwslaan: drie haken draaien elk een bundel garen tot een streng; achter de klos draaien de strengen samen tot touw.', `<g class="tw">${uit}</g>`);
  },
  // Marlpriem and splitsijzer: a steel marlinspike, a hollow fid (a steel trough open along the top, with a wooden
  // knob; the strand lies in it), with its cross-section, and a wooden fid.
  'touw-marlpriem': () => {
    let uit = '<path d="M40 44L270 58L40 72Z" class="tw-metaal"/><path d="M40 52L250 58" class="tw-metaal-licht-lijn"/><circle cx="30" cy="58" r="12" class="tw-metaal"/><circle cx="30" cy="58" r="5.5" class="vlak"/>';
    // the hollow fid: the knob, the far wall and the open inside, a strand in it, and the near wall over it
    uit += '<rect x="22" y="96" width="52" height="54" rx="22" class="tw-hout-licht"/>';
    uit += '<path d="M60 100L272 124L60 146Z" class="tw-metaal"/><path d="M64 104L262 124L64 135Z" class="tw-metaal-binnen"/>';
    uit += stukTouw([[96, 121], [180, 122.5], [262, 124], [292, 125]], 'a', 7);
    uit += '<path d="M60 135L262 124L272 124L60 146Z" class="tw-metaal"/><path d="M66 141L254 125" class="tw-metaal-licht-lijn"/>';
    // its cross-section: a gutter, open at the top, with the strand in it
    uit += '<path d="M252 156v8a16 16 0 0 0 32 0v-8" class="tw-metaal-lijn"/><circle cx="268" cy="166" r="6" class="tw-lijf-vul a"/>';
    uit += '<path d="M40 186L270 204L40 222Z" class="tw-hout"/><path d="M60 196L230 204M60 212L230 206" class="tw-nerf"/>';
    uit += label({ t: 'marlpriem (staal)', x: 160, y: 30 }) + label({ t: 'holle splitspen: open, de streng ligt erin', x: 150, y: 92 })
      + label({ t: 'doorsnede', x: 244, y: 172, anker: 'end' }) + label({ t: 'splitspen (hout)', x: 160, y: 242 });
    return svg(300, 250, 'Een marlpriem, een stalen priem; een holle splitspen, een stalen goot die aan de bovenkant open is, met een houten knop, en de streng ligt erin; en een houten splitspen. Daarmee duw je de strengen van een touw uit elkaar.', `<g class="tw">${uit}</g>`);
  },
  // Natuurlijk of kunststof: a natural rope frays into fibres; a synthetic one can be melted shut.
  'touw-natuur-kunststof': () => {
    const wijd = (x) => glad(tussen01((x - 178) / 44));
    let uit = '';
    // each strand opens to the side where it lies as the rope ends: 0 in front, 1 below, 2 above, at the back
    const naar = [0, 19, -19];
    // the fibres first, the strands they come from on top
    naar.forEach((dy, k) => { for (let i = 0; i < 9; i++) { const v = i - 4; uit += `<path d="M222 ${r1(62 + dy + v * 1.3)}q${10 + (i % 3) * 3} ${r1(v * 0.6)} ${20 + ((i * 7 + k * 4) % 5) * 5} ${r1(v * 3.1 + dy * 0.35)}" class="tw-vezel"/>`; } });
    uit += teken(strengenVan(-11, 226, 62, 32, { los: wijd, waar: (x, k) => [naar[k], [6, 0, -6][k]] }));
    uit += teken(strengenVan(-12, 214, 152, 32, { soort: 'b' }));
    uit += '<path d="M211 136.500C225 136 238 142 240 152C238 162 225 168 211 167.500C215 157 215 147 211 136.500Z" class="tw-smelt b"/><path d="M218 143C226 143.5 231 147 233 151" class="tw-smelt-glans"/>';
    uit += tekst(8, 28, 'natuurtouw: rafelt uit', { maat: 11, anker: 'start', klasse: 'stil' }) + tekst(8, 122, 'kunststof: smelt je dicht', { maat: 11, anker: 'start', klasse: 'stil' });
    return svg(300, 180, 'Natuurtouw rafelt uit tot pluizige vezels; kunststof touw kun je dichtsmelten.', `<g class="tw">${uit}</g>`);
  },
  // Opbouw, one under the other, each a length of its own: short fibres of all lengths; yarn twisted from them, with
  // fibre ends sticking out; a strand of many yarns, twisted the other way; three strands laid into rope (wantslag),
  // again the other way; and three ropes laid together, the other way once more (kabelslag).
  'touw-opbouw': () => {
    const [x1, x2] = [140, 312]; let uit = '';
    const rij = (y, t, o) => tekst(8, y + 4, t, { maat: 10.5, anker: 'start', klasse: 'vet' }) + tekst(8, y + 17, o, { maat: 9, anker: 'start', klasse: 'stil' });
    // fibres: short, each of its own length, lying overlapped
    const lang = [34, 22, 48, 28, 40, 18, 52, 30, 26, 44, 20, 36, 46, 24, 32, 50, 22, 38, 28, 42];
    let x = x1; let k = 0;
    while (x < x2 - 14) {
      const l = Math.min(lang[k % lang.length], x2 - x); const y = 26 + ((k * 5) % 11) - 5; const g = ((k % 3) - 1) * 2;
      uit += `<path d="M${r1(x)} ${y}q${r1(l / 2)} ${g - 2} ${r1(l)} ${g}" class="tw-vezel"/>`;
      x += l * 0.45; k++;
    }
    uit += rij(26, 'vezels', 'kort, van alle lengtes');
    // yarn: fibres twisted together; here and there a fibre end sticks out
    for (let i = 0, xv = x1 + 10; xv < x2 - 8; i++, xv += 17 + (i % 3) * 6) {
      const op = i % 2 ? 1 : -1; const l = 5 + (i % 4) * 2;
      uit += `<path d="M${r1(xv)} ${72 + op * 2}q${r1(l * 0.6)} ${op * 2} ${r1(l)} ${r1(op * (3 + (i % 3)))}" class="tw-vezel"/>`;
    }
    for (const [dy, dx, ey] of [[-2, 7, -5], [-1, 8, -2], [1, 6, 1], [2, 8, 5]]) uit += `<path d="M${x2 - 2} ${72 + dy}l${dx} ${ey}" class="tw-vezel"/>`;
    uit += touwStuk([[x1, 72], [x2, 72]], 7, 'a', { delen: 4 });
    uit += rij(72, 'garen', 'vezels in elkaar gedraaid');
    // strand: many yarns side by side, twisted the other way
    uit += touwStuk([[x1, 118], [x2, 118]], 14, 'a', { slag: -1, delen: 7, spoed: 1.6 });
    uit += rij(118, 'streng', 'garens, de andere kant op');
    // rope, wantslag: three strands, the other way again
    uit += teken(strengenVan(x1 - 12, x2 + 12, 170, 28), x1, x2);
    uit += rij(170, 'touw', 'strengen: wantslag');
    // cable-laid: three of those ropes laid together, the other way once more
    { const D = 46; const d = D * STRENG; const n = 64; const al = [];
      for (let t0 = 0; t0 < 3; t0++) for (let k = 0; k < 3; k++) {
        const p = [];
        for (let i = 0; i <= n; i++) { const xx = x1 - 12 + ((x2 - x1 + 24) * i) / n; const a = -2 * Math.PI * (xx / (3.3 * D) + t0 / 3); const b = 2 * Math.PI * (xx / (2.7 * d) + k / 3); const e = d * STRENG * 0.577;
          p.push([xx, 236 + d * 0.577 * Math.sin(a) + e * Math.sin(b), d * 0.577 * Math.cos(a) + e * Math.cos(b)]); }
        al.push({ p, soort: 'a', dik: d * STRENG, streng: true, slag: -1, delen: 3, spoed: 1.5 });
      }
      uit += teken(al, x1, x2); }
    uit += rij(236, 'kabelslag', 'drie touwen samen');
    return svg(320, 266, 'Opbouw van geslagen touw, van boven naar beneden: korte vezels van allerlei lengtes; die in elkaar gedraaid tot garen, met hier en daar een uitstekend vezeltje; veel garens de andere kant op gedraaid tot een streng; drie strengen weer de andere kant op tot touw (wantslag); en drie touwen samen, nog eens de andere kant op, is kabelslag.', `<g class="tw">${uit}</g>`);
  },
  // Onderhoud: hang rope up, dry; not on the ground.
  'touw-onderhoud': () => {
    // opgeschoten, on a wooden peg in a board on the wall: the bight round the peg
    let uit = '<rect x="20" y="14" width="124" height="14" rx="2" class="tw-hout-licht"/>';
    uit += `<g transform="translate(-34 21) scale(0.76)">${bosBinnen()}</g>`;
    uit += '<circle cx="80" cy="30" r="5.5" class="tw-hout"/><circle cx="80" cy="30" r="2.2" class="tw-hout-licht"/>';
    uit += '<rect x="170" y="172" width="140" height="22" class="tw-zand"/>';
    uit += touwStuk([[178, 168], [206, 159], [244, 168], [280, 161], [304, 167]], 9, 'a', { begin: 'eind', eind: 'eind' });
    uit += '<path d="M222 96l40 40M262 96l-40 40" class="tw-kruis"/>';
    uit += label({ t: 'opgeschoten, droog ophangen', x: 82, y: 204 }) + label({ t: 'niet op de grond', x: 242, y: 84 });
    return svg(320, 212, 'Touw opgeschoten en droog opgehangen aan een houten pen, niet op de grond laten liggen: zand slijt het touw van binnenuit.', `<g class="tw">${uit}</g>`);
  },
  // Controleren: what to look for along the rope.
  'touw-controleren': () => {
    // three pieces: frayed, melted hard by rubbing, and twisted open
    const rij = (y, t) => tekst(8, y, t, { maat: 11, anker: 'start', klasse: 'stil' });
    let uit = '';
    for (let i = 0; i < 22; i++) { const x = 112 + i * 4.4; const op = i % 2 ? 1 : -1; const l = 5 + ((i * 5) % 7); uit += `<path d="M${r1(x)} ${48 + op * 12}q${(i % 3) - 1} ${op * l * 0.6} ${((i * 3) % 7) - 3} ${op * l}" class="tw-vezel"/>`; }
    uit += teken(strengenVan(-12, 332, 48, 30));
    for (let i = 0; i < 9; i++) { const x = 122 + i * 9; const y = 48 + ((i * 7) % 5 - 2) * 4; uit += `<path d="M${x} ${y}q4 ${i % 2 ? -5 : 5} ${8 + (i % 3) * 2} ${i % 2 ? -7 : 7}" class="tw-vezel"/>`; }
    uit += teken(strengenVan(-12, 332, 128, 30, { soort: 'b' }));
    uit += '<path d="M118 121C130 113.5 184 113 202 119C212 124 208 135 196 138.500C176 143 136 143 122 137.500C112 133 111 126 118 121Z" class="tw-smelt b"/><path d="M130 121C146 117.5 172 117.5 188 120.500" class="tw-smelt-glans"/>';
    // twisted open: the strands stand apart and between them you see the inside
    const open = (x) => glad(tussen01((44 - Math.abs(x - 160)) / 30));
    uit += '<ellipse cx="160" cy="208" rx="26" ry="13" class="tw-binnenin"/>';
    uit += teken(strengenVan(-12, 332, 208, 30, { los: open, waar: (x, k) => [[17, -17, 1][k], [1, 1, -20][k]] }));
    uit += rij(20, 'rafels en kapotte draden') + rij(100, 'harde, glimmende plek') + rij(180, 'opendraaien en binnenin kijken');
    return svg(320, 238, 'Touw controleren: let op rafels en kapotte draden, op harde, glimmende plekken, en draai het touw open om binnenin te kijken.', `<g class="tw">${uit}</g>`);
  },
  // Breeksterkte en werklast: of the breaking strength you only use a small part, often a tenth.
  'touw-breeksterkte': () => {
    let uit = '<rect x="8" y="22" width="304" height="13" rx="2" class="tw-hout"/>';
    const kist = (x, y) => `<rect x="${x}" y="${y}" width="22" height="17" rx="1.5" class="tw-hout-licht"/><path d="M${x + 1} ${y + 6}h20M${x + 1} ${y + 11.5}h20" class="tw-nerf"/>`;
    const last = (x, y, n) => { const br = Math.min(n, 3); let u = ''; const rijen = Math.ceil(n / 3);
      for (let i = 0; i < n; i++) { const rij = Math.floor(i / 3); u += kist(x - (br * 23) / 2 + (i % 3) * 23 + (rij === rijen - 1 && n % 3 && n > 3 ? 23 * (3 - (n % 3)) / 2 : 0), y + (rijen - 1 - rij) * 18); }
      return `${u}<path d="M${x - Math.max(br * 11.5, 14) - 4} ${y + rijen * 18}h${Math.max(br * 23, 28) + 8}" class="tw-metaal-lijn"/>`; };
    const haak = (x, y, n) => { const h = Math.max(Math.min(n, 3) * 11.5, 14) + 4; const o = y + 16 + Math.ceil(n / 3) * 18; return `<path d="M${x} ${y}L${x - h} ${o}M${x} ${y}L${x + h} ${o}" class="tw-metaal-draad"/>`; };
    const touw = (x, y1, y2, meer = {}) => { const al = strengenVan(y1, y2, 0, 10, meer); return teken(al.map((st) => ({ ...st, p: st.p.map(([l, y, z]) => [x - y, l, z]) }))); };
    // ten crates: the rope breaks; two; one
    uit += haak(62, 88, 10) + last(62, 104, 10);
    for (const [y, op] of [[66, 1], [80, -1]]) for (let i = 0; i < 9; i++) uit += `<path d="M${r1(58.5 + i * 0.9)} ${y - op * 3}q${(i % 3) - 1} ${op * 4} ${r1((i - 4) * 1.5)} ${op * (7 + ((i * 5) % 4))}" class="tw-vezel"/>`;
    uit += touw(62, 35, 64) + touw(62, 82, 89);
    uit += haak(163, 122, 2) + last(163, 138, 2) + touw(163, 35, 123);
    uit += haak(262, 122, 1) + last(262, 138, 1) + touw(262, 35, 123);
    const zeg = (x, a, ...regels) => tekst(x, 196, a, { maat: 11, klasse: 'vet' }) + regels.map((b, i) => tekst(x, 210 + 12 * i, b, { maat: 9.5, klasse: 'stil' })).join('');
    uit += zeg(62, 'breeksterkte', 'een nieuw touw', 'breekt') + zeg(163, 'werklast', 'hooguit', 'een vijfde') + zeg(262, 'werklast', 'een tiende, als er', 'mensen onder', 'kunnen komen');
    return svg(320, 242, 'Breeksterkte en werklast. Bij de breeksterkte, hier tien kisten, breekt een nieuw touw. Laat het hooguit een vijfde dragen: twee kisten. Kunnen er mensen onder de last komen, dan een tiende: één kist.', `<g class="tw">${uit}</g>`);
  },

  // Opschieten, hung up: the rope in loops of about the same size, a few turns round the bundle below the top, and a
  // bight of the end through the eye above those turns, to hang it by. The start of the rope hangs out at the bottom.
  'touw-opschieten': () => {
    const uit = bosBinnen() + label({ t: 'hier hang je hem aan op', x: 178, y: 20, anker: 'start', naar: [157, 22] }) + label({ t: 'bocht door de', x: 118, y: 52, anker: 'end' }) + label({ t: 'bovenkant', x: 118, y: 65, anker: 'end', naar: [146, 66] })
      + label({ t: 'slagen om de bundel', x: 192, y: 96, anker: 'start', naar: [164, 100] }) + label({ t: 'lussen even groot', x: 104, y: 150, anker: 'end', naar: [129, 158] })
      + label({ t: 'begin van het touw', x: 104, y: 206, anker: 'end', naar: [128, 210] });
    return svg(320, 225, 'Touw opschieten: in lussen van dezelfde grootte, een paar slagen om de bundel, en een bocht van het eind door de bovenkant om hem aan op te hangen.', `<g class="tw">${uit}</g>`);
  },
  // Vrachtrijdersteek: the line comes down from the load, with a vlinderknoop in it whose loop hangs down to the
  // anchor below. The end goes on down round the anchor, back up behind the bottom of the loop and through it, and
  // over the bottom of the loop back down, where you pull: everything pulls up and down, in one line.
  'touw-vrachtrijdersteek': {
    w: 320, h: 310, titel: 'Vrachtrijdersteek: een vaste lus in het touw, het eind om het vaste punt, terug omhoog door de lus en weer omlaag. De lus werkt als een katrol.',
    strengen: [
      { p: [[-10, 291], [330, 291]], soort: 'paal', dik: 15, effen: true },
      { p: STANDEN.vrachtrijdersteek, dik: 9.5, streng: true, begin: 'staand', eind: 'eind' },
    ],
    labels: [{ t: 'naar de lading', x: 92, y: 16, anker: 'start' }, { t: 'vlinderknoop', x: 250, y: 30, naar: [190, 60] },
      { t: 'vaste lus', x: 66, y: 150, naar: [138, 134] }, { t: 'vast punt', x: 300, y: 278, anker: 'end' },
      { t: 'trek', x: 114, y: 236, anker: 'end' }],
    na: pijl([120, 206], [120, 244]),
  },
  'touw-platte-knoop': {
    w: 316, h: 150, titel: 'Platte knoop: twee touwen met elk een bocht door de bocht van het andere; beide eindjes van een touw liggen aan dezelfde kant.',
    strengen: STANDEN['platte-knoop'].map((p, i) => ({ p, soort: 'ab'[i], dik: 17, streng: true, begin: 'staand', eind: 'eind' })),
    labels: [{ t: 'staand part', x: 44, y: 142, naar: [36, 112] }, { t: 'werkend eind', x: 60, y: 20, naar: [48, 52] }],
  },
  'touw-oudewijvenknoop': {
    w: 316, h: 160, titel: 'Oudewijvenknoop: dezelfde vorm als de platte knoop, maar de eindjes van een touw liggen aan verschillende kanten van de bocht van het andere.',
    strengen: STANDEN['oudewijvenknoop'].map((p, i) => ({ p, soort: 'ab'[i], dik: 16, streng: true, begin: 'staand', eind: 'eind' })),
    labels: [{ t: 'kort eind', x: 60, y: 30, naar: [106, 40] }, { t: 'staand part', x: 44, y: 146, naar: [40, 118] }],
  },

  // ---- knots from the Handboek Scouting technieken (Vianney 2008, §2.3.13-2.3.19, §2.7.3, §2.8, §2.9) ----

  // Gareelsteek (artillery loop, ABOK #1050), as the book's last figure has it (§2.3.17), drawn anew: from the lower
  // end up, the rope goes under the curl and over the upper part, up the right-hand column under both legs of the loop,
  // over the top as a small loop that lies over the upper part, out to the right as the loop (under the upper part,
  // over the column, back the same way), round the curl at the bottom, and up as the upper part.
  'touw-gareelsteek': {
    w: 300, h: 250, titel: 'Gareelsteek: een vaste lus midden in het touw, die opzij uitsteekt. Het touw loopt van onder naar boven; de lus steekt naar rechts.',
    strengen: [{ p: STANDEN.gareelsteek, dik: 11, streng: true }],
    labels: [{ t: 'lus', x: 262, y: 106 }],
  },
  // Treksteek (highwayman's hitch, as §2.3.13 tells it): bight 1 behind the branch, hanging over the front; bight 2
  // of the load end pushed up through it; bight 3 of the other end pushed up through bight 2. Bight 1 lies over the
  // legs of 2, the legs of 3 over bight 1, and bight 2 over the legs of 3. A pull on the end of 3 frees it all.
  'touw-treksteek': {
    w: 300, h: 240, titel: 'Treksteek: drie bochten boven de tak. Bocht 1 ligt om de tak, bocht 2 zit door bocht 1, bocht 3 zit door bocht 2. Aan het ene eind hangt de last; trek je aan het andere eind, dan schiet alles los.',
    strengen: [{ ...paal(116, -10, 310, 25), effen: true }, { p: STANDEN.treksteek, dik: 10, streng: true }],
    labels: [{ t: '1', x: 226, y: 86, anker: 'start' }, { t: '2', x: 188, y: 60, anker: 'start' }, { t: '3', x: 172, y: 22, anker: 'start' },
      { t: 'last', x: 112, y: 230, anker: 'end' }, { t: 'trek: los', x: 176, y: 216, anker: 'start' }, { t: 'tak', x: 286, y: 98, anker: 'end' }],
  },
  // Zitsteek (fireman's chair knot, §2.3.14): two loops laid half over each other, the left part of the right loop
  // pulled left through the left loop and the right part of the left loop right through the right loop (a handcuff
  // knot), drawn flat, the loops pulled long. Then each end makes a half hitch round the neck of the loop on its side,
  // as in the trompetsteek. The central crossings are those of the book's figure, worked out strand by strand.
  'touw-zitsteek': {
    w: 360, h: 170, titel: 'Zitsteek: twee lussen naast elkaar, in het midden de knoop, en om de hals van elke lus een halve steek met het eind aan die kant.',
    strengen: [{ p: STANDEN.zitsteek, dik: 9.5, streng: true, begin: 'staand', eind: 'staand' }],
    labels: [{ t: 'lus', x: 30, y: 124, anker: 'start' }, { t: 'lus', x: 330, y: 124, anker: 'end' }, { t: 'halve steek', x: 110, y: 156, naar: [152, 84] },
      { t: 'halve steek', x: 250, y: 156, naar: [210, 84] }],
  },
  // Topreepsteek (§2.3.15): two overhand knots in the line, a little apart; the end goes round the peg and back up,
  // through the knot farthest from it and then through the other, over and under the knots' parts in turn. Each
  // knot is an open trefoil (enkeleKnoop).
  'touw-topreepsteek': () => {
    return knoop({
      w: 280, h: 252, titel: 'Topreepsteek: twee enkele knopen in de lijn. Het eind gaat om de haring en terug omhoog, eerst door de bovenste knoop en dan door de onderste.',
      voor: '<path d="M4 242H276" class="lijn stil"/>',
      strengen: [{ p: [[150, 196], [150, 252]], soort: 'paal', dik: 10, effen: true }, { p: STANDEN.topreepsteek, dik: 8, streng: true, begin: 'staand', eind: 'eind' }],
      labels: [{ t: 'naar de tent', x: 84, y: 14, anker: 'end' }, { t: 'enkele knopen', x: 6, y: 112, anker: 'start' }, { t: 'eind', x: 72, y: 190, anker: 'end', naar: [130, 188] },
        { t: 'haring', x: 162, y: 248, anker: 'start' }],
    });
  },
  // Bootsmanstoeltje (§2.3.18), both from the animation. 1: the hitch round the plank, pulled tight, close by; 2: the whole
  // seat from the front: the same hitch at each end, each tied above it with a paalsteek, and you sit between them.
  'touw-bootsmanstoeltje': () => {
    // a plank between x1 and x2, seen from above by `boven` and from the right by `opzij`; m: how large, (cx, cy): its middle
    const plank = ([x1, x2], { boven, opzij, m, cx, cy }) => {
      const [cb, sb, ca, sa] = [Math.cos(boven), Math.sin(boven), Math.cos(opzij), Math.sin(opzij)];
      const hoek = ([x, y, z]) => `${r1(cx + m * (x * ca - z * sa))} ${r1(cy - m * (y * cb - (x * sa + z * ca) * sb))}`;
      const vlak = (klasse, ...p) => `<path d="M${p.map(hoek).join('L')}Z" class="${klasse}"/>`; const [y, z] = [0.9, 3];
      return vlak('tw-hout', [x1, -y, z], [x2, -y, z], [x2, y, z], [x1, y, z]) + (opzij ? vlak('tw-hout', [x2, -y, z], [x2, -y, -z], [x2, y, -z], [x2, y, z]) : '')
        + vlak('tw-hout-licht', [x1, y, z], [x2, y, z], [x2, y, -z], [x1, y, -z]);
    };
    const laag = achterEnVoor([...STANDEN.bootsmanstoeltje, [124.6, -10, 20]], 7);       // up and out of the picture
    const steek = `<svg width="200" height="228" viewBox="0 0 200 228">${laag(false)}${plank([-19, 9], { boven: 0.62, opzij: 0.42, m: 7, cx: 112, cy: 178 })}${laag(true)}</svg>${tekst(4, 14, 'naar de paalsteek', { maat: 10, anker: 'start' })}${tekst(100, 246, '1 de steek om de plank', { maat: 11, klasse: 'stil' })}`;
    // one rope of the seat, `s` 1 at the right and -1 at the left: down through the paalsteek, round the plank and up again
    const [W, Y] = [32, 160]; const ps = STANDEN.paalsteek.map(([x, y, z]) => [(x - 140) * 0.34 + 17, (y - 60) * 0.34 + 109, z]);
    const onder = STANDEN['bootsmanstoeltje-voor'].filter(([, y]) => y > 154).map(([x, y, ...rest]) => [x, y + Y - 170, ...rest]);
    const touwen = [1, -1].map((s) => achterEnVoor([[ps[0][0], -8, 0.1], ...ps.slice(0, 37), ...onder, ...ps.slice(81, -4)].map(([x, y, ...rest]) => [r1(100 + s * (W + x)), r1(y), ...rest]), 4, { fijn: true }));
    // you: every part with a dark edge, like the rope; the arms and hands lie over the ropes
    const deel = (d, dik, k) => ['rand', ''].map((r) => `<path d="${d}" style="fill:none;stroke:${r ? `var(--tw-${k}-rand)` : k === 'ring' ? 'var(--stil)' : `var(--tw-${k})`};stroke-width:${r ? dik : dik - 2.6};stroke-linecap:round;stroke-linejoin:round"/>`).join('');
    const vorm = (d, k) => `<path d="${d}" style="fill:var(--tw-${k});stroke:var(--tw-${k}-rand);stroke-width:1.3;stroke-linejoin:round"/>`;
    const beide = (doe) => [1, -1].map((s) => doe((x) => 100 + s * x)).join('');
    const benen = beide((x) => deel(`M${x(19)} 175L${x(18)} 212`, 15, 'ring') + vorm(`M${x(10)} 211H${x(26)}Q${x(31)} 221 ${x(24)} 222H${x(12)}Q${x(8)} 221 ${x(10)} 211Z`, 'ring'));
    const schoot = beide((x) => deel(`M${x(13)} 152L${x(19)} 173`, 26, 'ring'));
    const romp = deel('M100 34V50', 13, 'hand') + vorm('M91 44Q100 52 109 44L126 49Q133 52 132 62L126 104L127 143Q100 150 73 143L74 104L68 62Q67 52 74 49Z', 'b');
    const hoofd = `<ellipse cx="100" cy="24" rx="12.5" ry="15" style="fill:var(--tw-hand);stroke:var(--tw-hand-rand);stroke-width:1.3"/>${vorm('M87 25Q84 6 100 6Q116 6 113 25Q110 16 104 15Q95 18 90 16Q88 19 87 25Z', 'paal')}`
      + '<path d="M95.5 25V27M104.5 25V27M95 32Q100 36 105 32" style="fill:none;stroke:var(--tw-hand-rand);stroke-width:1.5;stroke-linecap:round"/>';
    const armen = beide((x) => deel(`M${x(28)} 57L${x(48)} 87L${x(43)} 66`, 12, 'hand') + deel(`M${x(28)} 57L${x(38)} 72`, 15, 'b') + deel(`M${x(39)} 61H${x(45)}`, 9, 'hand'));
    const stoel = `<g transform="translate(204 0)">${touwen.map((t) => t(false)).join('')}${plank([-W / 4 - 9, W / 4 + 9], { boven: 0.5, opzij: 0, m: 4, cx: 100, cy: Y })}${benen}${schoot}${romp}${hoofd}${touwen.map((t) => t(true)).join('')}${armen}`
      + `<path d="M159 121L166 119" class="lijn"/>${tekst(168, 122, 'paalsteek', { maat: 10, anker: 'start' })}${tekst(100, 246, '2 aan beide kanten, jij ertussen', { maat: 11, klasse: 'stil' })}</g>`;
    return svg(420, 252, 'Bootsmanstoeltje. 1: de steek om de plank. Twee slagen liggen naast elkaar over de plank, de derde klemt ze langs beide randen vast. Beide einden gaan omhoog naar een paalsteek. 2: het hele stoeltje van voren. Om elk eind van de plank zit een steek, met een paalsteek net boven je heup. Je zit op de plank, precies tussen de twee touwen, en houdt ze vast.', steek + stoel);
  },
  // Galeisteek (marlinespike hitch, §2.3.19): a loop in the rope, laid over the standing part; the rod goes
  // over the sides of the loop and under the standing part. The end comes out behind the loop, at the top. It holds only while the
  // pull is on the standing part.
  'touw-galeisteek': {
    w: 300, h: 236, titel: 'Galeisteek: een lus in het touw met een stok erdoor. De stok ligt over de zijkanten van de lus en onder het touw dat naar de last gaat.',
    strengen: [{ ...paal(110, -10, 310, 26.4), effen: true }, { p: STANDEN.galeisteek, dik: 11, streng: true, begin: 'staand', eind: 'eind' }],
    labels: [{ t: 'stok', x: 286, y: 88, anker: 'end' }, { t: 'naar de last', x: 166, y: 226, anker: 'start' }, { t: 'eind', x: 180, y: 18, anker: 'start' }],
  },
  // Leeuwerikskop (cow hitch, lark's head, §2.9.4), from the side of the bight: the bight lies across the front of
  // the stick, its two legs go up over the stick, down behind it and come out under it, through the bight.
  'touw-leeuwerikskop': {
    w: 300, h: 210, titel: 'Leeuwerikskop: een bocht om een stok of door een oog. De bocht ligt dwars over de twee einden heen.',
    strengen: [{ ...paal(52, -10, 310, 41), effen: true }, { p: STANDEN.leeuwerikskop, dik: 14, streng: true, begin: 'staand', eind: 'eind' }],
    labels: [{ t: 'stok, ring of oog', x: 290, y: 22, anker: 'end' }, { t: 'dwars stuk', x: 62, y: 124, naar: [121, 92] }, { t: 'staand part', x: 72, y: 178, naar: [126, 160] }, { t: 'werkend eind', x: 230, y: 178, naar: [172, 162] }],
  },
};

/** An overhand knot in a line that comes down from above, as an open trefoil with its crossings over and under in
 *  turn, around (cx, cy); the line comes in and goes out on the left, at about x = cx - 38. */
function enkeleKnoop(cx, cy, sx = 10, sy = 12, n = 40) {
  const uit = [];
  for (let i = n - 4; i >= 4; i--) {
    const t = Math.PI + (2 * Math.PI * i) / n;
    const x = Math.sin(t) + 2 * Math.sin(2 * t); const y = Math.cos(t) - 2 * Math.cos(2 * t);
    uit.push([r1(cx + y * sx), r1(cy + x * sy), r1(Math.sin(3 * t) * 100) / 100]);
  }
  return uit;
}

Object.assign(TEKENINGEN, plattingen(knoopBinnen));

export default Object.fromEntries(Object.entries({ ...TEKENINGEN, ...SPLITSEN }).map(([naam, def]) => [naam, typeof def === 'function' ? def : () => knoop(def)]));
