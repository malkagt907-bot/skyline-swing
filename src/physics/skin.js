// The real shape of things for your hands (PURE, no three.js). collision.js knows only upright boxes: a round trunk, a slanted roof or a leaf crown is never exactly
// where its box is. Here a hand meets the triangles that are really drawn. Since v111 (trueBody) your body and head do the same; the webs still use the boxes.
//   const skin = createSkin({ lists: [{ b: { pos, idx }, dy }], models: Map(name → [{ pos, idx }]), placed: [{ name, x, y, z, ry, s }] })
//   world.skin = skin;   handCast(world, start, dir, dist, r, out)   handOverlap(world, c, r, normal)      same answers as sphereCast / sphereVsWorld
// A surface is solid only from the side you see it from (as it is drawn). Boxes stay as a net behind it, INNER m smaller: where a wall has a hole you cannot reach far in.
import { sphereCast, sphereVsWorld, queryGrid } from './collision.js';
import { v3, set } from './vec.js';

export const TILE = 4;
const FINE = 1, INNER = 0.3, DEEP = 0.35;   // m of one drawer of a big list / of a model; how much smaller the boxes behind are; a hand deeper than this share of its radius is inside, not touching

/** Drawers of triangles by x and z, made when the list is asked for the first time. */
export function drawers(b, size) {
  const P = b.pos, I = b.idx, n = I.length / 3; if (!n) return null;
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (let k = 0; k < I.length; k++) { const p = I[k] * 3, x = P[p], z = P[p + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }
  const X = Math.floor(x0 / size), Z = Math.floor(z0 / size), nx = Math.floor(x1 / size) - X + 1, nz = Math.floor(z1 / size) - Z + 1, from = new Uint32Array(nx * nz + 1);
  const each = (f) => { for (let t = 0; t < n; t++) { const a = I[t * 3] * 3, c = I[t * 3 + 1] * 3, e = I[t * 3 + 2] * 3, i0 = Math.floor(Math.min(P[a], P[c], P[e]) / size) - X, i1 = Math.floor(Math.max(P[a], P[c], P[e]) / size) - X, j0 = Math.floor(Math.min(P[a + 2], P[c + 2], P[e + 2]) / size) - Z, j1 = Math.floor(Math.max(P[a + 2], P[c + 2], P[e + 2]) / size) - Z; for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) f(j * nx + i, t); } };
  each((k) => { from[k + 1]++; }); for (let k = 0; k < nx * nz; k++) from[k + 1] += from[k]; const at = from.slice(), list = new Uint32Array(from[nx * nz]); each((k, t) => { list[at[k]++] = t; });
  return { P, I, size, X, Z, nx, nz, from, list, fx: b.fx, x0, z0, x1, z1, seen: new Uint32Array(n), turn: 0 };
}

