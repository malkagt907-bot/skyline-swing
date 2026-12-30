// The five long bridges: four road suspension bridges (deck height = L.deckY) and the arched steel bridge of the north railway.
import * as L from './layout.js';
const LEN = 906, HW = 11.6, ROAD = 9.6, T1 = 250, T2 = LEN - 250, TOP = 62, LOW = 16.5, A0 = 60, CAB = 12.25;
const STYLE = { 'west-north': { c: 0xcc5340, t: 'metal' }, 'west-south': { c: 0x3f9c96, t: 'metal' }, 'east-north': { c: 0xe6d6b0, t: 'stone' }, 'east-south': { c: 0xd9a95c, t: 'plaster' } };
const ASPH = { t: 'asphalt', c: 0x8d8f96 }, WALKW = { t: 'sidewalk', c: 0xe4dac6 }, KERB = { t: 'concrete', c: 0xcfc6b4 }, STEEL = { t: 'metal', c: 0xaab4bb }, WHITE = { t: 'plain', c: 0xf3efe2 }, YEL = { t: 'plain', c: 0xe9b63c };

function road(w, br) {
  const S = STYLE[br.id], Y = (s) => L.deckY(Math.max(0, Math.min(LEN, s)), LEN);
  // bridge frame: s = metres out from the wall, v = metres to the side
  const X = (s) => br.from + br.dir * s, at = (s) => w.base(X(s), br.c);
  const P = (s, y, v) => [X(s), y, br.c + v * br.dir];
  const solid = (s0, s1, v0, v1, y0, y1) => w.solid(X(s0), y0, br.c + v0 * br.dir, X(s1), y1, br.c + v1 * br.dir, 'bridge');
  /** Strip along the deck between two side positions, facing up (dy = height over the road). */
  const top = (b, s0, s1, v0, v1, dy, o) => b.quad(P(s0, Y(s0) + dy, v1), P(s1, Y(s1) + dy, v1), P(s1, Y(s1) + dy, v0), P(s0, Y(s0) + dy, v0), o);
  // ---- deck pieces: short where it climbs, long where it is flat
  const cuts = []; for (let s = 0; s < 200; s += 10) cuts.push(s); cuts.push(200); for (let s = 1; s <= 12; s++) cuts.push(200 + (506 * s) / 12); for (let s = 716; s <= LEN; s += 10) cuts.push(s);
  for (let i = 0; i + 1 < cuts.length; i++) {
    const a = cuts[i], e = cuts[i + 1], b = at((a + e) / 2), ya = Y(a), ye = Y(e);
    top(b, a, e, -ROAD, ROAD, 0, ASPH); top(b, a, e, -HW, -ROAD, 0, WALKW); top(b, a, e, ROAD, HW, 0, WALKW);
    for (const v of [-HW, HW]) {      // side girder in the bridge colour
      const f = v > 0, p = f ? [a, ya, e, ye] : [e, ye, a, ya];
      b.quad(P(p[0], p[1] - 1.5, v), P(p[2], p[3] - 1.5, v), P(p[2], p[3], v), P(p[0], p[1], v), { ...S, ao0: 0.7 });
    }
    b.quad(P(a, ya - 1.5, -HW), P(e, ye - 1.5, -HW), P(e, ye - 1.5, HW), P(a, ya - 1.5, HW), { t: 'concrete', c: 0x8d8a84 });
    for (const v of [-11.45, 11.45]) b.bar(P(a, ya + 1.08, v), P(e, ye + 1.08, v), 0.16, { ...S, h: 0.14, ends: false, shadow: false });      // hand rail
    for (const v of [-ROAD, ROAD]) top(b, a, e, v - 0.14, v + 0.14, 0.03, KERB);
  }
  for (const s of [0.02, LEN - 0.02]) { const b = at(s), y = Y(s), out = (s < 1) === (br.dir > 0); const l = P(s, y - 1.5, -HW), r = P(s, y - 1.5, HW), R = P(s, y - 0.03, HW), Lf = P(s, y - 0.03, -HW); if (out) b.quad(r, l, Lf, R, KERB); else b.quad(l, r, R, Lf, KERB); }
  // ---- deck solids and rails
  for (let s = 0; s < LEN - 0.01;) {
    const flat = s >= 200 && s < 706, end = flat ? 706 : s < 200 ? 200 : LEN; let n = Math.min(4, end - s); while (n > 2 && Math.abs(Y(s + n) - Y(s)) > 0.23) n -= 0.5; const y = Y(s + n / 2);
    solid(s, s + n, -HW, HW, y - 1.5, y); s += n;
  }
  for (const v of [-11.45, 11.45]) {
    solid(200, 706, v - 0.12, v + 0.12, 13, 14.15);
    for (const [a, e] of [[0, 200], [706, LEN]]) for (let s = a; s < e - 0.01; s += 8) { const n = Math.min(8, e - s), y = Y(s + n / 2); solid(s, s + n, v - 0.12, v + 0.12, Math.min(Y(s), Y(s + n)), y + 1.15); }
    for (let s = 2; s < LEN; s += s < 330 ? 4 : 12) at(s).box(X(s), Y(s) - 0.02, br.c + v * br.dir, 0.12, 1.1, 0.12, { ...S, no: 'tb', shadow: false });
  }
  // ---- paint
  for (let s = 6; s < LEN - 4; s += 9) for (const v of [-4.8, 4.8]) top(at(s), s, s + 3, v - 0.09, v + 0.09, 0.03, WHITE);
  for (let i = 0; i + 1 < cuts.length; i++) for (const v of [-0.22, 0.22]) top(at(cuts[i]), cuts[i], cuts[i + 1], v - 0.07, v + 0.07, 0.03, YEL);
  // ---- columns under the deck
  for (const s of [100, 170, 340, 420, 486, 566, 736, 806]) for (const v of [-7, 7]) {
    const x = X(s), z = br.c + v, h = Y(s) - 1.5;
    at(s).box(x, -6, z, 2.4, h + 6, 2.6, { t: 'concrete', c: 0xc4bcac, no: 'tb', ao0: 0.6, shadow: false }); w.solid(x - 1.2, -6, z - 1.3, x + 1.2, h, z + 1.3, 'bridge');
  }
  // ---- towers
  for (const s of [T1, T2]) {
    const x = X(s), b = at(s);
    for (const v of [-13.3, 13.3]) {
      const z = br.c + v;
      b.box(x, -6, z, 7, 8.2, 5.6, { t: 'stone', c: 0xd8cbb0, bevel: 0.5, no: 'b' }); w.solid(x - 3.5, -6, z - 2.8, x + 3.5, 2.2, z + 2.8, 'bridge');
      for (const [y0, y1, wx, wz] of [[2.2, 30, 4.6, 3.4], [30, 48, 4, 3], [48, TOP, 3.4, 2.7]]) { b.box(x, y0, z, wx, y1 - y0, wz, { ...S, no: 'b', ao0: 0.85 }); w.solid(x - wx / 2, y0, z - wz / 2, x + wx / 2, y1, z + wz / 2, 'bridge'); b.box(x, y1 - 0.8, z, wx + 0.7, 0.8, wz + 0.5, { ...S, c: 0xf1e6cb }); }
      b.box(x, TOP, z, 2.4, 1.6, 2, { ...S, bevel: 0.6, no: 'b' }); (w.data.lights = w.data.lights || []).push({ x, y: TOP + 2.2, z, floor: TOP, reach: 0, power: 0, color: [1, 0.08, 0.04], halo: 3 }); w.solid(x - 1.2, TOP, z - 1, x + 1.2, TOP + 1.6, z + 1, 'bridge');
    }
    for (const [y, h] of [[27, 3], [43, 3], [56.5, 4]]) { b.box(x, y, br.c, 3, h, 23.6, { ...S, no: 'ns' }); w.solid(x - 1.5, y, br.c - 11.8, x + 1.5, y + h, br.c + 11.8, 'bridge'); }
  }
  // ---- main cables and hangers
  const cable = (s) => {
    if (s >= T1 && s <= T2) { const u = (s - (T1 + T2) / 2) / ((T2 - T1) / 2); return LOW + (TOP + 0.8 - LOW) * u * u; }
    const t = s < T1 ? (s - A0) / (T1 - A0) : (LEN - A0 - s) / (T1 - A0), y0 = Y(A0) + 0.5;
    return y0 + (TOP + 0.8 - y0) * t - 14 * t * (1 - t);
  };
  for (const v of [-CAB, CAB]) {
    for (const [a, e, n] of [[A0, T1, 14], [T1, T2, 32], [T2, LEN - A0, 14]]) for (let i = 0; i < n; i++) {
      const s0 = a + ((e - a) * i) / n, s1 = a + ((e - a) * (i + 1)) / n;
      at((s0 + s1) / 2).bar(P(s0, cable(s0), v), P(s1, cable(s1), v), 0.7, { ...S, h: 1.5, ends: false, shadow: false });
    }
    for (let s = A0; s < LEN - A0 - 0.1;) {
      let n = 12; while (n > 3 && Math.abs(cable(s + n) - cable(s)) > 2.6) n -= 1; n = Math.min(n, LEN - A0 - s);
      const y0 = cable(s), y1 = cable(s + n), mid = (y0 + y1) / 2, half = Math.abs(y1 - y0) / 4 + 0.55; solid(s, s + n, v - 0.35, v + 0.35, mid - half, mid + half); s += n;
    }
    for (let s = A0 + 12; s < LEN - A0 - 6; s += 12) {
      const y0 = Y(s) - 0.3, y1 = cable(s); if (y1 - y0 < 1.8 || Math.abs(s - T1) < 6 || Math.abs(s - T2) < 6) continue;
      { const p = P(s, y1 + 0.9, v); (w.data.lights = w.data.lights || []).push({ x: p[0], y: p[1], z: p[2], floor: Y(s), reach: 9, power: 0.55, color: [1, 0.72, 0.40], halo: 1.5 }); }      // lamps on the cables
      at(s).box(X(s), y0, br.c + v * br.dir, 0.22, y1 - y0, 0.22, { ...STEEL, no: 'tb', shadow: false });
    }
    for (const s of [A0, LEN - A0]) { at(s).box(X(s), Y(s) - 0.4, br.c + v * br.dir, 3, 1.8, 1, { ...S, bevel: 0.3 }); solid(s - 1.5, s + 1.5, v - 0.5, v + 0.5, Y(s) - 0.4, Y(s) + 1.4); }
  }
}

