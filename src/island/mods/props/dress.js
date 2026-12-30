// Dresses every free roof and the alleys. Knows nothing about the building styles: it looks at w.roofs and at the solids
// (w.boxes) to find out what is really there (parapets, huts, round corners, fire escapes).
import { C } from './util.js';
const H = Math.PI / 2, RY = { s: 0, e: H, n: Math.PI, w: -H };

/** Fast questions about the solids built so far. */
class Solids {
  constructor(w) { this.w = w; this.n = 0; this.g = new Map(); }
  sync() { const B = this.w.boxes; for (; this.n < B.length; this.n++) { const b = B[this.n]; for (let i = Math.floor(b.min.x / 8); i <= Math.floor(b.max.x / 8); i++) for (let j = Math.floor(b.min.z / 8); j <= Math.floor(b.max.z / 8); j++) { const k = i * 4096 + j; let a = this.g.get(k); if (!a) this.g.set(k, (a = [])); a.push(b); } } }
  *near(x0, z0, x1, z1) { this.sync(); for (let i = Math.floor(x0 / 8); i <= Math.floor(x1 / 8); i++) for (let j = Math.floor(z0 / 8); j <= Math.floor(z1 / 8); j++) yield* this.g.get(i * 4096 + j) || []; }
  hit(x0, y0, z0, x1, y1, z1) { for (const b of this.near(x0, z0, x1, z1)) if (b.min.x < x1 && b.max.x > x0 && b.min.y < y1 && b.max.y > y0 && b.min.z < z1 && b.max.z > z0) return true; return false; }
  /** Highest solid top at a point between ylo and yhi, or null. */
  top(x, z, ylo, yhi) { let t = null; for (const b of this.near(x, z, x, z)) if (b.min.x <= x && b.max.x >= x && b.min.z <= z && b.max.z >= z && b.max.y >= ylo && b.max.y <= yhi && (t === null || b.max.y > t)) t = b.max.y; return t; }
  inside(x, y, z) { return this.hit(x - 0.02, y - 0.02, z - 0.02, x + 0.02, y + 0.02, z + 0.02); }
}

