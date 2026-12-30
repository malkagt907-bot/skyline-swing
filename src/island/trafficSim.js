// CITY TRAFFIC, PURE SIMULATION (no three.js, no Math.random, fixed time step, no allocations per step).
// Cars drive on the right, exactly along lane centres. They can never meet, because:
//  1. in a lane every car keeps a braking distance to the one ahead (Gipps rule + a hard stop),
//  2. a crossing may only be entered with a permit; a permit is given only when no car holds a path whose SWEPT AREA touches mine
//     (all pairs are worked out once, from the real car shapes) AND the lane behind the crossing has room for me (no gridlock),
//  3. turns that a long vehicle cannot make without touching a sidewalk or a waiting car do not exist for it.
import { AVENUES, STREETS, RING, SIDEWALK, edge, rng } from './layout.js';

/** Sizes in metres (l = length, w = width, h = height), n = how many, v = cruising speed range. traffic.js replaces the sizes with the measured ones of the real models. */
export const TYPES = {
  taxi: { l: 4.3, w: 1.9, h: 1.6, n: 14, v: [8, 10] }, car_compact: { l: 3.7, w: 1.8, h: 1.5, n: 15, v: [7.5, 9.5] }, car_family: { l: 4.5, w: 1.9, h: 1.6, n: 12, v: [7.5, 9.5] },
  pickup_fruit: { l: 4.8, w: 1.95, h: 1.9, n: 6, v: [7, 8.5] }, van_banana: { l: 4.8, w: 2, h: 2.3, n: 5, v: [7, 8.5] }, icecream_truck: { l: 5.2, w: 2.1, h: 2.7, n: 3, v: [6, 7] },
  bus: { l: 9.5, w: 2.5, h: 3.1, n: 4, v: [6.5, 8] }, jeep: { l: 3.9, w: 1.9, h: 1.8, n: 6, v: [8, 10] }, scooter: { l: 1.9, w: 0.8, h: 1.3, n: 5, v: [7, 9] },
};
export const STEP = 1 / 30;
const R0 = -7.25, RR = 160 + R0, ARC = Math.PI * RR, PER = 1240 + 2 * ARC;       // centre line of the ring street
const GAP = 1.8, BRAKE = 2.6, HARD = 9, ACCEL = 2.2, TAU = 0.5, LAT = 2.6, DS = 0.25;
const CYCLE = { green: 13, clear: 4 };                                             // traffic lights on the two big avenue crossings

// ------------------------------------------------------------------------------------------------ roads
const ROADS = [];
for (const r of [...AVENUES, ...STREETS]) ROADS.push({ kind: r.dir, c: r.c, w: r.w, half: r.w / 2 - SIDEWALK, lanes: r.w > 15 ? [1.9, 5.6] : [1.75], skip: r.skip, band: !!r.skipBand, main: r.w > 15 });
const RINGROAD = { kind: 'ring', c: R0, w: RING.d1 - RING.d0, half: 3.75, lanes: [1.8], main: false }; ROADS.push(RINGROAD);

const strip = (r, x, z, grow) => { const v = r.kind === 'x' ? z : x, u = r.kind === 'x' ? x : z; return Math.abs(v - r.c) <= r.half + grow && !(r.band && Math.abs(u) < 33.5) && !(r.skip && u > r.skip[0] && u < r.skip[1]); };
const ROUND = 3.2;      // kerb radius at street corners, as drawn by roads.js (corners at the ring street are treated as square: stricter)
/** Is this ground point driving surface? grow < 0 = keep that far from the kerb. */
export function asphaltAt(x, z, grow = 0) {
  const e = edge(x, z); if (e > -3.5 + grow) return false; if (e >= -11 - grow) return true;
  for (const r of ROADS) {
    if (r.kind !== 'ring' && strip(r, x, z, grow)) return true;
  }
  for (const a of ROADS) {                                                         // rounded kerb between two streets that really meet here
    if (a.kind !== 'x') continue; const dz = Math.abs(z - a.c) - a.half; if (dz < 0 || dz > ROUND || !strip(a, x, a.c, 0)) continue;
    for (const b of ROADS) { if (b.kind !== 'z') continue; const dx = Math.abs(x - b.c) - b.half; if (dx >= 0 && dx <= ROUND && strip(b, b.c, z, 0) && Math.hypot(ROUND - dx, ROUND - dz) >= ROUND - grow) return true; }
  }
  return false;
}
/** Point on a road: u along it, off = metres to the right of the centre line when driving towards +u. */
function at(r, u, off) {
  if (r.kind === 'x') return [u, r.c + off]; if (r.kind === 'z') return [r.c - off, u];
  const R = RR + off; u = ((u % PER) + PER) % PER;
  if (u < 620) return [u - 310, R]; if (u < 620 + ARC) { const a = Math.PI / 2 - (u - 620) / RR; return [310 + Math.cos(a) * R, Math.sin(a) * R]; }
  if (u < 1240 + ARC) return [310 - (u - 620 - ARC), -R]; const a = -Math.PI / 2 - (u - 1240 - ARC) / RR; return [-310 + Math.cos(a) * R, Math.sin(a) * R];
}
function ringU(x, z) {
  if (Math.abs(x) <= 310) return z > 0 ? x + 310 : 930 + ARC - x; if (x > 310) return 620 + (Math.PI / 2 - Math.atan2(z, x - 310)) * RR;
  let a = Math.atan2(z, x + 310); if (a > 0) a -= 2 * Math.PI; return 1240 + ARC + (-Math.PI / 2 - a) * RR;
}
const inRoad = (r, x, z) => (r.kind === 'ring' ? edge(x, z) > RING.d0 - 0.5 : Math.abs((r.kind === 'x' ? z : x) - r.c) < r.w / 2 + 0.5);

