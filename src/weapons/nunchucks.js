// Real nunchucks (PURE, no three.js; switch chuckSwing): one stick is in the hand (or lies on the floor), the other hangs on the chain
// and is moved only by the chain, gravity, the floor and walls. No animation. Numbers: CONFIG.featureValues.chuckSwing.
// The free stick = two weights on a stiff line, placed so that it turns like a real stick. The chain = "never further away than this".
// It is worked out next to your body: shift() takes your own movement out, so flying never swings it and never makes it hit.

export const HALF = 0.13;                               // m from the middle of a stick to its chain end
const R = HALF / Math.sqrt(3), TA = (1 + HALF / R) / 2, TB = 1 - TA, MAXN = 24;
const clamp = (a, lo, hi) => Math.max(lo, Math.min(hi, a)), P = () => ({ x: 0, y: 0, z: 0 });

/** c, q = the free stick (middle, turn), u = its direction toward the chain, a = where the chain hangs on the other stick. */
export const createChuck = () => ({ x: new Float64Array(6), v: new Float64Array(6), o: new Float64Array(6), c: P(), u: { x: 0, y: 1, z: 0 }, q: { x: 0, y: 0, z: 0, w: 1 }, a: P(), av: P(), hp: P(), hu: { x: 0, y: 1, z: 0 }, hq: { x: 0, y: 0, z: 0, w: 1 },
  fresh: true, follow: false, second: false, want: P(), wantQ: { x: 0, y: 0, z: 0, w: 1 }, off: P(), used: P(), calm: 0, pts: [0, 1].map(() => Array.from({ length: 7 }, P)), turn: 0 });

const upOf = (q, o) => { o.x = 2 * (q.x * q.y - q.w * q.z); o.y = 1 - 2 * (q.x * q.x + q.z * q.z); o.z = 2 * (q.y * q.z + q.w * q.x); return o; };
/** q turned by the shortest way until its up is u (the stick does not spin about itself). */
function lean(q, u) {
  upOf(q, _u); const d = _u.x * u.x + _u.y * u.y + _u.z * u.z; let x, y, z, w; if (d < -0.9999) { x = Math.abs(_u.x) < 0.9 ? 0 : _u.y; y = Math.abs(_u.x) < 0.9 ? -_u.z : -_u.x; z = Math.abs(_u.x) < 0.9 ? _u.y : 0; w = 0; } else { x = _u.y * u.z - _u.z * u.y; y = _u.z * u.x - _u.x * u.z; z = _u.x * u.y - _u.y * u.x; w = 1 + d; }
  const X = w * q.x + x * q.w + y * q.z - z * q.y, Y = w * q.y - x * q.z + y * q.w + z * q.x, Z = w * q.z + x * q.y - y * q.x + z * q.w, W = w * q.w - x * q.x - y * q.y - z * q.z, l = Math.hypot(X, Y, Z, W) || 1; q.x = X / l; q.y = Y / l; q.z = Z / l; q.w = W / l;
}
const _u = P(), _a = P(), _d = P(), _h = P();
const copy = (a, b) => { a.x = b.x; a.y = b.y; a.z = b.z; }, copyQ = (a, b) => { a.x = b.x; a.y = b.y; a.z = b.z; a.w = b.w; };
/** The point y (-HALF … HALF) of the free stick must move by this much: both weights share it. */
function nudge(x, y, dx, dy, dz) { const a = (1 + y / R) / 2, b = 1 - a, k = 1 / (a * a + b * b); x[0] += dx * a * k; x[1] += dy * a * k; x[2] += dz * a * k; x[3] += dx * b * k; x[4] += dy * b * k; x[5] += dz * b * k; }
function stiff(x) { const dx = x[0] - x[3], dy = x[1] - x[4], dz = x[2] - x[5], l = Math.hypot(dx, dy, dz) || 1e-6, k = (l - 2 * R) / l / 2; x[0] -= dx * k; x[1] -= dy * k; x[2] -= dz * k; x[3] += dx * k; x[4] += dy * k; x[5] += dz * k; }
function read(S) { const x = S.x, l = Math.hypot(x[0] - x[3], x[1] - x[4], x[2] - x[5]) || 1; S.c.x = (x[0] + x[3]) / 2; S.c.y = (x[1] + x[4]) / 2; S.c.z = (x[2] + x[5]) / 2; S.u.x = (x[0] - x[3]) / l; S.u.y = (x[1] - x[4]) / l; S.u.z = (x[2] - x[5]) / l; lean(S.q, S.u); }
function write(S) { const x = S.x, c = S.c, u = S.u; x[0] = c.x + u.x * R; x[1] = c.y + u.y * R; x[2] = c.z + u.z * R; x[3] = c.x - u.x * R; x[4] = c.y - u.y * R; x[5] = c.z - u.z * R; }
function move(S, dx, dy, dz) { const x = S.x; for (let k = 0; k < 6; k += 3) { x[k] += dx; x[k + 1] += dy; x[k + 2] += dz; } S.c.x += dx; S.c.y += dy; S.c.z += dz; }

