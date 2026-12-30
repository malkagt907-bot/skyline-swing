// How a dropped or thrown weapon bounces, tips over and comes to rest, with its real shape (PURE, no three.js).
// The weapon is a stiff body with up to about 150 points on its outside. A point that touches the ground or a building pushes and turns the weapon.
// Numbers: CONFIG.weapons.drop. Used by combat.js for everything that is not stuck in a wall or flying like a blade.

const clamp = (a, lo, hi) => Math.max(lo, Math.min(hi, a));

/** Points on the outside: the weapon is cut into slices along its longest side, each slice gives its outermost points in 12 directions, and the whole its outermost in 26. pos = x,y,z,x,y,z… */
export function shapeOf(pos, c, slice = 0.045) {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (let i = 0; i < pos.length; i += 3) for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], pos[i + a]); hi[a] = Math.max(hi[a], pos[i + a]); }
  const size = hi.map((h, a) => h - lo[a]), L = size.indexOf(Math.max(...size)), A = (L + 1) % 3, B = (L + 2) % 3, n = clamp(Math.ceil(size[L] / slice), 2, 14), best = new Map();
  for (let i = 0; i < pos.length; i += 3) {
    const s = Math.min(n - 1, Math.floor((pos[i + L] - lo[L]) / size[L] * n));
    for (let k = 0; k < 12; k++) { const d = pos[i + A] * Math.cos(k * Math.PI / 6) + pos[i + B] * Math.sin(k * Math.PI / 6), key = s * 12 + k, b = best.get(key); if (!b || d > b.d) best.set(key, { d, i }); }
    for (const end of [0, 1]) { const d = end ? pos[i + L] : -pos[i + L], b = best.get('e' + end); if (!b || d > b.d) best.set('e' + end, { d, i }); }
  }
  for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) if (x || y || z) for (let i = 0; i < pos.length; i += 3) { const d = pos[i] * x + pos[i + 1] * y + pos[i + 2] * z, key = 'g' + (x * 9 + y * 3 + z), b = best.get(key); if (!b || d > b.d) best.set(key, { d, i }); }
  const pts = [], seen = new Set(); for (const { i } of best.values()) if (!seen.has(i)) { seen.add(i); pts.push(pos[i] - c.x, pos[i + 1] - c.y, pos[i + 2] - c.z); }
  return finish(pts, size);
}
/** Only the outer box is known: corners and points along the edges. */
export function shapeOfBox(min, max, c) {
  const pts = [], size = min.map((m, a) => max[a] - m), L = size.indexOf(Math.max(...size)), n = clamp(Math.ceil(size[L] / 0.05), 2, 14);
  for (let k = 0; k <= n; k++) for (let m = 0; m < 4; m++) { const p = [0, 0, 0]; p[L] = min[L] + size[L] * k / n; p[(L + 1) % 3] = m & 1 ? max[(L + 1) % 3] : min[(L + 1) % 3]; p[(L + 2) % 3] = m & 2 ? max[(L + 2) % 3] : min[(L + 2) % 3]; pts.push(p[0] - c.x, p[1] - c.y, p[2] - c.z); }
  return finish(pts, size);
}
function finish(pts, size) {
  const wide = [0, 1, 2].map((a) => { let m = 0; for (let i = a; i < pts.length; i += 3) m += pts[i]; m /= pts.length / 3; let q = 0; for (let i = a; i < pts.length; i += 3) q += (pts[i] - m) ** 2; return Math.sqrt(q); });   // where most of it is: a small round guard does not make a blade round
  let r = 0; for (let i = 0; i < pts.length; i += 3) r = Math.max(r, Math.hypot(pts[i], pts[i + 1], pts[i + 2]));
  const s = size.map((x) => Math.max(x, 0.08) ** 2), inv = [12 / (s[1] + s[2]), 12 / (s[0] + s[2]), 12 / (s[0] + s[1])];   // how easily it turns about each of its own axes (mass 1)
  return { pts: Float64Array.from(pts), r, inv, /* the axis that points up when it lies flat, -1 = round or chunky */ thin: wide.findIndex((x, a) => wide.every((y, b) => a === b || x < 0.72 * y)) };
}