export function createSkin({ lists = [], models = new Map(), placed = [], soft = null }) {
  const tris = [], reach = new Map(), spots = new Map(), SPOT = 8; let count = 0, firm = false;      // firm: leaves (the pictures in soft) are left out; tris: what is close to the hand right now, 9 numbers each
  const bounds = ({ b, dy = 0, d }) => { let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (let i = 0; i < b.pos.length; i += 3) { const x = b.pos[i], z = b.pos[i + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; } return { b, dy, x0, x1, z0, z1, d }; }, big = lists.map(bounds);
  for (const [name, L] of models) { let r = 0; for (const b of L) for (let i = 0; i < b.pos.length; i += 3) r = Math.max(r, Math.hypot(b.pos[i], b.pos[i + 2])); reach.set(name, { r, L: L.map((b) => ({ b, d: undefined })) }); }
  for (const q of placed) { const m = reach.get(q.name); if (!m) continue; const r = m.r * q.s; for (let i = Math.floor((q.x - r) / SPOT); i <= Math.floor((q.x + r) / SPOT); i++) for (let j = Math.floor((q.z - r) / SPOT); j <= Math.floor((q.z + r) / SPOT); j++) { const k = i * 100003 + j; let l = spots.get(k); if (!l) spots.set(k, (l = [])); l.push(q); } }
  const tag = new Set(models.keys());

  /** Takes the triangles of one list that reach into the box lo..hi (in the list's own space); put(ax, ... cz) gets each once. */
  function from(d, x0, y0, z0, x1, y1, z1, put) {
    if (!d || x1 < d.x0 || x0 > d.x1 || z1 < d.z0 || z0 > d.z1) return; const { P, I, size } = d, turn = ++d.turn;
    const i0 = Math.max(0, Math.floor(x0 / size) - d.X), i1 = Math.min(d.nx - 1, Math.floor(x1 / size) - d.X), j0 = Math.max(0, Math.floor(z0 / size) - d.Z), j1 = Math.min(d.nz - 1, Math.floor(z1 / size) - d.Z);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) for (let k = d.from[j * d.nx + i], e = d.from[j * d.nx + i + 1]; k < e; k++) {
      const t = d.list[k]; if (d.seen[t] === turn) continue; d.seen[t] = turn; if (firm && d.fx && soft.has(d.fx[I[t * 3] * 4])) continue; const a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3, ay = P[a + 1], by = P[b + 1], cy = P[c + 1];
      if ((ay < y0 && by < y0 && cy < y0) || (ay > y1 && by > y1 && cy > y1)) continue; const ax = P[a], bx = P[b], cx = P[c]; if ((ax < x0 && bx < x0 && cx < x0) || (ax > x1 && bx > x1 && cx > x1)) continue;
      const az = P[a + 2], bz = P[b + 2], cz = P[c + 2]; if ((az < z0 && bz < z0 && cz < z0) || (az > z1 && bz > z1 && cz > z1)) continue; put(ax, ay, az, bx, by, bz, cx, cy, cz);
    }
  }
  const T = { c: 1, s: 0, k: 1, x: 0, y: 0, z: 0 }, keep = (ax, ay, az, bx, by, bz, cx, cy, cz) => { const o = count * 9; tris[o] = ax; tris[o + 1] = ay; tris[o + 2] = az; tris[o + 3] = bx; tris[o + 4] = by; tris[o + 5] = bz; tris[o + 6] = cx; tris[o + 7] = cy; tris[o + 8] = cz; count++; };
  const lift = (ax, ay, az, bx, by, bz, cx, cy, cz) => keep(ax, ay + T.y, az, bx, by + T.y, bz, cx, cy + T.y, cz);
  const X = (x, z) => T.x + (T.c * x + T.s * z) * T.k, Z = (x, z) => T.z + (-T.s * x + T.c * z) * T.k;
  const turned = (ax, ay, az, bx, by, bz, cx, cy, cz) => keep(X(ax, az), T.y + ay * T.k, Z(ax, az), X(bx, bz), T.y + by * T.k, Z(bx, bz), X(cx, cz), T.y + cy * T.k, Z(cx, cz));
  const met = new Set();
  /** Everything drawn inside the box, in world space, into tris. */
  function gather(x0, y0, z0, x1, y1, z1) {
    count = 0; for (const l of big) { if (x1 < l.x0 || x0 > l.x1 || z1 < l.z0 || z0 > l.z1) continue; if (l.d === undefined) l.d = drawers(l.b, TILE); T.y = l.dy; from(l.d, x0, y0 - l.dy, z0, x1, y1 - l.dy, z1, lift); }
    met.clear();
    for (let i = Math.floor(x0 / SPOT); i <= Math.floor(x1 / SPOT); i++) for (let j = Math.floor(z0 / SPOT); j <= Math.floor(z1 / SPOT); j++) for (const q of spots.get(i * 100003 + j) || []) {
      if (met.has(q)) continue; met.add(q); const m = reach.get(q.name), r = m.r * q.s; if (x0 > q.x + r || x1 < q.x - r || z0 > q.z + r || z1 < q.z - r) continue;
      const c = Math.cos(q.ry), s = Math.sin(q.ry), k = 1 / q.s; T.c = c; T.s = s; T.k = q.s; T.x = q.x; T.y = q.y; T.z = q.z; let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
      for (const x of [x0 - q.x, x1 - q.x]) for (const z of [z0 - q.z, z1 - q.z]) { const u = (c * x - s * z) * k, v = (s * x + c * z) * k; if (u < a0) a0 = u; if (u > a1) a1 = u; if (v < b0) b0 = v; if (v > b1) b1 = v; }
      for (const l of m.L) { if (l.d === undefined) l.d = drawers(l.b, FINE); from(l.d, a0, (y0 - q.y) * k, b0, a1, (y1 - q.y) * k, b1, turned); }
    }
    return count;
  }
  return { /** A list that comes or goes while you play (d = its drawers, if they are made already). */ add(b, d) { if (b.idx.length) big.push(bounds({ b, d })); }, remove(b) { const i = big.findIndex((l) => l.b === b); if (i >= 0) big.splice(i, 1); },
    tag, gather, /** gather without leaves: for the body */ hard(...a) { firm = !!soft; const n = gather(...a); firm = false; return n; }, tris, count: () => count, inner: INNER };
}