/** Your own movement of this picture: everything comes along. */
export function shift(S, m) { move(S, m.x, m.y, m.z); for (const p of [S.a, S.hp, S.want]) { p.x += m.x; p.y += m.y; p.z += m.z; } }
/** The two sticks change places: the one that was free is now the one in the hand. */
export function swap(S) { S.a.x = S.c.x + S.u.x * HALF; S.a.y = S.c.y + S.u.y * HALF; S.a.z = S.c.z + S.u.z * HALF; copy(S.c, S.hp); copyQ(S.q, S.hq); upOf(S.q, S.u); write(S); for (let k = 0; k < 6; k += 3) { S.v[k] = S.av.x; S.v[k + 1] = S.av.y; S.v[k + 2] = S.av.z; } S.follow = true; S.second = false; S.calm = 0; }
/** It hit something: the stick jumps back. */
export function bump(S, k) { const v = S.v, a = S.av; for (let i = 0; i < 6; i += 3) { v[i] = a.x - (v[i] - a.x) * k; v[i + 1] = a.y - (v[i + 1] - a.y) * k; v[i + 2] = a.z - (v[i + 2] - a.z) * k; } }
/** How far p is from the free stick. */
export function near(S, p) { const t = clamp((p.x - S.c.x) * S.u.x + (p.y - S.c.y) * S.u.y + (p.z - S.c.z) * S.u.z, -HALF, HALF); return Math.hypot(p.x - S.c.x - S.u.x * t, p.y - S.c.y - S.u.y * t, p.z - S.c.z - S.u.z * t); }
/** Seven points along the free stick from the chain to the end, for hits. Always the same objects, two sets in turn. */
export function points(S) { S.turn = 1 - S.turn; const l = S.pts[S.turn]; for (let k = 0; k < 7; k++) { const y = HALF * (1 - k / 3); l[k].x = S.c.x + S.u.x * y; l[k].y = S.c.y + S.u.y * y; l[k].z = S.c.z + S.u.z * y; } return l; }