export function dressAll(w) {
  const { L } = w, S = new Solids(w), LOTS = L.LOTS, count = {}, has = (n) => w.prefabs.has(n);
  const put = (n, x, y, z, ry = 0, s = 1, o) => { if (!has(n)) return; count[n] = (count[n] || 0) + 1; w.put(n, x, y, z, ry, s, o); };
  const lotAt = (x, z) => LOTS.find((l) => x > l.x0 && x < l.x1 && z > l.z0 && z < l.z1);

  // ---------------------------------------------------------------- collect roofs
  const roofs = [];
  for (const r of w.roofs) {
    const cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2, lot = lotAt(cx, cz); if (!lot || r.y < 3) continue;
    const q = { x0: Math.max(r.x0, lot.x0 + 0.5), x1: Math.min(r.x1, lot.x1 - 0.5), z0: Math.max(r.z0, lot.z0 + 0.5), z1: Math.min(r.z1, lot.z1 - 0.5), y: r.y, lot, free: r.free !== false, kind: r.kind, used: [], side: {} };
    q.w = q.x1 - q.x0; q.d = q.z1 - q.z0; q.cx = (q.x0 + q.x1) / 2; q.cz = (q.z0 + q.z1) / 2; q.r = L.rng(lot.id * 31 + Math.round(r.y * 7) + 5);
    for (const s of 'nsew') {      // what lies outside this edge of the LOT (only if the roof reaches it)
      const x = s === 'e' ? lot.x1 + 2.5 : s === 'w' ? lot.x0 - 2.5 : q.cx, z = s === 's' ? lot.z1 + 2.5 : s === 'n' ? lot.z0 - 2.5 : q.cz;
      const gap = s === 'e' ? lot.x1 - q.x1 : s === 'w' ? q.x0 - lot.x0 : s === 's' ? lot.z1 - q.z1 : q.z0 - lot.z0, zn = L.zoneAt(x, z);
      q.side[s] = gap > 1.6 ? 'own' : zn !== 'block' ? zn : lotAt(x, z) ? 'party' : 'alley';
    }
    roofs.push(q);
  }
  const roofOf = (id) => roofs.filter((r) => r.lot.id === id);
  const wallX = { e: (l) => l.x1, w: (l) => l.x0, s: (l) => l.z1, n: (l) => l.z0 };
  const inner = { e: [-1, 0], w: [1, 0], s: [0, -1], n: [0, 1] };
  const reach = (r, s) => r.side[s] !== 'own' && r.side[s] !== 'party';
  const P = (s, v, u) => (s === 'e' || s === 'w' ? [v, u] : [u, v]);      // v = across the edge, u = along it

  // ---------------------------------------------------------------- rope bridges
  const spans = [];      // {x, z, ax, y}
  /** Height of the wall top under the end of a bridge (parapet or roof), null when there is no wall there. */
  const lip = (r, s, u, hw) => {
    let t = null; for (const k of [-hw, 0, hw]) { const [x, z] = P(s, wallX[s](r.lot) + (inner[s][0] + inner[s][1]) * 0.16, u + k), q = S.top(x, z, r.y - 0.15, r.y + 1.4); if (q === null) return null; t = Math.max(t === null ? -1e9 : t, q); } return t;
  };
  function tryBridge(A, sa, B, sb, name, width, maxDy) {
    const va = wallX[sa](A.lot), vb = wallX[sb](B.lot), len = name === 'rope_bridge' ? 5 : 14, gap = Math.abs(vb - va), ax = sa === 'e' ? 'x' : 'z';
    if (Math.abs(gap - len) > 0.7 || Math.abs(A.y - B.y) > maxDy || !reach(A, sa) || !reach(B, sb)) return false;
    const lo = ax === 'x' ? Math.max(A.z0, B.z0) : Math.max(A.x0, B.x0), hi = ax === 'x' ? Math.min(A.z1, B.z1) : Math.min(A.x1, B.x1); if (hi - lo < 3.4) return false;
    const low = A.y <= B.y ? A : B, high = low === A ? B : A, sl = low === A ? sa : sb, sh = low === A ? sb : sa;
    for (const t of [0.5, 0.32, 0.68, 0.2, 0.8]) {
      const u = lo + 1.6 + (hi - lo - 3.2) * t, y0 = lip(low, sl, u, width / 2); if (y0 === null) continue;
      const step = high.y - low.y > 0.6, y1 = lip(high, sh, u, width / 2); if (y1 === null) continue; if (!step && Math.abs(y1 - y0) > 0.5) continue;
      const y = Math.max(y0, step ? y0 : y1) + 0.06, m = (va + vb) / 2, [x, z] = P(sa, m, u), hx = ax === 'x' ? gap / 2 - 0.05 : width / 2 + 0.15, hz = ax === 'x' ? width / 2 + 0.15 : gap / 2 - 0.05;
      if (S.hit(x - hx, y - 1.3, z - hz, x + hx, y + 1.6, z + hz)) continue;
      if (spans.some((s) => Math.hypot(s.x - x, s.z - z) < (len > 8 ? 30 : 15) && Math.abs(s.y - y) < 14)) continue;
      put(name, x, y, z, ax === 'x' ? 0 : H, gap / len); spans.push({ x, z, ax, y, len, step });
      for (const [r, s, yy] of [[low, sl, y0], [high, sh, y1]]) {      // keep a landing place free, wooden step behind the parapet
        const [ix, iz] = inner[s], e = wallX[s](r.lot), [px, pz] = P(s, e, u); r.used.push([px + ix * 1.6 - 1.6, pz + iz * 1.6 - 1.6, px + ix * 1.6 + 1.6, pz + iz * 1.6 + 1.6]);
        if (r === high && step) put('ladder', px - ix * 0.01, y + 0.1, pz - iz * 0.01, RY[s], Math.max(0.7, (y1 - y + 0.05) / 3.7)); else if (yy - r.y > 0.45) { const a = px + ix * 0.78, c = pz + iz * 0.78; if (!S.hit(a - 0.3, r.y + 0.1, c - 0.3, a + 0.3, r.y + 0.4, c + 0.3)) put('step', a, r.y, c, RY[s]); }
      }
      return true;
    }
    return false;
  }
  const rr = L.rng(4242), mix = (a) => a.map((v) => [rr(), v]).sort((p, q) => p[0] - q[0]).map((v) => v[1]), al = mix(L.ALLEYS);
  let nb = 0, nl = 0;
  for (const dy of [0.5, 3.3]) for (const a of al) {
    if (nb >= 46) break;
    out: for (const A of roofOf(a.a)) for (const B of roofOf(a.b)) if (tryBridge(A, a.ax === 'x' ? 'e' : 's', B, a.ax === 'x' ? 'w' : 'n', 'rope_bridge', 1.5, dy)) { nb++; break out; }
  }
  const cross = []; for (const A of roofs) for (const B of roofs) if (Math.abs(B.lot.x0 - A.lot.x1 - 14) < 0.5 && Math.abs(A.cz - B.cz) < 14) cross.push([A, B]);
  for (const dy of [0.5, 3.3]) for (const [A, B] of mix(cross)) if (nl < 9 && A.y > 9 && tryBridge(A, 'e', B, 'w', 'rope_bridge_long', 1.6, dy)) nl++;
  // tire swings under every third bridge
  spans.forEach((s, i) => { if (s.len < 8 && i % 3 === 0 && s.y > 9 && !S.hit(s.x - 0.7, s.y - 4.4, s.z - 0.7, s.x + 0.7, s.y - 0.5, s.z + 0.7)) put('tire_swing', s.x, s.y - 0.3, s.z, s.ax === 'x' ? 0 : H); });

  // ---------------------------------------------------------------- alleys: ropes between the walls + things on the ground
  let k = 0;
  for (const a of al) {
    const A = LOTS[a.a], B = LOTS[a.b], X = a.ax === 'x', lo = X ? Math.max(A.z0, B.z0) : Math.max(A.x0, B.x0), hi = X ? Math.min(A.z1, B.z1) : Math.min(A.x1, B.x1), m = X ? a.x : a.z, at = (v, u) => (X ? [m + v, u] : [u, m + v]);
    k++;
    const kind = k % 8 === 0 ? 'alley_tires' : k % 5 < 3 ? 'alley_clothes' : null, y = kind === 'alley_tires' ? 5.6 : 5.2 + rr() * 3, u = lo + (hi - lo) * (0.25 + rr() * 0.5);
    if (kind && a.y > y + 1.5) {
      const [x, z] = at(0, u), [x0, z0] = at(-a.gap / 2 - 0.15, u), [x1, z1] = at(a.gap / 2 + 0.15, u), hx = X ? a.gap / 2 - 0.08 : 0.7, hz = X ? 0.7 : a.gap / 2 - 0.08;
      if (S.inside(x0, y, z0) && S.inside(x1, y, z1) && !S.hit(x - hx, y - 3.6, z - hz, x + hx, y + 0.5, z + hz)) put(kind, x, y, z, X ? 0 : H, a.gap / 5);
    }
    const sd = rr() < 0.5 ? -1 : 1; let p = lo + 1.6 + rr() * 2;      // one side only: more than 3 m stay free
    while (p < hi - 1.6) {
      const t = rr(), [n, len, dep] = t < 0.2 ? ['dumpster', 2.3, 1.3] : t < 0.42 ? ['crate_stack', 2.3, 1.1] : t < 0.58 ? ['barrel', 0.8, 0.8] : t < 0.72 ? ['trash_bags', 1.4, 1] : t < 0.86 ? ['planter', 1.9, 0.9] : ['pot_plant', 0.8, 0.8];
      const [x, z] = at(sd * (a.gap / 2 - dep / 2 - 0.12), p + len / 2), hx = (X ? dep : len) / 2, hz = (X ? len : dep) / 2;
      if (p + len < hi - 0.5 && L.zoneAt(x, z) === 'block' && !S.hit(x - hx, 0.35, z - hz, x + hx, 2, z + hz)) put(n, x, Math.max(0, S.top(x, z, 0.01, 0.34) || 0), z, X ? -sd * H : sd < 0 ? 0 : Math.PI);
      p += len + (n === 'barrel' && rr() < 0.6 ? 0.1 : 9 + rr() * 12);
    }
  }

  // ---------------------------------------------------------------- roofs
  const free = roofs.filter((r) => r.free && r.w > 3 && r.d > 3).sort((a, b) => b.y - a.y);
  const heli = new Set(free.filter((r) => r.y > 45 && Math.min(r.w, r.d) > 11.5 && !r.used.length).sort((a, b) => b.w * b.d - a.w * a.d).filter((r, i, all) => !all.slice(0, i).some((q) => Math.hypot(q.cx - r.cx, q.cz - r.cz) < 40)).slice(0, 5));
  const boards = []; let nBig = 0, gardenTurn = 0;
  const overlap = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
  /** Is this footprint on real roof, free of everything, h metres high? */
  const fits = (r, x, z, w2, d2, h, pad = 0.25, up = 0) => {
    const q = [x - w2 - pad, z - d2 - pad, x + w2 + pad, z + d2 + pad];
    if (x - w2 < r.x0 + 0.1 || x + w2 > r.x1 - 0.1 || z - d2 < r.z0 + 0.1 || z + d2 > r.z1 - 0.1 || r.used.some((u) => overlap(u, q))) return false;
    for (const i of [-1, 1]) for (const j of [-1, 1]) if (S.top(x + i * w2, z + j * d2, r.y - 0.2, r.y + 0.12) === null) return false;
    return !S.hit(x - w2, r.y + 0.14 + up, z - d2, x + w2, r.y + h, z + d2);
  };
  for (const r of free) {
    const R = r.r, area = r.w * r.d, D = r.lot.district, pick = (a) => a[Math.floor(R() * a.length)];
    const streets = [...'nsew'].filter((s) => ['avenue', 'street', 'ring'].includes(r.side[s])), along = (s) => (s === 'n' || s === 's' ? r.w : r.d);
    // the landing area: 42 % of the length, at the street end, the far end or in the middle
    const X = r.w > r.d, len = X ? r.w : r.d, c = len * 0.42, mode = R(), a0 = mode < 0.4 ? 0 : mode < 0.75 ? len - c : (len - c) / 2, o0 = X ? r.x0 : r.z0;
    const keep = X ? [o0 + a0, r.z0, o0 + a0 + c, r.z1] : [r.x0, o0 + a0, r.x1, o0 + a0 + c];
    const zones = [[o0, o0 + a0], [o0 + a0 + c, o0 + len]].filter(([p, q]) => q - p > 2.2).map(([p, q]) => (X ? [p, r.z0, q, r.z1] : [r.x0, p, r.x1, q]));
    const small = area < 70;
    /** Place a prefab (size w x d, front +Z) in the dressing zones. how: 'edge' = back against an edge, 'in' = anywhere, at least o.m from the edges. */
    const place = (n, pw, pd, h, how = 'edge', o = {}) => {
      if (!has(n)) return null; const zs = o.zone ? [o.zone] : zones, sc = o.s || 1;
      for (let t = 0; t < 14; t++) {
        const Z = pick(zs); if (!Z) return null; let x, z, ry; const s = pick([...'nsew']), turn = s === 'e' || s === 'w', hw = ((turn ? pd : pw) * sc) / 2, hd = ((turn ? pw : pd) * sc) / 2, m = how === 'edge' ? 0.3 : o.m || 0.6;
        if (Z[2] - Z[0] < 2 * hw + 0.2 || Z[3] - Z[1] < 2 * hd + 0.2) continue;
        x = Z[0] + hw + (Z[2] - Z[0] - 2 * hw) * R(); z = Z[1] + hd + (Z[3] - Z[1] - 2 * hd) * R(); ry = RY[s] + Math.PI;
        if (how === 'edge') { if (s === 'n') z = r.z0 + m + hd; if (s === 's') z = r.z1 - m - hd; if (s === 'w') x = r.x0 + m + hw; if (s === 'e') x = r.x1 - m - hw; if (o.avoidStreet && streets.includes(s) && t < 9) continue; } else { x = Math.max(r.x0 + m + hw, Math.min(r.x1 - m - hw, x)); z = Math.max(r.z0 + m + hd, Math.min(r.z1 - m - hd, z)); if (o.ry !== undefined) ry = o.ry; }
        if (x - hw < Z[0] - 0.05 || x + hw > Z[2] + 0.05 || z - hd < Z[1] - 0.05 || z + hd > Z[3] + 0.05) continue;
        if (!fits(r, x, z, hw, hd, h * sc, o.pad, o.up)) continue;
        if (o.crown && S.hit(x - o.crown * sc, r.y + h * sc * 0.45, z - o.crown * sc, x + o.crown * sc, r.y + h * sc, z + o.crown * sc)) continue;
        put(n, x, r.y + (o.up || 0), z, ry + (o.spin ? R() * 6 : 0), sc, { tint: o.tint }); r.used.push([x - hw, z - hd, x + hw, z + hd]); return [x, z, ry];
      }
      return null;
    };
    const green = (zone, up) => {      // trees first, then bushes and ferns around them
      const zw = zone[2] - zone[0], zd = zone[3] - zone[1], big = Math.min(zw, zd) > 5.5 && nBig < 12 && R() < 0.5; let tree = null;
      if (big && (tree = place('tree_big', 3, 3, 9, 'in', { s: 0.66 + R() * 0.16, m: 1.5, zone, up, crown: 3.2 }))) nBig++;
      if (!tree) tree = place(pick(['tree_a', 'tree_b', 'tree_blossom', 'tree_a']), 1.8, 1.8, 7.5, 'in', { s: 0.6 + R() * 0.2, m: 1.4, zone, up, crown: 2.6, spin: 1 });
      if (R() < 0.5) place(R() < 0.75 ? 'palm' : 'banana_plant', 1.2, 1.2, 7, 'in', { s: 0.62 + R() * 0.2, m: 0.8, zone, up, crown: 1, spin: 1 }); if (zw * zd > 60 && R() < 0.4) place(pick(['palm_small', 'tree_small']), 1.2, 1.2, 4, 'in', { s: 0.8, zone, up, spin: 1 });
      for (let i = 0; i < 2 + Math.min(2, zw * zd / 45); i++) place(pick(['bush', 'fern', 'bush_flower', 'fern', 'fern']), 1.2, 1.2, 1.2, 'in', { s: 0.7 + R() * 0.4, zone, up, spin: 1, pad: 0.02, m: 0.35 });
    };
    const hut = () => { if (small || S.hit(r.x0 + 1, r.y + 1.6, r.z0 + 1, r.x1 - 1, r.y + 2.2, r.z1 - 1)) return; place('stair_hut', 3.3, 3.9, 3, 'edge', { tint: r.lot.paint, avoidStreet: true }); };      // skip when the building brought its own
    const machines = (n) => { for (let i = 0; i < n; i++) { const t = R(); if (t < 0.5) place('ac_unit', 1.8, 1.5, 1.4, 'in'); else if (t < 0.75) place('vent_pipe', 0.9, 0.9, 1.5, 'in'); else place('vent_box', 3, 1.1, 1.6, 'in'); } };

    // ---- theme
    const t = R(); let th = small ? 'small' : heli.has(r) ? 'heli' : null;
    if (!th) { gardenTurn += D === 'downtown' ? 0.24 : D === 'low' ? 0.27 : 0.36; if (gardenTurn >= 1) { gardenTurn -= 1; th = 'garden'; } else th = D === 'low' ? (t < 0.3 ? 'laundry' : t < 0.55 ? 'cafe' : t < 0.8 ? 'solar' : 'play') : D === 'mid' ? (t < 0.25 ? 'laundry' : t < 0.45 ? 'cafe' : t < 0.62 ? 'play' : t < 0.76 ? 'solar' : 'utility') : t < 0.16 ? 'cafe' : t < 0.3 ? 'play' : t < 0.46 ? 'solar' : 'utility'; }
    count['roof:' + th] = (count['roof:' + th] || 0) + 1;

    // ---- billboard at the street edge
    if (th !== 'heli' && r.y < 62 && boards.length < 26) {
      const s = streets.filter((q) => along(q) > 9.6).sort((p, q) => (r.side[p] === 'avenue' ? 0 : 1) - (r.side[q] === 'avenue' ? 0 : 1))[0];
      if (s && (r.side[s] === 'avenue' || streets.length > 1) && !boards.some((b) => Math.hypot(b[0] - r.cx, b[1] - r.cz) < 38)) {
        const turn = s === 'e' || s === 'w', hw = turn ? 1.6 : 4.3, hd = turn ? 4.3 : 1.6, x = s === 'e' ? r.x1 - 0.2 - hw : s === 'w' ? r.x0 + 0.2 + hw : r.cx, z = s === 's' ? r.z1 - 0.2 - hd : s === 'n' ? r.z0 + 0.2 + hd : r.cz;
        if (fits(r, x, z, hw, hd, 6)) { const [ix, iz] = inner[s]; put(['billboard', 'billboard_3', 'billboard_2', 'billboard_4'][boards.length % 4], x - ix * 0.45, r.y, z - iz * 0.45, RY[s]); boards.push([r.cx, r.cz]); r.used.push([x - hw, z - hd, x + hw, z + hd]); }
      }
    }
    if (th === 'small') { const n = 1 + (area > 35); for (let i = 0; i < n; i++) R() < 0.5 ? place('ac_unit', 1.8, 1.5, 1.4, 'in', { m: 0.3 }) : place('pot_plant', 0.8, 0.8, 1.2, 'edge'); place('bush', 1.2, 1.2, 1, 'in', { s: 0.8, m: 0.3 }); }
    else if (th === 'heli') { const s = Math.min(1, (Math.min(r.w, r.d) / 2 - 0.5) / 6); for (const [x, z] of X ? [[r.x0 + 6 * s + 0.4, r.cz], [r.x1 - 6 * s - 0.4, r.cz], [r.cx, r.cz]] : [[r.cx, r.z0 + 6 * s + 0.4], [r.cx, r.z1 - 6 * s - 0.4], [r.cx, r.cz]]) if (fits(r, x, z, 4.3 * s, 4.3 * s, 6)) { put('helipad', x, r.y, z, 0, s); count.heliDone = (count.heliDone || 0) + 1; r.used.push([x - 6 * s, z - 6 * s, x + 6 * s, z + 6 * s]); break; } hut(); machines(2); place('antenna', 1.9, 1.7, 5.5, 'in', { m: 1 }); }
    else {
      if (th === 'garden') {
        for (const Z of zones) {      // a lawn with a wooden edge
          const g = [Math.max(Z[0], r.x0) + 0.5, Math.max(Z[1], r.z0) + 0.5, Math.min(Z[2], r.x1) - 0.5, Math.min(Z[3], r.z1) - 0.5], x = (g[0] + g[2]) / 2, z = (g[1] + g[3]) / 2, gw = g[2] - g[0], gd = g[3] - g[1];
          if (gw < 3 || gd < 3 || !fits(r, x, z, gw / 2, gd / 2, 1.2, 0)) { green(Z, 0); continue; }
          w.base(x, z).box(x, r.y + 0.005, z, gw, 0.12, gd, { t: 'wood', c: C.wood, no: 'bt' }); w.base(x, z).quad([g[0], r.y + 0.125, g[3]], [g[2], r.y + 0.125, g[3]], [g[2], r.y + 0.125, g[1]], [g[0], r.y + 0.125, g[1]], { t: 'grass', c: 0x74ad4c });
          const n = w.near(x, z), f = { t: 'wood', c: C.woodL, no: 'b' }; n.box(x, r.y, g[3], gw + 0.3, 0.22, 0.18, f); n.box(x, r.y, g[1], gw + 0.3, 0.22, 0.18, f); n.box(g[0], r.y, z, 0.18, 0.22, gd, f); n.box(g[2], r.y, z, 0.18, 0.22, gd, f);
          green(g, 0.12);
        }
        hut(); if (R() < 0.6) place('bench', 2, 1, 1.1, 'in'); if (R() < 0.35) place('crate_stack', 2.4, 1.2, 2, 'edge');
      } else if (th === 'utility') { hut(); if (R() < 0.5) place('water_tower', 4.1, 4.1, 7.4, 'in', { m: 0.8 }); machines(2); if (R() < 0.4) place('antenna', 1.9, 1.7, 5.5, 'in', { m: 1 }); if (R() < 0.4) place('crate_stack', 2.4, 1.2, 2, 'edge'); if (R() < 0.4) place('chimney', 1.4, 1.1, 2.9, 'edge', { tint: 0xb5634a }); place('pot_plant', 0.8, 0.8, 1.2, 'edge'); }
      else if (th === 'solar') {
        hut(); const Z = zones.slice().sort((a, b) => (b[2] - b[0]) * (b[3] - b[1]) - (a[2] - a[0]) * (a[3] - a[1]))[0];
        if (Z) for (let z = Z[1] + 1.4, i = 0; z < Z[3] - 1 && i < 3; z += 2.3, i++) for (let x = Z[0] + 1.6, j = 0; x < Z[2] - 1.2 && j < 4; x += 2.2, j++) if (fits(r, x, z, 1.1, 0.7, 1.5, 0.02)) { put('solar', x, r.y, z, 0); r.used.push([x - 1.1, z - 0.7, x + 1.1, z + 0.7]); }
        machines(2); if (R() < 0.35) place('water_tower', 4.1, 4.1, 7.4, 'in', { m: 0.8 });
      } else if (th === 'play') { if (R() < 0.6) place('trampoline', 4.6, 5.2, 2.5, 'in'); else place('monkey_bars', 4.6, 2, 3, 'in'); if (area > 190) place(R() < 0.5 ? 'trampoline' : 'monkey_bars', 4.8, 5.2, 3, 'in'); hut(); place('crate_stack', 2.4, 1.2, 2, 'edge'); place('barrel', 0.9, 0.9, 1, 'edge'); place('palm', 1.4, 1.4, 7, 'in', { s: 0.7, m: 0.9, crown: 1, spin: 1 }); machines(1); }
      else if (th === 'cafe') {
        hut(); const tints = [0xc8503c, 0x4fa396, 0xe0a648, 0x4a86b0], tint = pick(tints); if (R() < 0.45) place('pergola', 4.8, 3.6, 3, 'in');
        for (let i = 0; i < 2; i++) { const p = place('cafe_table', 2.9, 2.6, 3, 'in'); if (p && i < 2) put('parasol', p[0], r.y, p[1], R(), 0.98, { tint }); } if (R() < 0.6) place('string_lights', 5.4, 0.5, 3, 'in'); for (let i = 0; i < 1; i++) place('planter', 1.9, 0.9, 1.2, 'edge'); place('palm_small', 1.3, 1.3, 4, 'in', { s: 0.8, spin: 1 }); machines(1);
      } else { hut(); for (let i = 0; i < 1 + (area > 200); i++) place('clothes_line', 5.4, 1.1, 2.4, 'in'); if (R() < 0.6) place('crate_stack', 2.4, 1.2, 2, 'edge'); if (R() < 0.4) place('water_tower', 4.1, 4.1, 7.4, 'in', { m: 0.8 }); if (R() < 0.4) place('tree_small', 1.3, 1.3, 4, 'in', { s: 0.85, m: 1, spin: 1 }); machines(1); }
    }
    // ---- green hanging over the edges
    if (r.lot.h < 64 && (th === 'garden' || R() < (D === 'mid' ? 0.16 : 0.06))) for (const s of [...'nsew'].filter((q) => reach(r, q)).sort((p, q) => streets.includes(q) - streets.includes(p)).slice(0, th === 'garden' ? 2 : 1)) {
      const A = along(s), n = th === 'garden' && R() < 0.5 ? 2 : 1;
      for (let i = 0; i < n; i++) {
        const u = (s === 'n' || s === 's' ? r.x0 : r.z0) + A * ((i + 0.2 + R() * 0.6) / n), e = wallX[s](r.lot), [ix, iz] = inner[s], t2 = lip(r, s, u, 0.6); if (t2 === null) continue;
        const [x, z] = P(s, e, u); if (S.hit(x - ix * 0.5 - 0.6, t2 - 3.4, z - iz * 0.5 - 0.6, x - ix * 0.5 + 0.6, t2 + 1, z - iz * 0.5 + 0.6) && S.hit(x - ix * 0.6 - 0.1, t2 - 3, z - iz * 0.6 - 0.1, x - ix * 0.6 + 0.1, t2 + 1, z - iz * 0.6 + 0.1)) continue;
        put('vine', x - ix * 0.34, t2 + 0.12, z - iz * 0.34, RY[s], 0.8 + R() * 0.4); put('ledge_green', x + ix * 0.05, t2 + 0.04, z + iz * 0.05, RY[s], 0.95 + R() * 0.3);
      }
    }
  }
  w.data.props = count; count.bridges = nb; count.longBridges = nl; count.billboards = boards.length; count.roofs = free.length;
}