const W = new Float64Array(9), T = new Float64Array(3), MAX = 160;   // W: world turn per push, T: result
const K = Array.from({ length: MAX }, () => ({ x: 0, y: 0, z: 0, nx: 0, ny: 0, nz: 0, d: 0, m: 0, want: 0, jn: 0, box: null }));
const R = new Float64Array(9);
function turnOf(q, inv) {   // R = the weapon's axes in the world, W = R · inv · Rᵀ
  const { x, y, z, w } = q;
  R[0] = 1 - 2 * (y * y + z * z); R[1] = 2 * (x * y - z * w); R[2] = 2 * (x * z + y * w); R[3] = 2 * (x * y + z * w); R[4] = 1 - 2 * (x * x + z * z); R[5] = 2 * (y * z - x * w); R[6] = 2 * (x * z - y * w); R[7] = 2 * (y * z + x * w); R[8] = 1 - 2 * (x * x + y * y);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) W[i * 3 + j] = R[i * 3] * inv[0] * R[j * 3] + R[i * 3 + 1] * inv[1] * R[j * 3 + 1] + R[i * 3 + 2] * inv[2] * R[j * 3 + 2];
}
const spun = (x, y, z) => { T[0] = W[0] * x + W[1] * y + W[2] * z; T[1] = W[3] * x + W[4] * y + W[5] * z; T[2] = W[6] * x + W[7] * y + W[8] * z; };
/** How much 1 push along n at r (from the middle) moves that point. */
function ease(r, nx, ny, nz) { const ax = r.y * nz - r.z * ny, ay = r.z * nx - r.x * nz, az = r.x * ny - r.y * nx; spun(ax, ay, az); return 1 + ax * T[0] + ay * T[1] + az * T[2]; }
function push(i, r, jx, jy, jz) { i.vel.x += jx; i.vel.y += jy; i.vel.z += jz; spun(r.y * jz - r.z * jy, r.z * jx - r.x * jz, r.x * jy - r.y * jx); i.w.x += T[0]; i.w.y += T[1]; i.w.z += T[2]; }
function turn(q, x, y, z) {   // q turned by the small turn x,y,z (world)
  const a = Math.hypot(x, y, z); if (a < 1e-9) return; const s = Math.sin(a / 2) / a, bx = x * s, by = y * s, bz = z * s, bw = Math.cos(a / 2), { x: X, y: Y, z: Z, w: Q } = q;
  const nx = bw * X + bx * Q + by * Z - bz * Y, ny = bw * Y - bx * Z + by * Q + bz * X, nz = bw * Z + bx * Y - by * X + bz * Q, nw = bw * Q - bx * X - by * Y - bz * Z, l = Math.hypot(nx, ny, nz, nw); q.x = nx / l; q.y = ny / l; q.z = nz / l; q.w = nw / l;
}

/** Hanging upright over an edge with only its middle on the roof: it slides off the edge instead of standing in the air. */
function offEdge(v, p, at, dv) {
  const k = v.x * at.n.x + v.y * at.n.y + v.z * at.n.z, b = at.box; if (k < 0) { v.x -= at.n.x * k; v.y -= at.n.y * k; v.z -= at.n.z * k; }
  if (!b || at.n.y < 0.5) return; const d = [b.max.x - p.x, p.x - b.min.x, b.max.z - p.z, p.z - b.min.z], s = d.indexOf(Math.min(...d)); if (d[s] > 0.3) return;
  if (s < 2) v.x += s ? -dv : dv; else v.z += s === 3 ? -dv : dv;
}
/** The rest of a step goes along the face n that stopped it. */
function slide(p, d, n, l, world) {
  const k = d.x * n.x + d.y * n.y + d.z * n.z, x = (d.x - n.x * k) * l, y = (d.y - n.y * k) * l, z = (d.z - n.z * k) * l, s = Math.hypot(x, y, z); if (s < 1e-7) return;
  const e = { x: x / s, y: y / s, z: z / s }, c = world.cast({ x: p.x + n.x * 1e-4, y: p.y + n.y * 1e-4, z: p.z + n.z * 1e-4 }, e, s + 0.006), go = c ? Math.max(0, Math.min(s, c.t - 0.005)) : s; p.x += e.x * go; p.y += e.y * go; p.z += e.z * go;
}
const DOWN = { x: 0, y: -1, z: 0 };
function lie(i, on) { i.rest = true; i.on = on; i.seat = null; i.mark = null; i.leant = i.down = 0; i.vel.x = i.vel.y = i.vel.z = i.w.x = i.w.y = i.w.z = 0; }