// ---------------------------------------------------------------- the railway bridge: flat deck, arched trusses outside the train space
function rail(w, br) {
  const x = br.c, y = L.RAIL.y, hw = L.RAIL.w / 2, z0 = br.from, z1 = br.to, len = z0 - z1, side = hw + 0.75, chordY = y + 7.9;
  const S = { t: 'metal', c: 0x5f8f7a }, D = { t: 'metal', c: 0x49705f };
  const n = 20, step = len / n;
  for (let i = 0; i < n; i++) {
    const a = z0 - i * step, e = a - step, m = (a + e) / 2, b = w.base(x, m);
    b.quad([x - hw, y, a], [x + hw, y, a], [x + hw, y, e], [x - hw, y, e], { t: 'concrete', c: 0xb9b2a4 });
    b.quad([x - hw, y - 0.9, e], [x + hw, y - 0.9, e], [x + hw, y - 0.9, a], [x - hw, y - 0.9, a], { ...D, ao: 0.8 });
    b.quad([x + hw, y - 0.9, a], [x + hw, y - 0.9, e], [x + hw, y, e], [x + hw, y, a], S);
    b.quad([x - hw, y - 0.9, e], [x - hw, y - 0.9, a], [x - hw, y, a], [x - hw, y, e], S);
    w.solid(x - hw, y - 0.9, e, x + hw, y, a, 'bridge');
  }
  b0: { const b = w.base(x, z1); b.quad([x + hw, y - 0.9, z1], [x - hw, y - 0.9, z1], [x - hw, y - 0.03, z1], [x + hw, y - 0.03, z1], D); }
  // trusses
  const spans = 8, sl = len / spans, N = 8, top = (t) => chordY + 9 * Math.sin(Math.PI * t);
  for (let k = 0; k < spans; k++) {
    const a = z0 - k * sl;
    for (const s of [-1, 1]) {
      const X = x + s * side;
      for (let i = 0; i < N; i++) {
        const za = a - (sl * i) / N, zb = a - (sl * (i + 1)) / N, ya = top(i / N), yb = top((i + 1) / N), b = w.base(x, (za + zb) / 2);
        b.bar([X, ya, za], [X, yb, zb], 0.6, { ...S, h: 1.4, ends: false, shadow: false });      // arched top chord
        b.bar([X, y - 0.6, za], [X, y - 0.6, zb], 0.5, { ...S, h: 1.4, ends: false, shadow: false });
        b.box(X, y - 0.9, za, 0.5, ya - y + 1.2, 0.5, { ...S, no: 'tb', shadow: false }); w.solid(X - 0.25, y - 0.9, za - 0.25, X + 0.25, ya + 0.3, za + 0.25, 'bridge');
        b.bar([X, y, i < N / 2 ? za : zb], [X, i < N / 2 ? yb : ya, i < N / 2 ? zb : za], 0.3, { ...D, ends: false, shadow: false });
        w.solid(X - 0.3, (ya + yb) / 2 - 0.7, zb, X + 0.3, (ya + yb) / 2 + 0.7, za, 'bridge');
        if (i === 2 || i === 4 || i === 6) { const cy = top(i / N) - 0.25; b.box(x, cy, za, side * 2, 0.5, 0.5, { ...D, no: 'ew', shadow: false }); w.solid(x - side, cy, za - 0.25, x + side, cy + 0.5, za + 0.25, 'bridge'); }
      }
    }
  }
  // piers, a stone post on each side rises through the deck line
  for (let k = 0; k <= spans; k++) {
    const z = Math.min(z0 - 0.8, Math.max(z1 + 3, z0 - k * sl)), b = w.base(x, z);
    b.box(x, y - 2.1, z, side * 2 + 1.6, 1.2, 3.4, { t: 'stone', c: 0xd8cbb0 }); w.solid(x - side - 0.8, y - 2.1, z - 1.7, x + side + 0.8, y - 0.9, z + 1.7, 'bridge');
    if (k === 0) continue;
    for (const s of [-1, 1]) { b.box(x + s * 3.6, -6, z, 2.2, y + 3.9, 2.6, { t: 'stone', c: 0xc9bca2, no: 'tb', ao0: 0.6 }); w.solid(x + s * 3.6 - 1.1, -6, z - 1.3, x + s * 3.6 + 1.1, y - 2.1, z + 1.3, 'bridge'); }
  }
}

export function build(w) { for (const br of L.BRIDGES) (br.rail ? rail : road)(w, br); }