function hang(S, G) {   // hanging straight down, a little in front of the other stick
  upOf(S.hq, _u); const q = S.hq, fx = -2 * (q.x * q.z + q.w * q.y), fz = -(1 - 2 * (q.x * q.x + q.y * q.y)), l = Math.hypot(fx, fz) || 1; S.u.x = 0; S.u.y = 1; S.u.z = 0; S.c.x = S.a.x + fx / l * G.chuckApart; S.c.z = S.a.z + fz / l * G.chuckApart; S.c.y = S.a.y - Math.sqrt(G.chuckChain ** 2 - G.chuckApart ** 2) * 0.98 - HALF; write(S); S.v.fill(0); S.fresh = false; S.follow = false; lean(S.q, S.u);
}
/** The two sticks (and the hand on the first) do not go through each other. most = m it is moved out per small step. Gives true while they touch. */
function apart(S, ax, ay, az, G, most) {
  const x = S.x, ux = (x[0] - x[3]) / (2 * R), uy = (x[1] - x[4]) / (2 * R), uz = (x[2] - x[5]) / (2 * R), cx = (x[0] + x[3]) / 2 + ux * HALF - ax, cy = (x[1] + x[4]) / 2 + uy * HALF - ay, cz = (x[2] + x[5]) / 2 + uz * HALF - az, h = S.hu, L = 2 * HALF;   // both run down from their chain ends: A - h s, T - u t
  const b = h.x * ux + h.y * uy + h.z * uz, p = -(h.x * cx + h.y * cy + h.z * cz), r = -(ux * cx + uy * cy + uz * cz), den = 1 - b * b;   // r0 = T - A; nearest s, t
  let s = den > 1e-6 ? clamp((p - b * r) / den, 0, L) : 0, t = clamp(b * s - r, 0, L); s = clamp(p + b * t, 0, L); t = clamp(b * s - r, 0, L);
  let dx = cx - ux * t + h.x * s, dy = cy - uy * t + h.y * s, dz = cz - uz * t + h.z * s, d = Math.hypot(dx, dy, dz); if (d >= G.chuckApart) return false;
  if (d < 1e-5) { const q = S.hq; dx = -2 * (q.x * q.z + q.w * q.y); dy = -2 * (q.y * q.z - q.w * q.x); dz = -(1 - 2 * (q.x * q.x + q.y * q.y)); d = 0; } else { dx /= d; dy /= d; dz /= d; }
  const k = Math.min(G.chuckApart - d, most); nudge(x, HALF - t, dx * k, dy * k, dz * k); return true;
}
/** Floor and walls against both ends. */
function solid(S, floor, boxes, G) {
  const x = S.x, r = G.chuckThick; let hit = false;
  for (let e = 0; e < 2; e++) {
    const y = e ? -HALF : HALF, a = (1 + y / R) / 2, b = 1 - a, px = x[0] * a + x[3] * b, py = x[1] * a + x[4] * b, pz = x[2] * a + x[5] * b;
    if (floor !== null && py < floor + r) { nudge(x, y, 0, floor + r - py, 0); hit = true; }
    if (boxes) for (const o of boxes) {
      const A = o.min, B = o.max; if (o.gone || px <= A.x - r || px >= B.x + r || py <= A.y - r || py >= B.y + r || pz <= A.z - r || pz >= B.z + r) continue; if (S.a.x > A.x && S.a.x < B.x && S.a.y > A.y && S.a.y < B.y && S.a.z > A.z && S.a.z < B.z) continue;   // the hand itself is in the wall
      const l = px - A.x + r, R2 = B.x + r - px, d = py - A.y + r, u = B.y + r - py, n = pz - A.z + r, f = B.z + r - pz, m = Math.min(l, R2, d, u, n, f); nudge(x, y, m === l ? -l : m === R2 ? R2 : 0, m === d ? -d : m === u ? u : 0, m === n ? -n : m === f ? f : 0); hit = true;
    }
  }
  return hit;
}
/** The chain is never longer than it is. all = the whole stick follows (the last word), else it also turns. */
function chain(S, ax, ay, az, G, all) {
  const x = S.x, dx = x[0] * TA + x[3] * TB - ax, dy = x[1] * TA + x[4] * TB - ay, dz = x[2] * TA + x[5] * TB - az, l = Math.hypot(dx, dy, dz); if (l <= G.chuckChain) return; const k = -(l - G.chuckChain) / l;
  if (all) for (let i = 0; i < 6; i += 3) { x[i] += dx * k; x[i + 1] += dy * k; x[i + 2] += dz * k; } else nudge(x, HALF, dx * k, dy * k, dz * k);
}