function resample(pts) {      // → evenly spaced points, about DS apart
  const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const len = cum[cum.length - 1], n = Math.max(2, Math.ceil(len / DS)), p = new Float64Array(2 * (n + 1)); let k = 0;
  for (let i = 0; i <= n; i++) { const s = (len * i) / n; while (k < pts.length - 2 && cum[k + 1] < s) k++; const f = Math.min(1, (s - cum[k]) / (cum[k + 1] - cum[k] || 1)); p[2 * i] = pts[k][0] + (pts[k + 1][0] - pts[k][0]) * f; p[2 * i + 1] = pts[k][1] + (pts[k + 1][1] - pts[k][1]) * f; }
  return { len, n, p };
}
const PX = new Float64Array(2);
function on(seg, s) { const p = seg.p, f = Math.max(0, Math.min(seg.n - 1e-9, (s / seg.len) * seg.n)), i = f | 0, g = f - i, k = 2 * i; PX[0] = p[k] + (p[k + 2] - p[k]) * g; PX[1] = p[k + 1] + (p[k + 3] - p[k + 1]) * g; }

// oriented boxes: centre, forward = (sin, cos), half length, half width. True when they do NOT touch.
function apart(ax, az, as, ac, al, aw, bx, bz, bs, bc, bl, bw) {
  const dx = bx - ax, dz = bz - az, c = Math.abs(as * bs + ac * bc), s = Math.abs(as * bc - ac * bs);
  return Math.abs(dx * as + dz * ac) > al + bl * c + bw * s || Math.abs(dx * ac - dz * as) > aw + bl * s + bw * c || Math.abs(dx * bs + dz * bc) > bl + al * c + aw * s || Math.abs(dx * bc - dz * bs) > bw + al * s + aw * c;
}
/** Do two cars of the simulation touch? pad = metres added around the first. */
export function carsTouch(a, b, pad = 0) {
  const dx = a.x - b.x, dz = a.z - b.z, r = a.rad + b.rad + pad * 1.5; if (dx * dx + dz * dz > r * r) return false;
  return !apart(a.x, a.z, a.sin, a.cos, a.l / 2 + pad, a.w / 2 + pad, b.x, b.z, b.sin, b.cos, b.l / 2, b.w / 2);
}
/** Four corners and the two side middles of a car, as [x, z] (reuses `out`). */
export function carCorners(c, out = []) {
  let i = 0;
  for (const f of [1, 0, -1]) for (const s of [1, -1]) { const o = out[i] || (out[i] = [0, 0]); i++; o[0] = c.x + (c.sin * f * c.l) / 2 + (c.cos * s * c.w) / 2; o[1] = c.z + (c.cos * f * c.l) / 2 - (c.sin * s * c.w) / 2; }
  return out;
}

// ------------------------------------------------------------------------------------------------ network
/** map (optional) = another town: { graph() → { nodes: [{ x, z, roads, light, uturn }], edges: [{ r, a, b, ua, ub }] }, local(x, z) → asphaltAt near a point, yAt(x, z) }.
 *  classes = [{l,w}] short to long. Lanes and crossing paths, which class may use which, and which paths touch each other. */