const N = v3(), Q = v3();
/** Closest point of a triangle (corners a b c) to p, into Q. */
function closest(p, t, o) {
  const ax = t[o] - p.x, ay = t[o + 1] - p.y, az = t[o + 2] - p.z, bx = t[o + 3] - p.x, by = t[o + 4] - p.y, bz = t[o + 5] - p.z, cx = t[o + 6] - p.x, cy = t[o + 7] - p.y, cz = t[o + 8] - p.z;
  const e1x = bx - ax, e1y = by - ay, e1z = bz - az, e2x = cx - ax, e2y = cy - ay, e2z = cz - az, d1 = -(e1x * ax + e1y * ay + e1z * az), d2 = -(e2x * ax + e2y * ay + e2z * az), d3 = -(e1x * bx + e1y * by + e1z * bz), d4 = -(e2x * bx + e2y * by + e2z * bz), d5 = -(e1x * cx + e1y * cy + e1z * cz), d6 = -(e2x * cx + e2y * cy + e2z * cz);
  const vc = d1 * d4 - d3 * d2, vb = d5 * d2 - d1 * d6, va = d3 * d6 - d5 * d4; let u, v;
  if (d1 <= 0 && d2 <= 0) u = v = 0; else if (d3 >= 0 && d4 <= d3) { u = 1; v = 0; } else if (d6 >= 0 && d5 <= d6) { u = 0; v = 1; } else if (vc <= 0 && d1 >= 0 && d3 <= 0) { u = d1 / (d1 - d3); v = 0; } else if (vb <= 0 && d2 >= 0 && d6 <= 0) { u = 0; v = d2 / (d2 - d6); } else if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { v = (d4 - d3) / (d4 - d3 + d5 - d6); u = 1 - v; } else { const k = 1 / (va + vb + vc); u = vb * k; v = vc * k; }
  return set(Q, p.x + ax + e1x * u + e2x * v, p.y + ay + e1y * u + e2y * v, p.z + az + e1z * u + e2z * v);
}
/** The side a triangle is drawn from, into N; false = it has no surface. */
function facing(t, o) {
  const ux = t[o + 3] - t[o], uy = t[o + 4] - t[o + 1], uz = t[o + 5] - t[o + 2], vx = t[o + 6] - t[o], vy = t[o + 7] - t[o + 1], vz = t[o + 8] - t[o + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.sqrt(x * x + y * y + z * z);
  if (l < 1e-9) return false; set(N, x / l, y / l, z / l); return true;
}
const C = v3(), best = { t: Infinity, x: 0, y: 0, z: 0 };
const better = (t, s, d, qx, qy, qz) => { const x = s.x + d.x * t - qx, y = s.y + d.y * t - qy, z = s.z + d.z * t - qz, l = Math.sqrt(x * x + y * y + z * z) || 1; best.t = t; best.x = x / l; best.y = y / l; best.z = z / l; };
/** A ball of radius r from s along d (unit) against one triangle. */
function sweep(s, d, dist, r, t, o) {
  if (!facing(t, o)) return; const nx = N.x, ny = N.y, nz = N.z, h = (s.x - t[o]) * nx + (s.y - t[o + 1]) * ny + (s.z - t[o + 2]) * nz, v = d.x * nx + d.y * ny + d.z * nz; if (h <= 0 || v >= 0) return;      // from behind, or moving away
  if (h > r + dist * -v) return; const t0 = h > r ? (h - r) / -v : 0;
  if (t0 < best.t) { set(C, s.x + d.x * t0, s.y + d.y * t0, s.z + d.z * t0); closest(C, t, o); const x = C.x - Q.x, y = C.y - Q.y, z = C.z - Q.z, q = x * x + y * y + z * z;
    if (q <= r * r + 1e-9) { const l = Math.sqrt(q); if (t0 > 0) better(t0, s, d, Q.x, Q.y, Q.z); else if (l > r * DEEP && d.x * x + d.y * y + d.z * z < -1e-3 * l) better(0, s, d, Q.x, Q.y, Q.z); return; } }
  // its rim: three edges as round bars, three corners as balls
  for (let e = 0; e < 3; e++) {
    const a = o + e * 3, b = o + ((e + 1) % 3) * 3, mx = s.x - t[a], my = s.y - t[a + 1], mz = s.z - t[a + 2], ex = t[b] - t[a], ey = t[b + 1] - t[a + 1], ez = t[b + 2] - t[a + 2], ee = ex * ex + ey * ey + ez * ez, me = mx * ex + my * ey + mz * ez, de = d.x * ex + d.y * ey + d.z * ez, md = mx * d.x + my * d.y + mz * d.z, mm = mx * mx + my * my + mz * mz;
    const A = ee - de * de, B = ee * md - me * de, K = ee * (mm - r * r) - me * me; if (A > 1e-9) { const D = B * B - A * K; if (D >= 0) { const q = (-B - Math.sqrt(D)) / A, u = (me + q * de) / ee; if (q >= 0 && q <= dist && q < best.t && u >= 0 && u <= 1) better(q, s, d, t[a] + ex * u, t[a + 1] + ey * u, t[a + 2] + ez * u); } }
    const D = md * md - (mm - r * r); if (D >= 0) { const q = -md - Math.sqrt(D); if (q >= 0 && q <= dist && q < best.t) better(q, s, d, t[a], t[a + 1], t[a + 2]); }
  }
}

// The boxes behind the surfaces: world.behind(i, box) may choose (see src/city/touch.js); else models do not count at all and everything else a little smaller.
const some = [], net = { grid: { boxes: [], cellSize: 0 }, groundY: null }, hit2 = { t: 0, normal: v3(), center: v3() };
const pool = []; const shrunk = (n, b, k) => { let q = pool[n]; if (!q) q = pool[n] = { min: v3(), max: v3() }; set(q.min, b.min.x + k, b.min.y + k, b.min.z + k); set(q.max, b.max.x - k, b.max.y - k, b.max.z - k); return q; };
function boxesFor(world, x0, z0, x1, z1) {
  const S = world.skin, list = net.grid.boxes; list.length = 0; queryGrid(world.grid, x0, z0, x1, z1, some); let n = 0;
  for (const i of some) { const b = world.grid.boxes[i], w = world.behind ? world.behind(i, b) : undefined; if (w !== undefined) { if (w) list.push(w); continue; } if (S.tag.has(b.tag)) continue; const k = S.inner; if (b.max.x - b.min.x > 2.2 * k && b.max.y - b.min.y > 2.2 * k && b.max.z - b.min.z > 2.2 * k) list.push(shrunk(n++, b, k)); }
  return list;
}
/** As a grid with one drawer: collision.js asks it like the real one. */
const everything = { key: () => 0, cells: { get: () => order }, get boxes() { return net.grid.boxes; }, cellSize: 1e6, stamp: new Uint32Array(4096), stampId: 0 }, order = [];
const small = { grid: everything, groundY: null };
const fill = (world) => { const n = net.grid.boxes.length; order.length = 0; for (let i = 0; i < n; i++) order.push(i); if (everything.stamp.length < n) everything.stamp = new Uint32Array(n * 2); small.groundY = world.groundY; return small; };

/** sphereCast for a hand. */
export function handCast(world, s, d, dist, r, out) {
  if (!world.skin) return sphereCast(world, s, d, dist, r, out);
  const ex = s.x + d.x * dist, ey = s.y + d.y * dist, ez = s.z + d.z * dist, x0 = Math.min(s.x, ex) - r, x1 = Math.max(s.x, ex) + r, y0 = Math.min(s.y, ey) - r, y1 = Math.max(s.y, ey) + r, z0 = Math.min(s.z, ez) - r, z1 = Math.max(s.z, ez) + r;
  boxesFor(world, x0, z0, x1, z1); const hit = sphereCast(fill(world), s, d, dist, r, hit2); best.t = hit ? hit2.t : Infinity; const first = best.t;
  const S = world.skin, n = S.gather(x0, y0, z0, x1, y1, z1); for (let k = 0; k < n; k++) sweep(s, d, dist, r, S.tris, k * 9);
  if (best.t === Infinity) return false; out.t = best.t; if (best.t < first) set(out.normal, best.x, best.y, best.z); else set(out.normal, hit2.normal.x, hit2.normal.y, hit2.normal.z);
  set(out.center, s.x + d.x * best.t, s.y + d.y * best.t, s.z + d.z * best.t); return true;
}
/** sphereVsWorld for a hand: how deep a ball lies in the nearest surface, and the way out. */
export function handOverlap(world, c, r, normal) {
  if (!world.skin) return sphereVsWorld(world, c, r, normal);
  boxesFor(world, c.x - r, c.z - r, c.x + r, c.z + r); let deep = sphereVsWorld(fill(world), c, r, normal); const S = world.skin, n = S.gather(c.x - r, c.y - r, c.z - r, c.x + r, c.y + r, c.z + r);
  for (let k = 0; k < n; k++) { if (!facing(S.tris, k * 9)) continue; const o = k * 9, h = (c.x - S.tris[o]) * N.x + (c.y - S.tris[o + 1]) * N.y + (c.z - S.tris[o + 2]) * N.z; if (h <= 0 || h >= r) continue; closest(c, S.tris, o); const x = c.x - Q.x, y = c.y - Q.y, z = c.z - Q.z, l = Math.sqrt(x * x + y * y + z * z); if (r - l > deep && l > 1e-6) { deep = r - l; set(normal, x / l, y / l, z / l); } }
  return deep;
}

// v111 trueBody: your body and your head too. world.solidAs(i, box) says how a box counts for them: 0 = as it is, 1 = only the surface drawn inside it, 2 = that surface and the box INNER m smaller behind it.
// Something drawn that lies in no such box (a flower, a flag, a string of lamps) never stops your body.
const gates = [], ROOM = 0.06, tmpB = { t: 0, x: 0, y: 0, z: 0 };
function bodyBoxes(world, x0, y0, z0, x1, y1, z1) {
  const list = net.grid.boxes, k = world.skin.inner; list.length = 0; gates.length = 0; queryGrid(world.grid, x0 - ROOM, z0 - ROOM, x1 + ROOM, z1 + ROOM, some); let n = 0;      // v118: a surface counts up to ROOM outside its box, so the box must be found from there too. It was only found once you had sunk into it: you were popped up out of the floor and sank again, all the time
  for (const i of some) {
    const b = world.grid.boxes[i]; if (b.min.y > y1 + ROOM || b.max.y < y0 - ROOM || b.min.x > x1 + ROOM || b.max.x < x0 - ROOM || b.min.z > z1 + ROOM || b.max.z < z0 - ROOM) continue; const how = world.solidAs(i, b); if (how === 3) continue; if (!how) { list.push(b); continue; }
    gates.push(b); if (how === 2 && b.max.x - b.min.x > 2.2 * k && b.max.y - b.min.y > 2.2 * k && b.max.z - b.min.z > 2.2 * k) list.push(shrunk(n++, b, k));
  }
}
const gated = (x, y, z) => { for (const b of gates) if (x > b.min.x - ROOM && x < b.max.x + ROOM && y > b.min.y - ROOM && y < b.max.y + ROOM && z > b.min.z - ROOM && z < b.max.z + ROOM) return true; return false; };
/** sphereVsWorld for the body. */
export function bodyOverlap(world, c, r, normal) {
  if (!world.skin || !world.solidAs) return sphereVsWorld(world, c, r, normal);
  bodyBoxes(world, c.x - r, c.y - r, c.z - r, c.x + r, c.y + r, c.z + r); let deep = sphereVsWorld(fill(world), c, r, normal); if (!gates.length) return deep;
  const S = world.skin, n = S.hard(c.x - r, c.y - r, c.z - r, c.x + r, c.y + r, c.z + r);
  for (let k = 0; k < n; k++) { const o = k * 9; if (!facing(S.tris, o)) continue; const h = (c.x - S.tris[o]) * N.x + (c.y - S.tris[o + 1]) * N.y + (c.z - S.tris[o + 2]) * N.z; if (h <= 0 || h >= r) continue; closest(c, S.tris, o); const x = c.x - Q.x, y = c.y - Q.y, z = c.z - Q.z, l = Math.sqrt(x * x + y * y + z * z); if (r - l > deep && l > 1e-6 && gated(Q.x, Q.y, Q.z)) { deep = r - l; set(normal, x / l, y / l, z / l); } }
  return deep;
}
/** sphereCast for the head. */
export function bodyCast(world, s, d, dist, r, out) {
  if (!world.skin || !world.solidAs) return sphereCast(world, s, d, dist, r, out);
  const ex = s.x + d.x * dist, ey = s.y + d.y * dist, ez = s.z + d.z * dist, x0 = Math.min(s.x, ex) - r, x1 = Math.max(s.x, ex) + r, y0 = Math.min(s.y, ey) - r, y1 = Math.max(s.y, ey) + r, z0 = Math.min(s.z, ez) - r, z1 = Math.max(s.z, ez) + r;
  bodyBoxes(world, x0, y0, z0, x1, y1, z1); const hit = sphereCast(fill(world), s, d, dist, r, hit2); best.t = hit ? hit2.t : Infinity; const first = best.t;
  if (gates.length) { const S = world.skin, n = S.hard(x0, y0, z0, x1, y1, z1); for (let k = 0; k < n; k++) { tmpB.t = best.t; tmpB.x = best.x; tmpB.y = best.y; tmpB.z = best.z; sweep(s, d, dist, r, S.tris, k * 9); if (best.t !== tmpB.t && !gated(s.x + d.x * best.t - best.x * r, s.y + d.y * best.t - best.y * r, s.z + d.z * best.t - best.z * r)) { best.t = tmpB.t; best.x = tmpB.x; best.y = tmpB.y; best.z = tmpB.z; } } }
  if (best.t === Infinity) return false; out.t = best.t; if (best.t < first) set(out.normal, best.x, best.y, best.z); else set(out.normal, hit2.normal.x, hit2.normal.y, hit2.normal.z);
  set(out.center, s.x + d.x * best.t, s.y + d.y * best.t, s.z + d.z * best.t); return true;
}