/** Where the outside touches: fills K, gives the number of touching points. A point inside a building leaves through a side the weapon's middle is outside of. */
function touches(i, shape, floor, boxes) {
  const P = shape.pts, c = i.p; let n = 0;
  for (let k = 0; k < P.length && n < MAX - 1; k += 3) {
    const x = R[0] * P[k] + R[1] * P[k + 1] + R[2] * P[k + 2], y = R[3] * P[k] + R[4] * P[k + 1] + R[5] * P[k + 2], z = R[6] * P[k] + R[7] * P[k + 1] + R[8] * P[k + 2], wx = c.x + x, wy = c.y + y, wz = c.z + z;
    if (floor !== null && wy < floor) { const o = K[n++]; o.x = x; o.y = y; o.z = z; o.nx = 0; o.ny = 1; o.nz = 0; o.d = floor - wy; o.box = null; continue; }
    for (const b of boxes) {
      if (b.gone || wx <= b.min.x || wx >= b.max.x || wy <= b.min.y || wy >= b.max.y || wz <= b.min.z || wz >= b.max.z) continue;
      let d = Infinity, nx = 0, ny = 0, nz = 0; const inside = c.x > b.min.x && c.x < b.max.x && c.y > b.min.y && c.y < b.max.y && c.z > b.min.z && c.z < b.max.z;
      if ((inside || c.y >= b.max.y) && b.max.y - wy < d) { d = b.max.y - wy; nx = 0; ny = 1; nz = 0; }
      if ((inside || c.x >= b.max.x) && b.max.x - wx < d) { d = b.max.x - wx; nx = 1; ny = 0; nz = 0; }
      if ((inside || c.x <= b.min.x) && wx - b.min.x < d) { d = wx - b.min.x; nx = -1; ny = 0; nz = 0; }
      if ((inside || c.z >= b.max.z) && b.max.z - wz < d) { d = b.max.z - wz; nx = 0; ny = 0; nz = 1; }
      if ((inside || c.z <= b.min.z) && wz - b.min.z < d) { d = wz - b.min.z; nx = 0; ny = 0; nz = -1; }
      if (!inside && c.y <= b.min.y && wy - b.min.y < d) { d = wy - b.min.y; nx = 0; ny = -1; nz = 0; }
      const o = K[n++]; o.x = x; o.y = y; o.z = z; o.nx = nx; o.ny = ny; o.nz = nz; o.d = d; o.box = b; break;
    }
  }
  return n;
}

/**
 * One step of a loose weapon. i = { p (its middle), q, vel, w }, world = { floor, near(x, z, r) → boxes, cast(o, d, max) → { t, n } | null }, C = CONFIG.weapons.drop.
 * Writes i.rest = true when it lies still (then it costs nothing). Gives { speed, box, n } for the hardest bump of this step or null.
 */