/** One picture or one step. p, q = the held stick, world = { floor, near(x, z, r) → boxes }, wind = your own speed (m/s) or null. */
export function stepChuck(S, p, q, dt, world, wind, G) {
  upOf(q, _h); _a.x = p.x + _h.x * HALF; _a.y = p.y + _h.y * HALF; _a.z = p.z + _h.z * HALF;
  const dx = _a.x - S.a.x, dy = _a.y - S.a.y, dz = _a.z - S.a.z, d = Math.hypot(dx, dy, dz);
  if (S.fresh) { copy(S.hp, p); copyQ(S.hq, q); copy(S.hu, _h); copy(S.a, _a); hang(S, G); return; }
  if (S.follow || d > G.chuckJump * dt) { move(S, dx, dy, dz); copy(S.a, _a); copy(S.hu, _h); S.av.x = S.av.y = S.av.z = 0; S.follow = false; } else { const k = 1 / dt; S.av.x = dx * k; S.av.y = dy * k; S.av.z = dz * k; }
  copy(S.hp, p); copyQ(S.hq, q);
  if (S.second) { held(S, _a, dt, G); copy(S.a, _a); copy(S.hu, _h); return; }
  const n = clamp(Math.ceil(dt / G.chuckStep), 1, MAXN), h = dt / n, x = S.x, v = S.v, o = S.o, sx = S.a.x, sy = S.a.y, sz = S.a.z, ex = _a.x - sx, ey = _a.y - sy, ez = _a.z - sz, ux = S.hu.x, uy = S.hu.y, uz = S.hu.z, air = Math.exp(-G.chuckDrag * h), rub = Math.exp(-G.chuckRub * h);
  let wx = 0, wy = 0, wz = 0; if (wind) { const l = Math.hypot(wind.x, wind.y, wind.z), k = -G.chuckWind * (l > G.chuckWindTop ? G.chuckWindTop / l : 1); wx = wind.x * k; wy = wind.y * k; wz = wind.z * k; }
  const boxes = world && world.near ? world.near(_a.x, _a.z, 0.6) : null, floor = world ? world.floor ?? null : null;
  for (let s = 1; s <= n; s++) {
    const t = s / n, ax = sx + ex * t, ay = sy + ey * t, az = sz + ez * t; S.hu.x = ux + (_h.x - ux) * t; S.hu.y = uy + (_h.y - uy) * t; S.hu.z = uz + (_h.z - uz) * t; const l = Math.hypot(S.hu.x, S.hu.y, S.hu.z) || 1; S.hu.x /= l; S.hu.y /= l; S.hu.z /= l;
    for (let i = 0; i < 6; i += 3) { v[i] = (v[i] + wx * h) * air; v[i + 1] = (v[i + 1] + (wy - G.chuckGravity) * h) * air; v[i + 2] = (v[i + 2] + wz * h) * air; const m = Math.hypot(v[i], v[i + 1], v[i + 2]); if (m > G.chuckTop) { const k = G.chuckTop / m; v[i] *= k; v[i + 1] *= k; v[i + 2] *= k; } }
    for (let i = 0; i < 6; i++) { o[i] = x[i]; x[i] += v[i] * h; }
    const quick = Math.hypot((v[0] + v[3]) / 2 - S.av.x, (v[1] + v[4]) / 2 - S.av.y, (v[2] + v[5]) / 2 - S.av.z) > G.chuckPass;   // whirling: it goes past your own stick and fist instead of getting caught on them
    let touch = false; for (let r = 0; r < 4; r++) { stiff(x); if (!quick && apart(S, ax, ay, az, G, G.chuckPush * h)) touch = true; if (solid(S, floor, boxes, G)) touch = true; chain(S, ax, ay, az, G, false); }
    stiff(x); chain(S, ax, ay, az, G, true); for (let i = 0; i < 6; i++) v[i] = (x[i] - o[i]) / h; if (touch) for (let i = 0; i < 6; i += 3) { v[i] = S.av.x + (v[i] - S.av.x) * rub; v[i + 1] = S.av.y + (v[i + 1] - S.av.y) * rub; v[i + 2] = S.av.z + (v[i + 2] - S.av.z) * rub; }
  }
  copy(S.a, _a); copy(S.hu, _h); read(S); const fast = Math.max(Math.hypot(v[0], v[1], v[2]), Math.hypot(v[3], v[4], v[5])); S.calm = fast < G.chuckStill ? S.calm + dt : 0;
}
/** The free stick is in the second hand: it goes where that hand is, as far as the chain lets it. off = how far the hand has to give way. */
function held(S, a, dt, G) {
  const o = S.o; o.set(S.x); copyQ(S.q, S.wantQ); upOf(S.q, S.u); const w = S.want, x = w.x + S.u.x * HALF - a.x, y = w.y + S.u.y * HALF - a.y, z = w.z + S.u.z * HALF - a.z, l = Math.hypot(x, y, z), k = l > G.chuckChain ? -(l - G.chuckChain) / l : 0;
  S.off.x = x * k; S.off.y = y * k; S.off.z = z * k; S.c.x = w.x + S.off.x; S.c.y = w.y + S.off.y; S.c.z = w.z + S.off.z; write(S); S.calm = 0; for (let i = 0; i < 6; i++) S.v[i] = clamp((S.x[i] - o[i]) / dt, -G.chuckTop, G.chuckTop) * 0.5 + S.v[i] * 0.5;
}