export function buildNetwork(classes, map = null) {
  const nodes = [], segs = [], byRoad = new Map(ROADS.map((r) => [r, []]));
  const find = (kind, c) => ROADS.find((r) => r.kind === kind && r.c === c);
  const node = (x, z, ...roads) => { const n = { id: nodes.length, x, z, roads, arms: [], into: [], conns: [], light: false }; nodes.push(n); for (const r of roads) byRoad.get(r).push({ n, u: r.kind === 'ring' ? ringU(x, z) : r.kind === 'x' ? x : z }); return n; };
  const ringX = (z) => 310 + Math.sqrt(RR * RR - z * z), ringZ = (x) => Math.sqrt(RR * RR - Math.max(0, Math.abs(x) - 310) ** 2);
  const edges = [], town = map && map.graph();
  if (town) { for (const q of town.nodes) { q.id = nodes.length; q.arms = []; q.into = []; q.conns = []; nodes.push(q); } for (const e of town.edges) { edges.push(e); e.a.arms.push({ e, r: e.r, dir: 1, u: e.ua }); e.b.arms.push({ e, r: e.r, dir: -1, u: e.ub }); } }
  else for (const s of [-1, 1]) {
    const A = find('x', 41 * s), S = find('x', 122 * s);
    for (const r of ROADS) {
      if (r.kind !== 'z') continue; const n = node(r.c, 41 * s, A, r); n.light = r.main;
      if (r.c !== 405) node(r.c, 122 * s, S, r);                         // x = 405 runs straight into the ring; the last bits of z = ±122 are too tight for cars
      if (r.c !== -372) node(r.c, ringZ(r.c) * s, RINGROAD, r);
    }
    for (const e of [-1, 1]) node(ringX(41) * e, 41 * s, A, RINGROAD);
  }
  // pieces of road between neighbouring nodes
  for (const [r, list] of byRoad) {
    list.sort((a, b) => a.u - b.u);
    for (let i = 0; i + 1 < list.length + (r.kind === 'ring' ? 1 : 0); i++) {
      const a = list[i], b = list[(i + 1) % list.length], ub = i + 1 < list.length ? b.u : b.u + PER;
      if (r.band && a.n.z < 0 && b.n.z > 0) continue; if (r.skip && a.u < r.skip[0] && ub > r.skip[1]) continue;
      const e = { r, a: a.n, b: b.n }; edges.push(e);
      a.n.arms.push({ e, r, dir: 1, u: a.u }); b.n.arms.push({ e, r, dir: -1, u: ub });
    }
  }
  for (const n of nodes) for (const m of n.arms) {                      // stop lines: behind the sidewalk line of every crossing road (the crosswalk stays free)
    const others = n.roads.filter((r) => r !== m.r && (!town || r.kind !== m.r.kind)); let t = n.uturn ? 12 : 0;
    for (; t < 60; t += 0.25) { let hit = false; for (const o of [-1, 0, 1]) { const [x, z] = at(m.r, m.u + m.dir * t, o * m.r.half); for (const r of others) if (inRoad(r, x, z)) hit = true; } if (!hit) break; }
    const halt = t + (m.r.kind === 'ring' ? 3.5 : 2.2);                  // arriving cars wait before the painted crosswalk, leaving cars start at its line
    if (m.dir > 0) { m.e.ua = m.u + t; m.e.haltA = m.u + halt; } else { m.e.ub = m.u - t; m.e.haltB = m.u - halt; }
  }
  const line = (r, u0, u1, off) => { const n = r.kind === 'ring' ? Math.max(2, Math.ceil(Math.abs(u1 - u0) / 0.5)) : 1, out = []; for (let i = 0; i <= n; i++) out.push(at(r, u0 + ((u1 - u0) * i) / n, off)); return out; };
  const add = (pts, x) => { const s = { id: segs.length, ...resample(pts), vmax: 99, ...x }; segs.push(s); return s; };
  for (const e of edges) for (const dir of [1, -1]) e.r.lanes.forEach((off, rank) => {
    const u0 = dir > 0 ? e.ua : e.ub, u1 = dir > 0 ? e.haltB : e.haltA;
    const s = add(line(e.r, u0, u1, dir * off), { lane: true, road: e.r, rank, dir, from: dir > 0 ? e.a : e.b, to: dir > 0 ? e.b : e.a, e, outs: [], u0, u1 });
    s.to.into.push(s);
  });
  const lanes = segs.slice(), N = classes.length;
  const ok = classes.map(() => []), sweeps = classes.map(() => []);
  const dirAt = (s, end) => { const p = s.p, k = end ? 2 * s.n - 2 : 0, x = p[k + 2] - p[k], z = p[k + 3] - p[k + 1], l = Math.hypot(x, z); return [x / l, z / l]; };
  /** boxes of a car of class c driving a → path → b, from "nose at the stop line" to "tail out of the crossing" */
  const sweep = (a, path, b, c) => {
    const wb = c.l * 0.6, out = [], val = (s) => { if (s < 0) on(a, a.len + s); else if (s <= path.len) on(path, s); else on(b, s - path.len); };
    const n = Math.ceil((path.len + c.l) / 0.6);
    for (let i = 0; i <= n; i++) { const s = ((path.len + c.l) * i) / n; val(s - (c.l + wb) / 2); const rx = PX[0], rz = PX[1]; val(s - (c.l - wb) / 2); const dx = PX[0] - rx, dz = PX[1] - rz, l = Math.hypot(dx, dz); out.push((PX[0] + rx) / 2, (PX[1] + rz) / 2, dx / l, dz / l); }
    return out;
  };
  let asphalt = asphaltAt; const onRoad = (sw, c) => { for (let i = 0; i < sw.length; i += 4) for (const f of [1, 0.5, 0, -0.5, -1]) for (const o of [1, -1]) if (!asphalt(sw[i] + (sw[i + 2] * f * c.l) / 2 + (sw[i + 3] * o * c.w) / 2, sw[i + 1] + (sw[i + 3] * f * c.l) / 2 - (sw[i + 2] * o * c.w) / 2, -0.1)) return false; return true; };
  const clearOf = (sw, c, zone, hw) => { for (let i = 0; i < sw.length; i += 4) for (let j = 0; j < zone.length; j += 4) if (!apart(sw[i], sw[i + 1], sw[i + 2], sw[i + 3], c.l / 2 + 0.1, c.w / 2 + 0.12, zone[j], zone[j + 1], zone[j + 2], zone[j + 3], 1, hw)) return false; return true; };
  const zoneOf = (s, end) => { const out = []; for (let d = 1; d < Math.min(16, s.len); d += 1.8) { on(s, end ? s.len - d : d); const x = PX[0], z = PX[1]; on(s, end ? s.len - d - 0.3 : d + 0.3); const l = Math.hypot(PX[0] - x, PX[1] - z) || 1; out.push(x, z, (PX[0] - x) / l, (PX[1] - z) / l); } return out; };
  const wide = Math.max(...classes.map((c) => c.w)) / 2;
  for (const n of nodes) {
    if (map) asphalt = map.local(n.x, n.z);
    const ins = n.into, outs = lanes.filter((s) => s.from === n), zones = [...ins.map((s) => [s, zoneOf(s, true)]), ...outs.map((s) => [s, zoneOf(s, false)])];
    for (const a of ins) for (const b of outs) {
      if (a.e === b.e) {                                                                          // the end of a bridge: half a circle back
        if (!n.uturn || a.rank !== b.rank) continue; const o = a.road.lanes[a.rank], u = a.u1, e = u + a.dir * 9, pts = [at(a.road, u, a.dir * o)]; for (let i = 0; i <= 24; i++) { const f = (Math.PI * i) / 24; pts.push(at(a.road, e + a.dir * Math.sin(f) * o, a.dir * o * Math.cos(f))); } pts.push([b.p[0], b.p[1]]);
        const path = resample(pts), sw = [], good = classes.map((_, i) => i).filter((i) => { const c = classes[i]; if (c.l > 7 && o < 5) return false; sw[i] = sweep(a, path, b, c); return onRoad(sw[i], c); }); if (!good.length) continue;
        const s = add(pts, { lane: false, kind: 'left', from: a, to: b, node: n, R: o, vmax: Math.sqrt(LAT * o), k: n.conns.length }); n.conns.push(s); a.outs.push(s.id); for (const i of good) { ok[i][s.id] = true; sweeps[i][s.id] = sw[i]; } continue;
      }
                                                                    // no U-turns
      const [hx, hz] = dirAt(a, true), [gx, gz] = dirAt(b, false), turn = hx * gz - hz * gx, dot = hx * gx + hz * gz, shift = a.road !== b.road && dot > 0.9, straight = a.road === b.road || shift;
      const kind = straight ? 'straight' : turn > 0 ? 'right' : 'left';                         // x east, z south: positive = right
      const side = (p, q) => Math.abs((q.p[0] - p.p[2 * p.n]) * hz - (q.p[1] - p.p[2 * p.n + 1]) * hx), best = (p, q) => { let m = null, d = 1e9; for (const x of ins) if (x.e === p.e) for (const y of outs) if (y.e === q.e) { const v = side(x, y); if (v < d - 0.01) { d = v; m = [x, y]; } } return m[0] === p && m[1] === q; };
      const outer = (s) => s.rank === s.road.lanes.length - 1;
      if (shift ? !best(a, b) : straight ? a.rank !== b.rank : kind === 'right' ? !outer(a) || !outer(b) : a.rank || b.rank) continue;
      const A = [a.p[2 * a.n], a.p[2 * a.n + 1]], B = [b.p[0], b.p[1]], tries = [];
      if (shift) { const l = Math.hypot(B[0] - A[0], B[1] - A[1]), pts = [], k = l * 0.42; for (let i = 0; i <= 30; i++) { const t = i / 30, v = 1 - t, c = [v * v * v, 3 * v * v * t, 3 * v * t * t, t * t * t]; pts.push([0, 1].map((q) => c[0] * A[q] + c[1] * (A[q] + [hx, hz][q] * k) + c[2] * (B[q] - [gx, gz][q] * k) + c[3] * B[q])); } tries.push([pts, side(a, b) < 1 ? 99 : 22]); }
      else if (straight) tries.push([line(a.road, a.u1, a.road.kind === 'ring' ? a.u1 + a.dir * (((a.dir * (b.u0 - a.u1)) % PER + PER) % PER) : b.u0, a.dir * a.road.lanes[a.rank]), 99]);
      else {
        if (dot < -0.5) continue;                                                               // sharper than 120 degrees: nobody turns here
        const dx = B[0] - A[0], dz = B[1] - A[1], la = (dx * gz - dz * gx) / turn, lb = (hx * dz - hz * dx) / turn;       // the two lane centres meet la metres after A, lb before B
        if (!(la > 0.5 && lb > 0.5)) continue;
        const I = [A[0] + hx * la, A[1] + hz * la], ang = Math.acos(Math.max(-1, Math.min(1, dot))), tan = Math.tan(ang / 2), sg = Math.sign(turn);
        for (let T = Math.min(la, lb); T > 1.2; T -= 0.2) {                                     // straight, arc, straight; the widest arc first
          const R = T / tan, nx = -hz * sg, nz = hx * sg, cx = I[0] - hx * T + nx * R, cz = I[1] - hz * T + nz * R, pts = [A];
          for (let i = 0; i <= 24; i++) { const f = (ang * i) / 24, c = Math.cos(f), s = Math.sin(f), p = [cx + R * (hx * s - nx * c), cz + R * (hz * s - nz * c)], q = pts[pts.length - 1]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-4) pts.push(p); }
          const q = pts[pts.length - 1]; if (Math.hypot(B[0] - q[0], B[1] - q[1]) > 1e-4) pts.push(B); else pts[pts.length - 1] = B;
          tries.push([pts, R]);
        }
      }
      let left = classes.map((_, i) => i);                                                      // every class takes the widest turn it can make
      for (const [pts, R] of tries) {
        const path = resample(pts), sw = [];
        const good = left.filter((i) => { const c = classes[i]; if (c.l > 7 && R < 5) return false; sw[i] = sweep(a, path, b, c); if ((!straight || shift) && !onRoad(sw[i], c)) return false; for (const [s, z] of zones) if (s !== a && s !== b && !clearOf(sw[i], c, z, wide)) return false; return true; });
        if (!good.length) continue;
        const s = add(pts, { lane: false, kind, from: a, to: b, node: n, R, vmax: Math.sqrt(LAT * R), k: n.conns.length }); n.conns.push(s); a.outs.push(s.id); for (const i of good) { ok[i][s.id] = true; sweeps[i][s.id] = sw[i]; }
        left = left.filter((i) => !good.includes(i)); if (!left.length) break;
      }
    }
  }
  // keep only lanes each class can drive round for ever (no dead ends): the biggest set where every lane reaches every other
  const keep = classes.map((c, ci) => {
    const fits = (l) => l.len > c.l + 3, links = new Map(lanes.map((l) => [l, [[], []]]));
    for (const s of segs) if (!s.lane && ok[ci][s.id] && fits(s.from) && fits(s.to)) { links.get(s.from)[0].push(s.to); links.get(s.to)[1].push(s.from); }
    const go = (from, back) => { const seen = new Set([from]), q = [from]; while (q.length) for (const m of links.get(q.pop())[back]) if (!seen.has(m)) { seen.add(m); q.push(m); } return seen; };
    const left = new Set(lanes.filter(fits)); let best = new Set();
    while (left.size > best.size) { const l = left.values().next().value, b = go(l, 1), both = new Set([...go(l, 0)].filter((x) => b.has(x))); for (const x of both) left.delete(x); if (both.size > best.size) best = both; }
    for (const s of segs) if (!s.lane && ok[ci][s.id] && !(best.has(s.from) && best.has(s.to))) ok[ci][s.id] = false;
    return best;
  });
  // which paths over one crossing touch each other, for every pair of classes
  for (const n of nodes) {
    const K = n.conns.length; n.clash = new Uint8Array(K * N * K * N);
    for (let i = 0; i < K; i++) for (let ci = 0; ci < N; ci++) for (let j = i + 1; j < K; j++) for (let cj = 0; cj < N; cj++) {
      const a = n.conns[i], b = n.conns[j]; if (!ok[ci][a.id] || !ok[cj][b.id]) continue;
      let hit = a.to === b.to || a.from === b.from; const A = sweeps[ci][a.id], B = sweeps[cj][b.id], ca = classes[ci], cb = classes[cj], rr = (Math.hypot(ca.l, ca.w) + Math.hypot(cb.l, cb.w)) / 2 + 0.5;
      for (let p = 0; p < A.length && !hit; p += 4) for (let q = 0; q < B.length; q += 4) {
        const dx = A[p] - B[q], dz = A[p + 1] - B[q + 1]; if (dx * dx + dz * dz > rr * rr) continue;
        if (!apart(A[p], A[p + 1], A[p + 2], A[p + 3], ca.l / 2 + 0.35, ca.w / 2 + 0.2, B[q], B[q + 1], B[q + 2], B[q + 3], cb.l / 2, cb.w / 2)) { hit = true; break; }
      }
      if (hit) n.clash[(i * N + ci) * K * N + j * N + cj] = n.clash[(j * N + cj) * K * N + i * N + ci] = 1;
    }
  }
  return { nodes, segs, lanes, ok, keep, N };
}