export function tumble(i, shape, dt, G, world, C) {
  if (i.rest) { if (i.on && i.on.gone) { i.rest = false; i.calm = 0; } else return null; }
  const v = i.vel, w = i.w, fast = Math.max(Math.hypot(v.x, v.y, v.z), Math.hypot(w.x, w.y, w.z) * shape.r), sub = clamp(Math.ceil(fast * dt / 0.018), 1, 8), h = dt / sub, boxes = world.near(i.p.x, i.p.z, shape.r + fast * dt + 0.05);
  let hit = null;
  for (let s = 0; s < sub; s++) {
    v.y -= G * h;
    let held = null; const l = Math.hypot(v.x, v.y, v.z);   // the middle itself never goes through anything
    if (l > 1e-6) { const d = { x: v.x / l, y: v.y / l, z: v.z / l }, c = world.cast(i.p, d, l * h + 0.006), go = (held = c) ? Math.max(0, Math.min(l * h, c.t - 0.005)) : l * h; i.p.x += d.x * go; i.p.y += d.y * go; i.p.z += d.z * go; if (c) slide(i.p, d, c.n, l * h - go, world); }   // along what holds it: without this a weapon on the edge of a step stood still, got faster and faster and shot away
    const spin = Math.hypot(w.x, w.y, w.z); if (spin > C.spinMax) { const k = C.spinMax / spin; w.x *= k; w.y *= k; w.z *= k; }
    turn(i.q, w.x * h, w.y * h, w.z * h); turnOf(i.q, shape.inv);
    const n = touches(i, shape, world.floor, boxes); if (!n) { i.calm = 0; if (held) offEdge(v, i.p, held, G * h); continue; }
    for (let k = 0; k < n; k++) {
      const o = K[k], into = (v.x + w.y * o.z - w.z * o.y) * o.nx + (v.y + w.z * o.x - w.x * o.z) * o.ny + (v.z + w.x * o.y - w.y * o.x) * o.nz;
      o.m = 1 / ease(o, o.nx, o.ny, o.nz); o.jn = 0; o.want = into < -C.bounceFrom ? -into * C.bounce : 0; if (-into > (hit ? hit.speed : 1.2)) hit = { speed: -into, box: o.box, x: i.p.x + o.x, y: i.p.y + o.y, z: i.p.z + o.z, n: { x: o.nx, y: o.ny, z: o.nz } };
    }
    for (let round = 0; round < 10; round++) for (let k = 0; k < n; k++) {
      const o = K[k]; let x = v.x + w.y * o.z - w.z * o.y, y = v.y + w.z * o.x - w.x * o.z, z = v.z + w.x * o.y - w.y * o.x, a = x * o.nx + y * o.ny + z * o.nz;
      const j = Math.max(0, o.jn + (o.want - a) * o.m), dj = j - o.jn; o.jn = j; if (dj) push(i, o, o.nx * dj, o.ny * dj, o.nz * dj);
      x = v.x + w.y * o.z - w.z * o.y; y = v.y + w.z * o.x - w.x * o.z; z = v.z + w.x * o.y - w.y * o.x; a = x * o.nx + y * o.ny + z * o.nz; x -= a * o.nx; y -= a * o.ny; z -= a * o.nz;   // rubbing
      const slip = Math.hypot(x, y, z); if (slip < 1e-6 || !j) continue; x /= slip; y /= slip; z /= slip; const f = Math.min(slip / ease(o, x, y, z), C.grip * Math.max(dj, 0) + C.grip * j / 10); push(i, o, -x * f, -y * f, -z * f);
    }
    // out of the ground: gently, by moving and tipping, without adding speed
    let up = 0, flatOn = 0;
    if (held) { const k = v.x * held.n.x + v.y * held.n.y + v.z * held.n.z; if (k < 0) { v.x -= held.n.x * k; v.y -= held.n.y * k; v.z -= held.n.z * k; } if (held.n.y > 0.5) { up++; flatOn = held.box; } }   // wedged on a stair: its middle lies on the step, its ends only lean on the sides. Without this it falls faster and faster on the spot and never comes to rest
    for (let k = 0; k < n; k++) { const o = K[k]; if (o.ny > 0.5) { up++; if (o.box || world.floor !== null) flatOn = o.box; } }
    for (let round = 0; round < 3; round++) {
      let worst = null; for (let k = 0; k < n; k++) if (!worst || K[k].d > worst.d) worst = K[k]; if (worst.d < 0.0008) break;
      const o = worst, j = Math.min((o.d - 0.0005) * 0.5, C.outSpeed * h) * o.m, ax = o.y * o.nz - o.z * o.ny, ay = o.z * o.nx - o.x * o.nz, az = o.x * o.ny - o.y * o.nx; spun(ax * j, ay * j, az * j); const tx = T[0], ty = T[1], tz = T[2];
      i.p.x += o.nx * j; i.p.y += o.ny * j; i.p.z += o.nz * j; turn(i.q, tx, ty, tz);
      for (let k = 0; k < n; k++) { const e = K[k]; e.d -= (o.nx * j + ty * e.z - tz * e.y) * e.nx + (o.ny * j + tz * e.x - tx * e.z) * e.ny + (o.nz * j + tx * e.y - ty * e.x) * e.nz; }
    }
    if (up) {
      const m = i.mark ||= { x: 9e9, y: 0, z: 0, a: 0, b: 0, c: 0, t: 0 }, room = i.down > 2 && world.cast(i.p, DOWN, 0.35) ? 2 * i.down - 3 : 1;   // it has not left its place for a while: it lies, even wedged in a corner (one that trembles on a stair for seconds gets more and more room, but not with its middle over an edge: that one falls)
      if (Math.hypot(i.p.x - m.x, i.p.y - m.y, i.p.z - m.z) > 0.004 * room || Math.abs(R[1] - m.a) + Math.abs(R[4] - m.b) + Math.abs(R[8] - m.c) > 0.02 * room) { m.x = i.p.x; m.y = i.p.y; m.z = i.p.z; m.a = R[1]; m.b = R[4]; m.c = R[8]; m.t = 0; }
      else if ((m.t += h) > C.settle) { lie(i, flatOn); return hit; }
      i.down = (i.down || 0) + h; const r = Math.exp(-C.roll * (1 + i.down * 2) * h); w.x *= r; w.y *= r; w.z *= r;                 // rolling and wobbling die out
      const a = shape.thin, side = a < 0 ? 1 : R[3 + a], speed = Math.hypot(v.x, v.y, v.z), calm = Math.hypot(v.x, v.y, v.z) < C.still && Math.hypot(w.x, w.y, w.z) < C.still * 8;
      if (Math.abs(side) < 0.94 && speed < 0.6 && (i.leant || 0) < 1.5) {   // balancing on an edge: it falls over
        const s = side < 0 ? -1 : 1, ax = R[a] * s, az = R[6 + a] * s, l = Math.hypot(ax, az) || 1; i.leant = (i.leant || 0) + h; const k = G * C.tip * (1 + i.leant) * h / l; spun(-az * k, 0, ax * k); w.x += T[0]; w.y += T[1]; w.z += T[2]; i.calm = 0; continue; }
      i.calm = calm ? (i.calm || 0) + h : 0; if (i.calm > 0.25) { lie(i, flatOn); return hit; }
    }
  }
  return hit;
}