// ------------------------------------------------------------------------------------------------ simulation
/** createTraffic({ seed, types, scale }) → { cars, step(), update(dt), setPlayer(p), getBoxes(), lights, stats, net } */
export function createTraffic({ seed = 1, types = TYPES, scale = 1.4, map = null } = {}) {
  const names = Object.keys(types), L = (n) => types[n].l, groups = [names.filter((n) => L(n) <= 5), names.filter((n) => L(n) > 5 && L(n) <= 7), names.filter((n) => L(n) > 7)].filter((g) => g.length);
  const classes = groups.map((g) => ({ l: Math.max(...g.map(L)), w: Math.max(...g.map((n) => types[n].w)) }));
  const net = map?.net || buildNetwork(classes, map), { segs, nodes, lanes, ok, N } = net, S = segs.length, MAXQ = map ? 200 : 72, yAt = map && map.yAt;
  const queue = new Int16Array(S * MAXQ), count = new Int16Array(S), load = new Float64Array(S), r = rng(seed * 101 + 7);
  for (const n of nodes) { n.held = new Int16Array(n.conns.length * N); n.claim = new Uint8Array(n.conns.length * N); n.req = new Int16Array(n.into.length); }
  const cars = [], boxes = [], stats = { time: 0, deadlocks: 0, hardStops: 0, reroutes: 0 }, player = { on: false, x: 0, y: 0, z: 0 };
  const lights = { t: 0, ew: 'green', ns: 'red', at: nodes.filter((n) => n.light).map((n) => ({ x: n.x, z: n.z })) };

  // hist[0] = piece of road under the nose, hist[1] = the one before ... as long as the tail is still on it. s = nose position on hist[0].
  const frontOn = (c, seg) => { let s = c.s; for (let k = 0; k < c.nh; k++) { if (k) s += segs[c.hist[k]].len; if (c.hist[k] === seg) return s; } return -1e9; };
  const push = (seg, id) => { queue[seg * MAXQ + count[seg]++] = id; };
  const pull = (seg, id) => { const o = seg * MAXQ; let i = 0; while (i < count[seg] && queue[o + i] !== id) i++; if (i === count[seg]) return; for (count[seg]--; i < count[seg]; i++) queue[o + i] = queue[o + i + 1]; };
  const room = (c, conn) => load[segs[conn].to.id] + c.l + GAP + 0.6 <= segs[conn].to.len;
  function choose(c, lane, needRoom, not) {
    const outs = segs[lane].outs; let sum = 0, pick = -1;
    for (let i = 0; i < outs.length; i++) { const o = outs[i]; if (!ok[c.cls][o] || o === not || (needRoom && !room(c, o))) continue; const t = segs[o].to, free = Math.max(0.02, 1 - load[t.id] / t.len), w = (segs[o].kind === 'straight' ? 2 : 1) * free * free; sum += w; if (r() * sum < w) pick = o; }
    return pick;
  }
  function pose(c) {                                                                  // front and rear axle both run on the path
    const wb = c.l * 0.6; let back = (c.l - wb) / 2, fx = 0, fz = 0;
    for (let q = 0; q < 2; q++) { let s = c.s - back, k = 0; while (s < 0 && k < c.nh - 1) { k++; s += segs[c.hist[k]].len; } on(segs[c.hist[k]], s); if (!q) { fx = PX[0]; fz = PX[1]; back += wb; } }
    const dx = fx - PX[0], dz = fz - PX[1], l = Math.hypot(dx, dz) || 1; c.x = (fx + PX[0]) / 2; c.z = (fz + PX[1]) / 2; c.sin = dx / l; c.cos = dz / l; if (yAt) c.y = yAt(c.x, c.z);
  }
  const keepPose = (c) => { c.px = c.x; c.pz = c.z; c.ps = c.sin; c.pc = c.cos; };
  function enter(c, seg) { for (let k = Math.min(c.nh, 5); k > 0; k--) c.hist[k] = c.hist[k - 1]; c.hist[0] = seg; c.nh = Math.min(6, c.nh + 1); push(seg, c.id); }
  function grant(c) { const s = segs[c.next]; c.granted = true; s.node.held[s.k * N + c.cls]++; load[s.to.id] += c.l + GAP; }
  function ungrant(c) { const s = segs[c.next]; c.granted = false; c.asked = -1; s.node.held[s.k * N + c.cls]--; load[s.to.id] -= c.l + GAP; }

  // ---- put the cars on the lanes, the long ones first
  const homes = net.keep.map((k) => [...k]), order = [];
  for (const n of names) { const cls = groups.findIndex((g) => g.includes(n)); for (let i = 0; i < Math.round(types[n].n * scale); i++) order.push([n, cls]); }
  order.sort((a, b) => b[1] - a[1]);
  for (const [type, cls] of order) for (let tries = 0; tries < 400; tries++) {
    const t = types[type], H = homes[cls][Math.floor(r() * homes[cls].length)], s = t.l + 1 + r() * (H.len - t.l - 2); if (load[H.id] > H.len * 0.35) continue;
    let bad = false; for (let i = 0; i < count[H.id]; i++) { const o = cars[queue[H.id * MAXQ + i]]; if (s - t.l < o.s + 4 && s + 4 > o.s - o.l) bad = true; } if (bad) continue;
    const c = { id: cars.length, type, cls, l: t.l, w: t.w, h: t.h, rad: Math.hypot(t.l, t.w) / 2, v0: t.v[0] + r() * (t.v[1] - t.v[0]), v: 2, s, hist: new Int16Array(6), nh: 1, next: -1, granted: false, asked: -1, red: false, byPlayer: false, wait: 0, still: 0, dist: 0, x: 0, y: 0, z: 0, sin: 0, cos: 1, px: 0, pz: 0, ps: 0, pc: 1 };
    c.hist[0] = H.id; cars.push(c); push(H.id, c.id); load[H.id] += c.l + GAP; c.next = choose(c, H.id, false, -1); pose(c); keepPose(c);
    boxes.push({ min: { x: 0, y: 0, z: 0 }, max: { x: 0, y: t.h, z: 0 }, tag: type, id: c.id, vx: 0, vz: 0 }); break;
  }
  for (const H of lanes) { const o = H.id * MAXQ, q = [...queue.subarray(o, o + count[H.id])].sort((a, b) => cars[b].s - cars[a].s); for (let i = 0; i < q.length; i++) queue[o + i] = q[i]; }

  function junction(n) {
    let m = 0; const K = n.conns.length * N, req = n.req;
    for (let i = 0; i < n.into.length; i++) {                                         // the first car without a permit in every lane that arrives here
      const H = n.into[i], o = H.id * MAXQ;
      for (let q = 0; q < count[H.id]; q++) {
        const c = cars[queue[o + q]]; if (c.hist[0] !== H.id || c.granted) continue;
        if (!c.byPlayer && H.len - c.s < (c.v * c.v) / (2 * BRAKE) + c.v * 0.7 + 4) { if (c.asked < 0) c.asked = stats.time - (H.road.main ? 3 : 0); let j = m++; while (j > 0 && cars[req[j - 1]].asked > c.asked) { req[j] = req[j - 1]; j--; } req[j] = c.id; }
        break;
      }
    }
    if (!m) return; n.claim.fill(0);
    for (let i = 0; i < m; i++) {                                                     // longest waiting first (avenues get 3 s extra); who waits for a free crossing holds back younger cars that would cross the same way
      const c = cars[req[i]]; c.red = n.light && (segs[c.hist[0]].road.kind === 'x' ? lights.ew : lights.ns) !== 'green'; if (c.red) continue;
      if (!room(c, c.next)) { const o = c.wait > 4 ? choose(c, c.hist[0], true, c.next) : -1; if (o < 0) continue; c.next = o; stats.reroutes++; }
      const s = segs[c.next], row = (s.k * N + c.cls) * K; let blocked = false; for (let j = 0; j < K; j++) if (n.clash[row + j] && (n.held[j] || n.claim[j])) { blocked = true; break; }
      if (blocked) n.claim[s.k * N + c.cls] = 1; else grant(c);
    }
  }
  const safe = (gap, vl) => (gap <= 0 ? 0 : Math.max(0, -BRAKE * TAU + Math.sqrt(BRAKE * BRAKE * TAU * TAU + vl * vl + 2 * BRAKE * gap)));
  /** metres of free road in front of the nose until the player, or 1e9 */
  function playerAhead(c) {
    if (!player.on || player.y - c.y > 1.5) return 1e9; const dx = player.x - c.x, dz = player.z - c.z; if (dx * dx + dz * dz > 1600) return 1e9;
    let seg = segs[c.hist[0]], s = c.s, next = c.next; const far = (c.v * c.v) / (2 * BRAKE) + c.v + 5, hw = c.w / 2 + 0.7;
    for (let d = 0; d < far; d += 0.7, s += 0.7) {
      if (s > seg.len) { if (next < 0) return 1e9; s -= seg.len; seg = segs[next]; next = seg.lane ? -1 : seg.to.id; }
      on(seg, s); const x = PX[0] - player.x, z = PX[1] - player.z; if (x * x + z * z < hw * hw) return Math.max(0, d - 0.35);
    }
    return 1e9;
  }
  function drive(c) {
    const cur = segs[c.hist[0]], q0 = cur.id * MAXQ; let v = c.v0, gap = 1e9, vl = 0, i = 0;
    for (let k = 0; k < c.nh; k++) if (segs[c.hist[k]].vmax < v) v = segs[c.hist[k]].vmax;
    while (queue[q0 + i] !== c.id) i++;
    if (i) { const o = cars[queue[q0 + i - 1]]; gap = frontOn(o, cur.id) - o.l - c.s; vl = o.v; }
    let d = cur.len - c.s, stop = d;                                                  // look ahead: crossing, next lane, its stop line
    if (!cur.lane || c.granted) for (let seg = segs[c.next]; ; seg = seg.to) {
      if (gap > 1e8 && count[seg.id]) { const o = cars[queue[seg.id * MAXQ + count[seg.id] - 1]]; gap = d + frontOn(o, seg.id) - o.l; vl = o.v; }
      if (seg.lane) { stop = d + seg.len; break; }
      if (seg.vmax < v) v = Math.min(v, Math.sqrt(seg.vmax * seg.vmax + 3.6 * Math.max(0, d - 0.5)));
      d += seg.len;
    }
    const pl = playerAhead(c); c.byPlayer = pl < 1e8;
    v = Math.min(v, safe(gap - GAP, vl), safe(stop - 0.25, 0), c.byPlayer ? safe(pl - 1.2, 0) : 99);
    c.v = Math.max(0, Math.min(c.v + ACCEL * STEP, Math.max(c.v - HARD * STEP, v))); let mv = c.v * STEP;
    const lim = Math.min(gap - 0.6, stop, pl - 0.2); if (mv > lim) { mv = Math.max(0, lim); c.v = mv / STEP; stats.hardStops++; }
    if (c.byPlayer && c.granted && c.v < 0.1 && cur.lane) ungrant(c);                 // do not block the crossing for others while a monkey stands in front of me
    c.s += mv; c.dist += mv;
    if (c.s >= cur.len && (!cur.lane || c.granted)) {
      c.s -= cur.len; enter(c, c.next); const seg = segs[c.hist[0]];
      if (seg.lane) { c.next = choose(c, seg.id, false, -1); c.asked = -1; } else { c.granted = false; c.next = seg.to.id; }
    }
    for (;;) {                                                                        // tail out of the oldest piece: give it back
      if (c.nh < 2) break; let back = c.s - c.l; for (let k = 1; k < c.nh - 1; k++) back += segs[c.hist[k]].len; if (back <= 0) break;
      const o = segs[c.hist[--c.nh]]; pull(o.id, c.id); if (o.lane) load[o.id] -= c.l + GAP; else o.node.held[o.k * N + c.cls]--;
    }
    if (c.v < 0.05) { c.still += STEP; c.wait = c.red || c.byPlayer ? 0 : c.wait + STEP; if (c.wait > 40) rescue(c); } else c.still = c.wait = 0;
    pose(c);
  }
  /** Last safety net (counted; 0 in the tests without a player): a car stuck for 40 s picks another way, or, only where the player cannot see it, another street. */
  function rescue(c) {
    stats.deadlocks++; c.wait = 0; const H = segs[c.hist[0]]; if (!H.lane || c.granted || c.nh > 1) return;
    const hidden = (x, z) => player.on && (x - player.x) ** 2 + (z - player.z) ** 2 > 460 * 460;
    if (hidden(c.x, c.z)) for (const M of net.keep[c.cls]) {
      if (count[M.id] || load[M.id] || M.len < c.l + 8) continue; on(M, M.len / 2); if (!hidden(PX[0], PX[1])) continue;
      pull(H.id, c.id); load[H.id] -= c.l + GAP; c.hist[0] = M.id; c.s = c.l + 2; push(M.id, c.id); load[M.id] += c.l + GAP; c.next = choose(c, M.id, false, -1); c.asked = -1; pose(c); keepPose(c); return;
    }
    const o = choose(c, H.id, false, c.next); if (o >= 0) { c.next = o; c.asked = -1; }
  }
  function signals() {
    const T = CYCLE.green + CYCLE.clear, p = stats.time % (2 * T), a = p < T, q = a ? p : p - T, col = q < CYCLE.green ? 'green' : q < CYCLE.green + 2 ? 'yellow' : 'red';
    lights.t = p; lights.ew = a ? col : 'red'; lights.ns = a ? 'red' : col;
  }
  function step() {
    stats.time += STEP; signals(); for (let i = 0; i < cars.length; i++) keepPose(cars[i]);
    for (let i = 0; i < nodes.length; i++) junction(nodes[i]);
    for (let i = 0; i < cars.length; i++) drive(cars[i]);
  }
  /** The same step in three thirds, one after the other: hundreds of cars never cost all their time in one picture. A car lies between its last two places by its own clock (between()). */
  const PARTS = 3; let part = 0, now = 0, spare = 0, round = 0;
  function third() {
    stats.time += STEP / PARTS; now += STEP / PARTS; signals();
    round++;      // further away than anybody can see a car they drive in slow motion
    const slow = (o, n) => player.on && (n + round) % 4 !== 0 && (Math.abs(o.x - player.x) > 380 || Math.abs(o.z - player.z) > 380);
    for (let i = part; i < nodes.length; i += PARTS) if (!slow(nodes[i], i)) junction(nodes[i]);
    for (let i = part; i < cars.length; i += PARTS) { const c = cars[i]; keepPose(c); if (slow(c, i)) continue; drive(c); c.at = now; }
    part = (part + 1) % PARTS;
  }
  function place(i) { const c = cars[i], b = boxes[i], s = Math.abs(c.sin), k = Math.abs(c.cos), hx = (s * c.l + k * c.w) / 2, hz = (k * c.l + s * c.w) / 2; b.min.x = c.x - hx; b.max.x = c.x + hx; b.min.z = c.z - hz; b.max.z = c.z + hz; if (yAt) { b.min.y = c.y; b.max.y = c.y + c.h; } b.vx = c.sin * c.v; b.vz = c.cos * c.v; }
  let acc = 0;
  return {
    cars, net, lights, stats, types, step,
    /** Run the fixed steps for dt seconds. Returns 0..1: how far between the last two steps we are (blend px,pz,ps,pc → x,z,sin,cos). */
    update(dt) { acc = Math.min(acc + dt, 0.25); while (acc >= STEP) { step(); acc -= STEP; } return acc / STEP; },
    /** As update, spread evenly over the pictures (the big city). */
    glide(dt) { spare = Math.min(spare + dt, 0.1); while (spare >= STEP / PARTS) { third(); spare -= STEP / PARTS; } },
    /** 0..1: how far a car is between its last two places. */
    between: (c) => Math.max(0, Math.min(1, (now + spare - (c.at || 0)) / STEP)),
    /** The boxes of the cars within r of a place, only these brought up to date. */
    near(x, z, r, out) { for (let i = 0; i < cars.length; i++) { const c = cars[i]; if (Math.abs(c.x - x) < r && Math.abs(c.z - z) < r) { place(i); out.push(boxes[i]); } } return out; },
    /** Where the player's body is, {x,y,z} (null = nowhere). Cars stop only for a player near the ground (y under 1.5 m). */
    setPlayer(p) { player.on = !!p; if (p) { player.x = p.x; player.y = p.y; player.z = p.z; } },
    /** Axis-aligned boxes of all cars now (always the same array, refreshed on call): { min, max, tag, id, vx, vz }. */
    getBoxes() {
      for (let i = 0; i < cars.length; i++) place(i);
      return boxes;
    },
  };
}
