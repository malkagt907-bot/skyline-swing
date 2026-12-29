// The limp body of a monkey (PURE, no three.js): nine stiff parts on joints with limits, real weight, floor, walls and hands. Skeleton and shapes: dollRig.js.
// Also the true hitboxes of a monkey that stands: the same shapes, placed where the recorded pose is drawn. Numbers: CONFIG.featureValues.folkDoll.
// How it moves: many tiny steps; each step moves the parts, puts them back onto their joints, off the floor and into the hands that hold them, and takes the speed from that.
import { CHEST, HEAD, HIPS, PARENT, quatOf } from './dollRig.js';
import { createFall } from './fall.js';

const N = 9, clamp = (a, lo, hi) => Math.max(lo, Math.min(hi, a)), PI = Math.PI;
/** Closest points of segments p→p+d and a→a+e: writes s, t (0..1) and the distance. */
export const C = { s: 0, t: 0, d: 0 };
export function closest(px, py, pz, dx, dy, dz, ax, ay, az, ex, ey, ez) {
  const rx = px - ax, ry = py - ay, rz = pz - az, a = dx * dx + dy * dy + dz * dz, e = ex * ex + ey * ey + ez * ez, f = ex * rx + ey * ry + ez * rz, c = dx * rx + dy * ry + dz * rz, b = dx * ex + dy * ey + dz * ez, den = a * e - b * b;
  let s = a > 1e-9 && den > 1e-9 ? clamp((b * f - c * e) / den, 0, 1) : 0, t = e > 1e-12 ? (b * s + f) / e : 0;
  if (t < 0) { t = 0; s = a > 1e-9 ? clamp(-c / a, 0, 1) : 0; } else if (t > 1) { t = 1; s = a > 1e-9 ? clamp((b - c) / a, 0, 1) : 0; }
  if (e <= 1e-12) s = a > 1e-9 ? clamp(-c / a, 0, 1) : 0;
  C.s = s; C.t = t; C.d = Math.hypot(rx + dx * s - ex * t, ry + dy * s - ey * t, rz + dz * s - ez * t);
}
const O = [0, 0, 0], R3 = [0, 0, 0], A3 = [0, 0, 0], B3 = [0, 0, 0], U3 = [0, 0, 0], V3 = [0, 0, 0];
/** Turns x, y, z with the quaternion at q[o] (s = -1: back). */
function rot(q, o, x, y, z, out, s = 1) { const a = q[o] * s, b = q[o + 1] * s, c = q[o + 2] * s, w = q[o + 3], u = 2 * (b * z - c * y), v = 2 * (c * x - a * z), t = 2 * (a * y - b * x); out[0] = x + w * u + b * t - c * v; out[1] = y + w * v + c * u - a * t; out[2] = z + w * t + a * v - b * u; return out; }
const turned = (q, o, v, out) => rot(q, o, v[0], v[1], v[2], out);
function mul(a, i, b, j, out, k, inv = 1) { const x = a[i] * inv, y = a[i + 1] * inv, z = a[i + 2] * inv, w = a[i + 3], X = b[j], Y = b[j + 1], Z = b[j + 2], W = b[j + 3]; out[k] = w * X + x * W + y * Z - z * Y; out[k + 1] = w * Y - x * Z + y * W + z * X; out[k + 2] = w * Z + x * Y - y * X + z * W; out[k + 3] = w * W - x * X - y * Y - z * Z; }   // inv = -1: the turn from a to b
function mix(a, i, b, j, t, out, k) { const s = a[i] * b[j] + a[i + 1] * b[j + 1] + a[i + 2] * b[j + 2] + a[i + 3] * b[j + 3] < 0 ? -1 : 1; let l = 0; for (let n = 0; n < 4; n++) { out[k + n] = a[i + n] + (b[j + n] * s - a[i + n]) * t; l += out[k + n] ** 2; } l = Math.sqrt(l) || 1; for (let n = 0; n < 4; n++) out[k + n] /= l; }
const LINKS = PARENT.map((p, i) => [p, i]).filter(([p]) => p >= 0), WAYS = Array.from({ length: N }, (_, r) => { const seen = [r], way = []; for (let k = 0; k < seen.length; k++) LINKS.forEach(([a, b], l) => { const n = a === seen[k] ? b : b === seen[k] ? a : -1; if (n >= 0 && !seen.includes(n)) { seen.push(n); way.push([seen[k], n, l, n === b]); } }); return way; });
const FRONT = [0, 0, 1], UP = [0, 1, 0], unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); }, deg = PI / 180;

/** size = metres per model unit, D = CONFIG.featureValues.folkDoll. */
export function createDoll(rig, size, D) {
  const { d } = rig, B1 = rig.B + 1, P = new Float64Array(N * 3), Q = new Float64Array(N * 4), V = new Float64Array(N * 3), W = new Float64Array(N * 3), PP = new Float64Array(N * 3), QQ = new Float64Array(N * 4);
  const X = new Float64Array(N * 3);   // as it is seen: the parts of P set exactly onto their joints (nothing ever stretches), first the held one
  const im = d.mass.map((m) => 1 / m), radius = [0.13, 0.15, 0.15, 0.09, 0.09, 0.08, 0.09, 0.09, 0.08], ii = d.mass.map((m, i) => 1 / (m * (radius[i] * size / 0.9) ** 2)), all = d.mass.reduce((a, b) => a + b, 0);
  const JA = new Float64Array(24), JB = new Float64Array(24), rel = new Float64Array(B1 * 12), fq = new Float64Array(d.follow.length * 8), mp = new Float64Array(27), mq = new Float64Array(36), iq = new Float64Array(36), ip = new Float64Array(27);
  const capOf = [], capAt = []; d.caps.forEach((c, i) => { for (let k = 0; k < c.length; k += 8) { capOf.push(i); capAt.push(...c.slice(k, k + 8).map((x) => x * size)); } });
  const K = capOf.length, E = new Float64Array(K * 6), firstOf = d.caps.map((_, i) => capOf.indexOf(i));
  const of = [...d.of]; of.push(HIPS); of[d.bone[CHEST]] = CHEST;

  // --- the standing pose, and what is needed to go limp from it ---
  /** Joints and every bone as it hangs on its part, taken from a pose. */
  function measure(m, p, q, ja, jb, r, f) {
    LINKS.forEach(([a, b], l) => { const o = d.bone[b] * 12, j = d.joint[b], x = [0, 1, 2].map((k) => m[o + k * 4] * j[0] + m[o + k * 4 + 1] * j[1] + m[o + k * 4 + 2] * j[2] + m[o + k * 4 + 3]); for (const [i, J] of [[a, ja], [b, jb]]) { rot(q, i * 4, x[0] - p[i * 3], x[1] - p[i * 3 + 1], x[2] - p[i * 3 + 2], R3, -1); for (let k = 0; k < 3; k++) J[l * 3 + k] = R3[k] * size; } });
    const F = d.follow; F.forEach((e, n) => { const Z = [0, 0, 0, 1]; quatOf(m, e.bone * 12, Z, 0); mul(q, e.a * 4, Z, 0, f, n * 8, -1); mul(q, e.b * 4, Z, 0, f, n * 8 + 4, -1); });
    for (let b = 0; b < B1; b++) {
      const n = F.findIndex((e) => e.bone === b), o = b * 12; let c, y, i; if (n >= 0) { const l = LINKS.findIndex((x) => x[1] === F[n].b), g = F[n].b; rot(q, g * 4, jb[l * 3] / size, jb[l * 3 + 1] / size, jb[l * 3 + 2] / size, R3); c = [0, 1, 2].map((k) => p[g * 3 + k] + R3[k]); y = [0, 0, 0, 1]; quatOf(m, o, y, 0); i = 0; } else { i = of[b]; c = p.subarray(i * 3, i * 3 + 3); y = q; }
      for (let k = 0; k < 4; k++) { const s = k === 3; rot(y, i * 4, m[o + k] - (s ? c[0] : 0), m[o + 4 + k] - (s ? c[1] : 0), m[o + 8 + k] - (s ? c[2] : 0), R3, -1); r[o + k] = R3[0]; r[o + 4 + k] = R3[1]; r[o + 8 + k] = R3[2]; }
    }
  }
  const JA0 = new Float64Array(24), JB0 = new Float64Array(24), rel0 = new Float64Array(B1 * 12), fq0 = new Float64Array(fq.length), JA1 = new Float64Array(24), JB1 = new Float64Array(24), rel1 = new Float64Array(B1 * 12), fq1 = new Float64Array(fq.length);
  { const m = rig.bones({ row: rig.idle }); rig.parts(m, ip, iq); measure(m, ip, iq, JA0, JB0, rel0, fq0); }
  // limits: [kind, link, axis in the parent, axis in the child, most rad, second axes, twist from, to]
  const back = (i, v) => { rot(iq, i * 4, ...v, R3, -1); return [...R3]; }, LIM = [];
  const ball = (b, a0, a1, most, t0, t1, twist) => { const l = LINKS.findIndex((x) => x[1] === b); LIM.push({ a: LINKS[l][0], b, a0, a1, most: most * deg, t0, t1, twist: twist * deg }); };
  ball(HIPS, back(CHEST, UP), back(HIPS, UP), D.bendBack, back(CHEST, FRONT), back(HIPS, FRONT), 30); ball(HEAD, back(CHEST, UP), back(HEAD, UP), D.bendNeck, back(CHEST, FRONT), back(HEAD, FRONT), 60);
  [[3, 0, 1], [6, 1, -1]].forEach(([u, e, side]) => {
    const H = d.elbow[e], out = back(CHEST, unit([side * 0.65, -0.55, 0.25])); rot(iq, u * 4, ...H.a, R3); const h0 = [...R3]; ball(u, out, H.u, 115, back(CHEST, h0), H.a, 75);
    LIM.push({ a: u, b: u + 1, hinge: true, a0: H.a, a1: H.b, most: 10 * deg, u: H.u, f: H.f, lo: 8 * deg, hi: 145 * deg });
    rot(iq, (u + 1) * 4, ...H.b, R3); ball(u + 2, H.f, back(u + 2, unit([0, -0.15, 1])), 95, H.b, back(u + 2, [...R3]), 60);
  });

  const me = { limp: false, still: 0, awake: false, holds: [], pins: [], touch: [], hits: 0, bump: 0, bumpAt: { x: 0, y: 0, z: 0 }, onFloor: false, P: X, Q, V, W, E, capAt, capOf, K, LINKS, JA, JB, rig, size, all, root: CHEST };
  let warm = null; const foot = { x: 0, y: 0, z: 0 };
  /** Where it stands: x, y (floor), z, yaw; pose = what is drawn, bend = how it leans (monkey's own x, z), squash. */
  function stand(at, pose) {
    const m = rig.bones(pose); rig.parts(m, mp, mq); warm = m; const s = Math.sin(at.yaw), c = Math.cos(at.yaw), y = [0, Math.sin(at.yaw / 2), 0, Math.cos(at.yaw / 2)], T = rig.height, bx = pose.bend?.x || 0, bz = pose.bend?.z || 0, sq = pose.squash || 0, lean = Math.abs(bx) + Math.abs(bz) > 0.01;
    for (let i = 0; i < N; i++) {
      let px = mp[i * 3], py = mp[i * 3 + 1], pz = mp[i * 3 + 2]; const h = clamp(py / T, 0, 1); mul(y, 0, mq, i * 4, Q, i * 4);
      if (lean) { px += bx * h * h * T; pz += bz * h * h * T; py -= (bx * bx + bz * bz) * h * h * 0.35 * T; const ax = 2 * h * bz, az = -2 * h * bx, l = Math.hypot(ax, az), g = Math.sin(Math.atan(l) / 2) / (l || 1), t = [(ax * c + az * s) * g, 0, (az * c - ax * s) * g, Math.cos(Math.atan(l) / 2)], q = [0, 0, 0, 0]; mul(t, 0, Q, i * 4, q, 0); for (let k = 0; k < 4; k++) Q[i * 4 + k] = q[k]; }
      py *= 1 - 0.68 * sq; px *= 1 + 0.55 * sq; pz *= 1 + 0.55 * sq; X[i * 3] = P[i * 3] = at.x + (px * c + pz * s) * size; X[i * 3 + 1] = P[i * 3 + 1] = at.y + py * size; X[i * 3 + 2] = P[i * 3 + 2] = at.z + (pz * c - px * s) * size;
    }
    foot.x = at.x; foot.y = at.y; foot.z = at.z; me.limp = false; shapes();
  }
  /** From the pose of the last stand() on it is a doll. vel = the speed it has. */
  function goLimp(vel) {
    measure(warm, mp, mq, JA, JB, rel, fq); for (let i = 0; i < N; i++) { V[i * 3] = vel.x; V[i * 3 + 1] = vel.y; V[i * 3 + 2] = vel.z; W[i * 3] = W[i * 3 + 1] = W[i * 3 + 2] = 0; }
    me.limp = true; wake(); me.holds.length = me.pins.length = me.touch.length = 0; me.root = CHEST; overlap.fill(-1);
  }
  function wake() { me.awake = true; me.still = 0; mark[0] = 1e9; }
  function shapes() { for (let k = 0; k < K; k++) { const i = capOf[k], c = k * 8, o = k * 6; rot(Q, i * 4, capAt[c], capAt[c + 1], capAt[c + 2], R3); E[o] = X[i * 3] + R3[0]; E[o + 1] = X[i * 3 + 1] + R3[1]; E[o + 2] = X[i * 3 + 2] + R3[2]; rot(Q, i * 4, capAt[c + 4], capAt[c + 5], capAt[c + 6], R3); E[o + 3] = X[i * 3] + R3[0]; E[o + 4] = X[i * 3 + 1] + R3[1]; E[o + 5] = X[i * 3 + 2] + R3[2]; } }

  // --- one tiny step ---
  const pull = (i, rx, ry, rz, x, y, z) => { P[i * 3] += x * im[i]; P[i * 3 + 1] += y * im[i]; P[i * 3 + 2] += z * im[i]; turn(i, (ry * z - rz * y) * ii[i], (rz * x - rx * z) * ii[i], (rx * y - ry * x) * ii[i]); };
  function turn(i, x, y, z) { const o = i * 4, a = Q[o], b = Q[o + 1], c = Q[o + 2], w = Q[o + 3], h = 0.5, nx = a + h * (x * w + y * c - z * b), ny = b + h * (y * w + z * a - x * c), nz = c + h * (z * w + x * b - y * a), nw = w - h * (x * a + y * b + z * c), l = Math.hypot(nx, ny, nz, nw); Q[o] = nx / l; Q[o + 1] = ny / l; Q[o + 2] = nz / l; Q[o + 3] = nw / l; }
  const heavy = (i, rx, ry, rz, nx, ny, nz) => { const a = ry * nz - rz * ny, b = rz * nx - rx * nz, c = rx * ny - ry * nx; return im[i] + ii[i] * (a * a + b * b + c * c); };
  function joints() {
    for (let l = 0; l < LINKS.length; l++) {
      const [a, b] = LINKS[l], o = l * 3; rot(Q, a * 4, JA[o], JA[o + 1], JA[o + 2], A3); rot(Q, b * 4, JB[o], JB[o + 1], JB[o + 2], B3); const x = P[b * 3] + B3[0] - P[a * 3] - A3[0], y = P[b * 3 + 1] + B3[1] - P[a * 3 + 1] - A3[1], z = P[b * 3 + 2] + B3[2] - P[a * 3 + 2] - A3[2], e = Math.hypot(x, y, z); if (e < 1e-7) continue;
      const nx = x / e, ny = y / e, nz = z / e, ax = A3[0], ay = A3[1], az = A3[2], bx = B3[0], by = B3[1], bz = B3[2], k = e / (heavy(a, ax, ay, az, nx, ny, nz) + heavy(b, bx, by, bz, nx, ny, nz)); pull(a, ax, ay, az, nx * k, ny * k, nz * k); pull(b, bx, by, bz, -nx * k, -ny * k, -nz * k);
    }
  }
  /** Turns a and b against each other about the axis x, y, z (length = the angle that is too much). */
  function untwist(a, b, x, y, z, most) { const l = Math.hypot(x, y, z); if (l < 1e-6) return; const k = Math.min(1, most / l) / (ii[a] + ii[b]); turn(a, x * k * ii[a], y * k * ii[a], z * k * ii[a]); turn(b, -x * k * ii[b], -y * k * ii[b], -z * k * ii[b]); }
  function limits(most) {
    for (const L of LIM) {
      const a = L.a * 4, b = L.b * 4; turned(Q, a, L.a0, A3); turned(Q, b, L.a1, B3); let x = A3[1] * B3[2] - A3[2] * B3[1], y = A3[2] * B3[0] - A3[0] * B3[2], z = A3[0] * B3[1] - A3[1] * B3[0], s = Math.hypot(x, y, z), g = Math.atan2(s, A3[0] * B3[0] + A3[1] * B3[1] + A3[2] * B3[2]);
      if (g > L.most && s > 1e-6) { const k = (g - L.most) / s; untwist(L.a, L.b, x * k, y * k, z * k, most); }
      if (L.hinge) {
        turned(Q, a, L.a0, A3); turned(Q, a, L.u, U3); turned(Q, b, L.f, V3); g = Math.atan2((U3[1] * V3[2] - U3[2] * V3[1]) * A3[0] + (U3[2] * V3[0] - U3[0] * V3[2]) * A3[1] + (U3[0] * V3[1] - U3[1] * V3[0]) * A3[2], U3[0] * V3[0] + U3[1] * V3[1] + U3[2] * V3[2]); if (g < -PI / 2) g += 2 * PI;   // folded too far, not the wrong way
        const e = g < L.lo ? g - L.lo : g > L.hi ? g - L.hi : 0; if (e) untwist(L.a, L.b, A3[0] * e, A3[1] * e, A3[2] * e, most); continue;
      }
      turned(Q, a, L.a0, A3); turned(Q, b, L.a1, B3); x = A3[0] + B3[0]; y = A3[1] + B3[1]; z = A3[2] + B3[2]; s = Math.hypot(x, y, z); if (s < 0.4) continue; x /= s; y /= s; z /= s; turned(Q, a, L.t0, U3); turned(Q, b, L.t1, V3); let u = U3[0] * x + U3[1] * y + U3[2] * z, v = V3[0] * x + V3[1] * y + V3[2] * z;
      const ux = U3[0] - x * u, uy = U3[1] - y * u, uz = U3[2] - z * u, vx = V3[0] - x * v, vy = V3[1] - y * v, vz = V3[2] - z * v; if (Math.hypot(ux, uy, uz) < 0.25 || Math.hypot(vx, vy, vz) < 0.25) continue;
      g = Math.atan2((uy * vz - uz * vy) * x + (uz * vx - ux * vz) * y + (ux * vy - uy * vx) * z, ux * vx + uy * vy + uz * vz); const e = g > L.twist ? g - L.twist : g < -L.twist ? g + L.twist : 0; if (e) untwist(L.a, L.b, x * e, y * e, z * e, most);
    }
  }
  /** The ball at the end k (0, 1) of shape c: how far it stands in something, n = out of it. The part is moved out and rubs. */
  function out(i, rx, ry, rz, r, deep, nx, ny, nz, h, grip) {
    const cx = rx - nx * r, cy = ry - ny * r, cz = rz - nz * r, w = heavy(i, cx, cy, cz, nx, ny, nz), o = i * 3, into = -((P[o] - PP[o]) * nx + (P[o + 1] - PP[o + 1]) * ny + (P[o + 2] - PP[o + 2]) * nz) / h; if (into > me.bump) { me.bump = into; me.bumpAt.x = P[o] + cx; me.bumpAt.y = P[o + 1] + cy; me.bumpAt.z = P[o + 2] + cz; }
    const go = Math.min(deep, Math.max(into, 0) * h * 1.5 + D.bodyOut * h), k = go / w; pull(i, cx, cy, cz, nx * k, ny * k, nz * k); me.hits++; if (ny > 0.5) me.onFloor = true;
    // rubbing: the touching point goes back to where it was, as far as the pressure allows
    rot(Q, i * 4, cx, cy, cz, A3, -1); turned(QQ, i * 4, A3, B3); let x = P[o] + cx - PP[o] - B3[0], y = P[o + 1] + cy - PP[o + 1] - B3[1], z = P[o + 2] + cz - PP[o + 2] - B3[2]; const a = x * nx + y * ny + z * nz; x -= a * nx; y -= a * ny; z -= a * nz; const l = Math.hypot(x, y, z); if (l < 1e-7) return;
    const t = Math.min(l, grip * go) / l / heavy(i, cx, cy, cz, x / l, y / l, z / l); pull(i, cx, cy, cz, -x * t, -y * t, -z * t);
  }
  const NN = { x: 0, y: 0, z: 0 }, ball3 = { x: 0, y: 0, z: 0 }, overlap = new Float64Array(6 * K).fill(-1), mark = new Float64Array(N * 3).fill(1e9); let markT = 0;
  function boxOut(c, r, b) {   // like sphereVsBox (physics/collision.js), but from inside only through a side the chest is outside of
    const x = clamp(c.x, b.min.x, b.max.x), y = clamp(c.y, b.min.y, b.max.y), z = clamp(c.z, b.min.z, b.max.z), dx = c.x - x, dy = c.y - y, dz = c.z - z, l = dx * dx + dy * dy + dz * dz;
    if (l > 1e-12) { if (l >= r * r) return 0; const e = Math.sqrt(l); NN.x = dx / e; NN.y = dy / e; NN.z = dz / e; return r - e; }
    const m = CHEST * 3, X0 = P[m], Y0 = P[m + 1], Z0 = P[m + 2], free = X0 <= b.min.x || X0 >= b.max.x || Y0 <= b.min.y || Y0 >= b.max.y || Z0 <= b.min.z || Z0 >= b.max.z; let best = 1e9; const side = (ok, e, nx, ny, nz) => { if ((ok || !free) && e < best) { best = e; NN.x = nx; NN.y = ny; NN.z = nz; } };
    side(Y0 >= b.max.y, b.max.y - c.y, 0, 1, 0); side(X0 >= b.max.x, b.max.x - c.x, 1, 0, 0); side(X0 <= b.min.x, c.x - b.min.x, -1, 0, 0); side(Z0 >= b.max.z, b.max.z - c.z, 0, 0, 1); side(Z0 <= b.min.z, c.z - b.min.z, 0, 0, -1); if (b.min.y > 0.05) side(Y0 <= b.min.y, c.y - b.min.y, 0, -1, 0); return best + r;
  }
  function solids(floor, boxes, h) {
    for (let k = 0; k < K; k++) { const i = capOf[k], c = k * 8; for (let e = 0; e < 8; e += 4) {
      const r = capAt[c + e + 3]; rot(Q, i * 4, capAt[c + e], capAt[c + e + 1], capAt[c + e + 2], O); let y = P[i * 3 + 1] + O[1];
      if (floor !== null && y - r < floor) out(i, O[0], O[1], O[2], r, floor - y + r, 0, 1, 0, h, D.rub);
      for (const b of boxes) { ball3.x = P[i * 3] + O[0]; ball3.y = P[i * 3 + 1] + O[1]; ball3.z = P[i * 3 + 2] + O[2]; if (b.gone || ball3.x < b.min.x - r || ball3.x > b.max.x + r || ball3.y < b.min.y - r || ball3.y > b.max.y + r || ball3.z < b.min.z - r || ball3.z > b.max.z + r) continue; const g = boxOut(ball3, r, b); if (g > 0) out(i, O[0], O[1], O[2], r, g, NN.x, NN.y, NN.z, h, D.rub); }
    } }
  }
  /** Arms do not go through its own body. What overlapped when it went limp may stay so, but not deeper. */
  function ownBody(h) {
    let n = 0; for (const [i, l] of [[4, 0], [5, 0], [5, 1], [7, 0], [8, 0], [8, 1]]) {   // elbow side of the forearm, hand and its far end
      const f = (firstOf[i] + l) * 8, r = (capAt[f + 3] + capAt[f + 7]) * 0.4; rot(Q, i * 4, (capAt[f] + capAt[f + 4]) / 2, (capAt[f + 1] + capAt[f + 5]) / 2, (capAt[f + 2] + capAt[f + 6]) / 2, O); const cx = O[0], cy = O[1], cz = O[2];
      for (let k = 0; k < K; k++, n++) {
        const b = capOf[k]; if (b > HEAD) break; const x = P[i * 3] + cx - P[b * 3], y = P[i * 3 + 1] + cy - P[b * 3 + 1], z = P[i * 3 + 2] + cz - P[b * 3 + 2]; if (x * x + y * y + z * z > 0.16) { if (overlap[n] < 0) overlap[n] = 0; continue; }
        const c = k * 8; rot(Q, b * 4, x, y, z, A3, -1); const ex = capAt[c + 4] - capAt[c], ey = capAt[c + 5] - capAt[c + 1], ez = capAt[c + 6] - capAt[c + 2], t = clamp(((A3[0] - capAt[c]) * ex + (A3[1] - capAt[c + 1]) * ey + (A3[2] - capAt[c + 2]) * ez) / (ex * ex + ey * ey + ez * ez || 1e-9), 0, 1), qx = capAt[c] + ex * t, qy = capAt[c + 1] + ey * t, qz = capAt[c + 2] + ez * t, nx = A3[0] - qx, ny = A3[1] - qy, nz = A3[2] - qz, l = Math.hypot(nx, ny, nz) || 1e-6;
        const deep = r + capAt[c + 3] + (capAt[c + 7] - capAt[c + 3]) * t - l; if (overlap[n] < 0) overlap[n] = Math.max(0, deep); if (deep < overlap[n]) overlap[n] = Math.max(0, deep); const e = Math.min(deep - overlap[n], h * 2); if (e <= 0) continue;
        rot(Q, b * 4, nx / l, ny / l, nz / l, U3); rot(Q, b * 4, qx, qy, qz, V3); const vx = V3[0], vy = V3[1], vz = V3[2], ux = U3[0], uy = U3[1], uz = U3[2], w = e / (heavy(i, cx, cy, cz, ux, uy, uz) + heavy(b, vx, vy, vz, ux, uy, uz)); pull(i, cx, cy, cz, ux * w, uy * w, uz * w); pull(b, vx, vy, vz, -ux * w, -uy * w, -uz * w);
      }
    }
  }
  /** A point of part i (l = in its own frame) goes to x, y, z. share 0..1, most = m at most. Gives how far it was. */
  function bring(i, l, x, y, z, share = 1, most = 9) { rot(Q, i * 4, l.x, l.y, l.z, A3); const ax = A3[0], ay = A3[1], az = A3[2], dx = x - P[i * 3] - ax, dy = y - P[i * 3 + 1] - ay, dz = z - P[i * 3 + 2] - az, e = Math.hypot(dx, dy, dz); if (e < 1e-7) return e; const k = Math.min(share, most / e) / heavy(i, ax, ay, az, dx / e, dy / e, dz / e); pull(i, ax, ay, az, dx * k, dy * k, dz * k); return e; }
  const BQ = [0, 0, 0, 1];
  /** pins: a blade in the body. The spot stays on the blade's line and slides along it, slowly by its own weight, quickly when you pull. */
  function blades(h) {
    if (D.stabGrip) return sticks(h);
    for (const p of me.pins) {
      const H = p.H; if (p.off) continue; BQ[0] = H.q.x; BQ[1] = H.q.y; BQ[2] = H.q.z; BQ[3] = H.q.w; const u = rot(BQ, 0, 0, 1, 0, U3), ux = u[0], uy = u[1], uz = u[2], f = p.go, bx = p.from.x + (H.p.x - p.from.x) * f, by = p.from.y + (H.p.y - p.from.y) * f, bz = p.from.z + (H.p.z - p.from.z) * f; rot(Q, p.part * 4, p.l.x, p.l.y, p.l.z, A3);
      const x = P[p.part * 3] + A3[0] - bx, y = P[p.part * 3 + 1] + A3[1] - by, z = P[p.part * 3 + 2] + A3[2] - bz; let s = x * ux + y * uy + z * uz; if (p.entry > 0) { p.entry -= h; s = Math.min(s, p.hi - 0.01); }   // it is just going in: hardly held, and the body does not hop off the tip
      const go = ((H.p.x - p.from.x) * ux + (H.p.y - p.from.y) * uy + (H.p.z - p.from.z) * uz) / p.time, back = go < -D.bladeOut; if (go < 0.5) p.entry = 0; const sl = D.slide * (back ? 5 : 1) * h, hold = D.bladeGrip * all * im[p.part] * h * h * (back ? 0.08 : p.entry > 0 ? 0.25 : 1), to = p.s + clamp(s - p.s, -sl, sl), want = clamp(s + clamp(to - s, -hold, hold), p.lo, 9); p.s = want; if (want > p.hi) { p.off = true; continue; }
      bring(p.part, p.l, bx + ux * want, by + uy * want, bz + uz * want, 1, 14 * h); if (want + p.deep < p.hi + 0.05) bring(p.part, p.l2, bx + ux * (want + p.deep), by + uy * (want + p.deep), bz + uz * (want + p.deep), 0.3, 6 * h);
    }
  }
  /** v90: the blade slides through the body exactly as far as your hand moves along it (in and out, no push, no pull); otherwise it holds it. At the handle the fist pushes (not against the floor: there it only sinks in, or the body would be squeezed away). */
  const HV = { x: 0, y: 0, z: 0 };
  let eased = 0, easy = 1;   // a chop into a lying body presses softly (else the joints bend too far against the floor and spring back), and after it they go back slowly
  function sticks(h) {
    for (const p of me.pins) {
      const H = p.H; if (p.off) continue; BQ[0] = H.q.x; BQ[1] = H.q.y; BQ[2] = H.q.z; BQ[3] = H.q.w; const c = p.chop, o = rot(BQ, 0, 0, c ? c.up : 0, 0, U3), hx = H.p.x + o[0], hy = H.p.y + o[1], hz = H.p.z + o[2], u = rot(BQ, 0, 0, c ? 0 : 1, c ? -1 : 0, U3), ux = u[0], uy = u[1], uz = u[2], on = p.left > 1e-6, f = on ? Math.min(1, h / p.left) : 0, w = p.v, rv = p.rv; if (on) { w.x = (hx - p.at.x) * f / h; w.y = (hy - p.at.y) * f / h; w.z = (hz - p.at.z) * f / h; rv.x = p.ride.x * f / h; rv.y = p.ride.y * f / h; rv.z = p.ride.z * f / h; }   // between two pictures it moves on as it did: no stop and go
      const x0 = w.x * h, y0 = w.y * h, z0 = w.z * h, bx = p.at.x += x0, by = p.at.y += y0, bz = p.at.z += z0, R = p.ride, e = me.holds[0]; p.left -= h; rot(Q, p.part * 4, p.l.x, p.l.y, p.l.z, A3);
      const s = (P[p.part * 3] + A3[0] - bx) * ux + (P[p.part * 3 + 1] + A3[1] - by) * uy + (P[p.part * 3 + 2] + A3[2] - bz) * uz; HV.x = rv.x * h; HV.y = rv.y * h; HV.z = rv.z * h; R.x -= HV.x; R.y -= HV.y; R.z -= HV.z; if (e) { HV.x = e.vx * h; HV.y = e.vy * h; HV.z = e.vz * h; } else if (D.steadyFly) { const f = Math.min(Math.max(0, HV.x * ux + HV.y * uy + HV.z * uz), Math.max(0, p.s - p.lo)); HV.x -= ux * f; HV.y -= uy * f; HV.z -= uz * f; }   // v97: you fly at it: first the blade goes in, then it comes along. What the body does anyway: it goes with you, or with the other hand that holds it
      const go = (x0 - HV.x) * ux + (y0 - HV.y) * uy + (z0 - HV.z) * uz; HV.x /= h; HV.y /= h; HV.z /= h; p.way += Math.abs(go);
      const v = Math.abs(go) / h, fast = clamp((v - D.throughSlow) / (D.throughFull - D.throughSlow), 0, 1); let more = p.gain > 1 && !e && !me.onFloor ? 1 + (p.gain - 1) * fast : 1; if (D.flowOut) { if (go < 0 && more > 1) more = 1 + (Math.min(p.gain, D.flowOut) - 1) * fast; p.more = go < 0 ? Math.min(p.more ?? 1, D.flowOut) + (more - Math.min(p.more ?? 1, D.flowOut)) * (1 - Math.exp(-h / D.flowSoft)) : 1; if (go < 0) more = p.more; }   // v96: a long blade: the body slides further on it than your arm reaches; a still or slow hand moves it 1:1
      const lo = p.lo - (me.onFloor ? c ? 0.02 : 0.15 : 0), to = Math.max(lo, p.s - go * more), hold = D.stabGrip * all * im[p.part] * h * h, want = Math.max(lo, s + clamp(to - s, -hold, hold)); p.s = want; if (want > p.hi) { p.off = true; continue; }
      const both = e && D.firmShare, O = p.aside ||= [0, 0, 0, 0, 0, 0]; if (D.steadyIn && !c) { if (e) { O[0] = P[p.part * 3] + A3[0] - bx - ux * s; O[1] = P[p.part * 3 + 1] + A3[1] - by - uy * s; O[2] = P[p.part * 3 + 2] + A3[2] - bz - uz * s; rot(Q, p.part * 4, p.l2.x, p.l2.y, p.l2.z, B3); O[3] = P[p.part * 3] + B3[0] - bx - ux * (s + p.deep); O[4] = P[p.part * 3 + 1] + B3[1] - by - uy * (s + p.deep); O[5] = P[p.part * 3 + 2] + B3[2] - bz - uz * (s + p.deep); } else { const f = Math.exp(-h / D.steadyIn); for (let i = 0; i < 6; i++) O[i] *= f; } }
      const g = e ? 0 : 1; if (D.flowOut && !c) { p.leave = (p.leave || 0) + ((go < -1e-6 ? 1 : 0) - (p.leave || 0)) * (1 - Math.exp(-h / 0.05)); } const ease = D.flowOut && !c ? 1 - (1 - Math.max(D.flowLeast, Math.min(1, (p.hi - want) / D.flowEnd))) * p.leave : 1; bring(p.part, p.l, bx + ux * want + O[0] * g, by + uy * want + O[1] * g, bz + uz * want + O[2] * g, (both || 1) * ease, (both ? D.firmFast : c && me.onFloor ? c.press : 14) * h); if (c) { eased = c.ease; easy = c.slow; } if (want + p.deep < p.hi + 0.05 && !(c && me.onFloor)) bring(p.part, p.l2, bx + ux * (want + p.deep) + O[3] * g, by + uy * (want + p.deep) + O[4] * g, bz + uz * (want + p.deep) + O[5] * g, (both ? both * 0.3 : 0.3) * ease, (both ? D.firmFast : 6) * h);
    }
  }
  /** v90: a held body comes to rest quickly, seen from the hand (or blade) that holds it: your own flying does not brake it. */
  function calmed(h) {
    const e = me.holds[0], k = 1 - Math.exp(-(me.loose ? me.loose.jigRest : D.heldCalm) * h); if (e) { HV.x = e.vx; HV.y = e.vy; HV.z = e.vz; } else if (!D.stabGrip) HV.x = HV.y = HV.z = 0;   // on a blade: sticks has just worked it out
    for (let i = 0; i < N; i++) { const o = i * 3; V[o] += (HV.x - V[o]) * k; V[o + 1] += (HV.y - V[o + 1]) * k; V[o + 2] += (HV.z - V[o + 2]) * k; }
    if (D.firmTurn) { const t = Math.exp(-(me.loose ? me.loose.jigTurn : D.firmTurn) * h); for (let i = 0; i < N * 3; i++) W[i] *= t; }   // v96: it does not swing on like a pendulum
  }
  let odd = false;
  function tiny(h, g, floor, boxes) {
    const air = Math.exp(-D.air * h); if (me.fall) me.fall.hitsIn(h);
    for (let i = 0; i < N; i++) { const o = i * 3; for (let k = 0; k < 3; k++) PP[o + k] = P[o + k]; for (let k = 0; k < 4; k++) QQ[i * 4 + k] = Q[i * 4 + k]; V[o + 1] -= g * h; P[o] += V[o] * h; P[o + 1] += V[o + 1] * h; P[o + 2] += V[o + 2] * h; turn(i, W[o] * h, W[o + 1] * h, W[o + 2] * h); }
    if (me.fall) me.fall.tiny(h, !me.holds.length && !me.pins.length);
    limits(D.limitSpeed * h * (eased > 0 ? easy : 1)); eased -= h; if ((odd = !odd)) ownBody(h * 2);
    for (let n = 0; n < (me.holds.length ? D.heldRounds : 1); n++) { for (const e of me.holds) e.off = bring(e.part, e.l, e.at.x, e.at.y, e.at.z); joints(); }
    const g0 = me.holds.length === 1 && me.holds[0].q && me.holds[0]; if (g0) { const o = g0.part * 4, a = g0.q, s = a[0] * Q[o] + a[1] * Q[o + 1] + a[2] * Q[o + 2] + a[3] * Q[o + 3] < 0 ? -2 : 2, X0 = -Q[o], Y0 = -Q[o + 1], Z0 = -Q[o + 2], W0 = Q[o + 3], f = Math.min(1, 12 * h) * g0.turn * s; turn(g0.part, (a[3] * X0 + a[0] * W0 + a[1] * Z0 - a[2] * Y0) * f, (a[3] * Y0 - a[0] * Z0 + a[1] * W0 + a[2] * X0) * f, (a[3] * Z0 + a[0] * Y0 - a[1] * X0 + a[2] * W0) * f); }   // the held part turns a little with your hand
    if (me.pins.length) { blades(h); joints(); }
    for (const t of me.touch) for (let k = 0; k < K; k++) {   // an open hand pushes it
      const i = capOf[k], c = k * 8; if (Math.abs(P[i * 3] - t.x) + Math.abs(P[i * 3 + 2] - t.z) > 0.7) continue; rot(Q, i * 4, t.x - P[i * 3], t.y - P[i * 3 + 1], t.z - P[i * 3 + 2], A3, -1); const ex = capAt[c + 4] - capAt[c], ey = capAt[c + 5] - capAt[c + 1], ez = capAt[c + 6] - capAt[c + 2], f = clamp(((A3[0] - capAt[c]) * ex + (A3[1] - capAt[c + 1]) * ey + (A3[2] - capAt[c + 2]) * ez) / (ex * ex + ey * ey + ez * ez || 1e-9), 0, 1), qx = capAt[c] + ex * f, qy = capAt[c + 1] + ey * f, qz = capAt[c + 2] + ez * f, nx = qx - A3[0], ny = qy - A3[1], nz = qz - A3[2], l = Math.hypot(nx, ny, nz) || 1e-6, deep = Math.min(t.r + capAt[c + 3] + (capAt[c + 7] - capAt[c + 3]) * f - l, D.pokeSpeed * h); if (deep <= 0) continue;
      rot(Q, i * 4, qx, qy, qz, O); rot(Q, i * 4, nx / l, ny / l, nz / l, U3); const w = deep / heavy(i, O[0], O[1], O[2], U3[0], U3[1], U3[2]); pull(i, O[0], O[1], O[2], U3[0] * w, U3[1] * w, U3[2] * w);
    }
    me.onFloor = false; solids(floor, boxes, h);
    const lie = me.onFloor ? Math.exp(-D.lieCalm * h) : 1;
    let top = D.fastest; for (const p of me.pins) top = Math.min(top, D.bladeFling + Math.hypot(p.H.p.x - p.from.x, p.H.p.y - p.from.y, p.H.p.z - p.from.z) / p.time);   // on a blade: as quick as your hand and a good flick, whatever the tracking says
    for (let i = 0; i < N; i++) {
      const o = i * 3, a = i * 4; for (let k = 0; k < 3; k++) V[o + k] = (P[o + k] - PP[o + k]) / h * air; const l = Math.hypot(V[o], V[o + 1], V[o + 2]); if (l > top) for (let k = 0; k < 3; k++) V[o + k] *= top / l;
      const x = Q[a], y = Q[a + 1], z = Q[a + 2], w = Q[a + 3], X0 = -QQ[a], Y0 = -QQ[a + 1], Z0 = -QQ[a + 2], W0 = QQ[a + 3], s = (w * W0 - x * X0 - y * Y0 - z * Z0 < 0 ? -2 : 2) / h * air * lie; W[o] = (w * X0 + x * W0 + y * Z0 - z * Y0) * s; W[o + 1] = (w * Y0 - x * Z0 + y * W0 + z * X0) * s; W[o + 2] = (w * Z0 + x * Y0 - y * X0 + z * W0) * s; const t = Math.hypot(W[o], W[o + 1], W[o + 2]); if (t > D.spinTop) for (let k = 0; k < 3; k++) W[o + k] *= D.spinTop / t;
    }
    const held = me.holds.length + me.pins.length > 0; if (held && D.heldCalm) calmed(h); else if (me.fall) me.fall.calm(h);
    const soft = 1 - Math.exp(-(held && (me.loose ? me.loose.jigJoint : D.heldJoint) || me.fall?.B.live?.C.swayJoint || D.jointCalm) * h); for (const [a, b] of LINKS) for (let k = 0; k < 3; k++) { const e = (W[b * 3 + k] - W[a * 3 + k]) * soft / (ii[a] + ii[b]); W[a * 3 + k] += e * ii[a]; W[b * 3 + k] -= e * ii[b]; }
  }

  let under = null; const list = [], com = { x: 0, y: 0, z: 0 }, vel = { x: 0, y: 0, z: 0 };
  /** world = { floor, near(x, z, r) → boxes }. Hands (holds) move on evenly to where they will be at the end of this picture. */
  function step(dt, g, world, cheap = false) {
    if (!me.awake) { if (me.holds.length || me.pins.length || me.touch.length || list.some((b) => b.gone)) wake(); else return; }
    under = world.floor; const n = cheap ? D.steps >> 1 : D.steps, h = dt / n; middle(); list.length = 0; const reach = 0.75 + Math.hypot(vel.x, vel.z) * dt; for (const b of world.near(com.x, com.z, reach)) if (b.max.y > com.y - 1 - Math.abs(vel.y) * dt && b.min.y < com.y + 1 + Math.abs(vel.y) * dt) list.push(b);
    me.hits = 0; me.bump = 0; for (const e of me.holds) { const l = Math.max(e.left, h); e.vx = (e.to.x - e.at.x) / l; e.vy = (e.to.y - e.at.y) / l; e.vz = (e.to.z - e.at.z) / l; }
    for (let k = 0; k < n; k++) {
      for (const e of me.holds) { const f = e.left > 1e-6 ? Math.min(1, h / e.left) : 1; e.left -= h; e.at.x += (e.to.x - e.at.x) * f; e.at.y += (e.to.y - e.at.y) * f; e.at.z += (e.to.z - e.at.z) * f; } for (const p of me.pins) p.go = Math.min(1, p.go + h / Math.max(p.time, h)); tiny(h, g, world.floor, list);
    }
    middle(); see(); let far = 0; for (let i = 0; i < N * 3; i++) far = Math.max(far, Math.abs(P[i] - mark[i])); markT += dt; if (far > D.stillWay * (me.fall && me.fall.F.lies > 1 ? 4 : 1)) { mark.set(P); markT = 0; } me.still = markT;   // it has not left its place for a while: it lies, and sleeps
    if (me.onFloor && markT > D.stillTime && !me.holds.length && !me.pins.length && !me.touch.length) { me.awake = false; V.fill(0); W.fill(0); middle(); }
  }
  function middle() { com.x = com.y = com.z = vel.x = vel.y = vel.z = 0; for (let i = 0; i < N; i++) { const m = d.mass[i] / all; com.x += P[i * 3] * m; com.y += P[i * 3 + 1] * m; com.z += P[i * 3 + 2] * m; vel.x += V[i * 3] * m; vel.y += V[i * 3 + 1] * m; vel.z += V[i * 3 + 2] * m; } }
  /** What is seen: from the held part (or the chest) out, every part exactly on its joint. */
  function see(exact = false) {
    const e = me.holds[0], r = e ? e.part : CHEST; me.root = r; for (let k = 0; k < 3; k++) X[r * 3 + k] = P[r * 3 + k]; if (e && exact) { rot(Q, r * 4, e.l.x, e.l.y, e.l.z, R3); X[r * 3] = e.to.x - R3[0]; X[r * 3 + 1] = e.to.y - R3[1]; X[r * 3 + 2] = e.to.z - R3[2]; }
    chain(WAYS[r], JA, JB); shapes(); if (e || under === null) return; let low = 0; for (let k = 0; k < K; k++) low = Math.max(low, under + capAt[k * 8 + 3] - E[k * 6 + 1], under + capAt[k * 8 + 7] - E[k * 6 + 4]); if (low > 0) { for (let k = 0; k < N; k++) X[k * 3 + 1] += low; for (let k = 0; k < K; k++) { E[k * 6 + 1] += low; E[k * 6 + 4] += low; } }   // never drawn in the ground
  }
  function chain(way, ja, jb) { for (const [from, to, l, child] of way) { const a = child ? ja : jb, b = child ? jb : ja, o = l * 3; rot(Q, from * 4, a[o], a[o + 1], a[o + 2], A3); rot(Q, to * 4, b[o], b[o + 1], b[o + 2], B3); for (let k = 0; k < 3; k++) X[to * 3 + k] = X[from * 3 + k] + A3[k] - B3[k]; } }

  // --- from outside ---
  /** You were set somewhere else (respawn): it goes along as it is. */
  function shift(x, y, z) { for (const A of [P, X]) for (let k = 0; k < N; k++) { A[k * 3] += x; A[k * 3 + 1] += y; A[k * 3 + 2] += z; } mark[0] = 1e9; middle(); shapes(); }
  /** Everything gets this speed on top; part i (at a point) gets more of it and turns. */
  function push(x, y, z, i = -1, at = null, more = 0) {
    wake(); for (let k = 0; k < N; k++) { V[k * 3] += x; V[k * 3 + 1] += y; V[k * 3 + 2] += z; } if (i < 0) return; const m = Math.min(more * all * im[i] * 0.25, 2.5), jx = x * m, jy = y * m, jz = z * m, rx = at.x - P[i * 3], ry = at.y - P[i * 3 + 1], rz = at.z - P[i * 3 + 2], q = im[i] ? ii[i] / im[i] * 0.35 : 0;
    V[i * 3] += jx; V[i * 3 + 1] += jy; V[i * 3 + 2] += jz; W[i * 3] += clamp((ry * jz - rz * jy) * q, -14, 14); W[i * 3 + 1] += clamp((rz * jx - rx * jz) * q, -14, 14); W[i * 3 + 2] += clamp((rx * jy - ry * jx) * q, -14, 14);
  }
  /** v98: a yank: the arms (3..8) get only a part of it at first and trail behind, the rest of the body so much more that the whole still gets x, y, z; the hooked part i is pulled a little harder. */
  function yank(x, y, z, lag, i, at, more) {
    let arms = 0; for (let k = 3; k < 9; k++) arms += d.mass[k] / all; const rest = 1 + lag * arms / (1 - arms); wake(); for (let k = 0; k < N; k++) { const s = k > 2 && k < 9 ? 1 - lag : rest; V[k * 3] += x * s; V[k * 3 + 1] += y * s; V[k * 3 + 2] += z * s; }
    if (more && at) { const q = im[i] ? ii[i] / im[i] * 0.35 * more : 0, rx = at.x - P[i * 3], ry = at.y - P[i * 3 + 1], rz = at.z - P[i * 3 + 2]; W[i * 3] += clamp((ry * z - rz * y) * q, -2, 2); W[i * 3 + 1] += clamp((rz * x - rx * z) * q, -2, 2); W[i * 3 + 2] += clamp((rx * y - ry * x) * q, -2, 2); }
  }
  /** The whole body then moves with this speed; its limbs keep `keep` of their own swinging. */
  function fly(x, y, z, keep = 1) { wake(); middle(); for (let k = 0; k < N; k++) { V[k * 3] = x + (V[k * 3] - vel.x) * keep; V[k * 3 + 1] = y + (V[k * 3 + 1] - vel.y) * keep; V[k * 3 + 2] = z + (V[k * 3 + 2] - vel.z) * keep; } middle(); }
  function spin(x, y, z) { middle(); for (let k = 0; k < N; k++) { const a = P[k * 3] - com.x, b = P[k * 3 + 1] - com.y, c = P[k * 3 + 2] - com.z; W[k * 3] += x; W[k * 3 + 1] += y; W[k * 3 + 2] += z; V[k * 3] += y * c - z * b; V[k * 3 + 1] += z * a - x * c; V[k * 3 + 2] += x * b - y * a; } }

  /** First shape that a ball of radius r meets on the way p → p + d. false or true, then H = { s: how far (0..1), part, head }. */
  const H = { s: 2, part: 0, head: false, d: 0 };
  function hit(px, py, pz, dx, dy, dz, r) {
    H.s = 2; H.d = 9; closest(px, py, pz, dx, dy, dz, X[3], X[4], X[5], 0, 0, 0); if (C.d > 0.95 * size + r) return false;
    for (let k = 0; k < K; k++) { const o = k * 6, a = capAt[k * 8 + 3], b = capAt[k * 8 + 7]; closest(px, py, pz, dx, dy, dz, E[o], E[o + 1], E[o + 2], E[o + 3] - E[o], E[o + 4] - E[o + 1], E[o + 5] - E[o + 2]); const g = C.d - a - (b - a) * C.t; if (g < r && (C.s < H.s - 1e-3 || C.s < H.s + 1e-3 && g < H.d)) { H.s = C.s; H.d = g; H.part = capOf[k]; H.head = H.part === HEAD; } }
    return H.s < 2;
  }
  /** The spot of its skin nearest to a point: d = m away (below 0 = the point is inside), part, x y z = the spot, l = the same in the part's own frame, `in` m under the skin. */
  function spotAt(x, y, z, deep = 0, res = { l: { x: 0, y: 0, z: 0 } }) {
    res.d = 9; for (let k = 0; k < K; k++) { const o = k * 6, ex = E[o + 3] - E[o], ey = E[o + 4] - E[o + 1], ez = E[o + 5] - E[o + 2], t = clamp(((x - E[o]) * ex + (y - E[o + 1]) * ey + (z - E[o + 2]) * ez) / (ex * ex + ey * ey + ez * ez || 1e-9), 0, 1), cx = E[o] + ex * t, cy = E[o + 1] + ey * t, cz = E[o + 2] + ez * t, r = capAt[k * 8 + 3] + (capAt[k * 8 + 7] - capAt[k * 8 + 3]) * t, l = Math.hypot(x - cx, y - cy, z - cz), g = l - r; if (g >= res.d) continue; const f = l > 1e-5 ? (r - deep) / l : 0; res.d = g; res.part = capOf[k]; res.x = cx + (x - cx) * f; res.y = cy + (y - cy) * f; res.z = cz + (z - cz) * f; res.nx = l > 1e-5 ? (x - cx) / l : 0; res.ny = l > 1e-5 ? (y - cy) / l : 1; res.nz = l > 1e-5 ? (z - cz) / l : 0; }
    local(res.part, res.x, res.y, res.z, res.l); return res;
  }
  function local(i, x, y, z, res) { rot(Q, i * 4, x - X[i * 3], y - X[i * 3 + 1], z - X[i * 3 + 2], R3, -1); res.x = R3[0]; res.y = R3[1]; res.z = R3[2]; return res; }
  /** A point of part i as it is on the skin before any bone moves it (model units): where the stains of folk.js are painted. */
  function bindOf(i, l, res = {}) { const r = me.limp ? rel : rel0, o = (i === HIPS ? rig.B : d.bone[i]) * 12, x = l.x / size - r[o + 3], y = l.y / size - r[o + 7], z = l.z / size - r[o + 11], n = r[o] ** 2 + r[o + 4] ** 2 + r[o + 8] ** 2; res.x = (r[o] * x + r[o + 4] * y + r[o + 8] * z) / n; res.y = (r[o + 1] * x + r[o + 5] * y + r[o + 9] * z) / n; res.z = (r[o + 2] * x + r[o + 6] * y + r[o + 10] * z) / n; return res; }
  function world(i, l, res) { rot(Q, i * 4, l.x, l.y, l.z, R3); res.x = X[i * 3] + R3[0]; res.y = X[i * 3 + 1] + R3[1]; res.z = X[i * 3 + 2] + R3[2]; return res; }

  // --- getting up: every joint turns back from how it lies to how it stands, so nothing stretches and nothing jumps ---
  // how deep the lowest shape hangs under the point it stands on
  let floorOf = 0; stand({ x: 0, y: 0, z: 0, yaw: 0 }, { row: rig.idle }); for (let i = 0; i < K; i++) floorOf = Math.max(floorOf, capAt[i * 8 + 3] - E[i * 6 + 1], capAt[i * 8 + 7] - E[i * 6 + 4]);
  const Q0 = new Float64Array(36), QT = new Float64Array(36), from = [0, 0, 0], goal = [0, 0, 0], ra = [0, 0, 0, 0], rb = [0, 0, 0, 0], rc = [0, 0, 0, 0]; let rise0 = null, rest = 0;
  /** at = where it will stand { x, y, z, yaw }, lift = how high its first standing pose is drawn. */
  function startRise(at, lift) {
    see(); Q0.set(Q); for (let k = 0; k < 3; k++) from[k] = X[CHEST * 3 + k]; JA1.set(JA); JB1.set(JB); rel1.set(rel); fq1.set(fq); const s = Math.sin(at.yaw), c = Math.cos(at.yaw), y = [0, Math.sin(at.yaw / 2), 0, Math.cos(at.yaw / 2)]; for (let i = 0; i < N; i++) mul(y, 0, iq, i * 4, QT, i * 4);
    const p = ip.subarray(3, 6); goal[0] = at.x + (p[0] * c + p[2] * s) * size; goal[1] = at.y + lift + p[1] * size; goal[2] = at.z + (p[2] * c - p[0] * s) * size; rise0 = at; rest = lift - floorOf; me.awake = false; me.holds.length = me.pins.length = 0; foot.x = at.x; foot.y = at.y; foot.z = at.z;
  }
  function rise(k) {
    const s = k * k * (3 - 2 * k), m = CHEST; if (!me.up) mix(Q0, m * 4, QT, m * 4, s, Q, m * 4); for (let i = 0; i < 24; i++) { JA[i] = JA1[i] + (JA0[i] - JA1[i]) * s; JB[i] = JB1[i] + (JB0[i] - JB1[i]) * s; } for (let i = 0; i < rel.length; i++) rel[i] = rel1[i] + (rel0[i] - rel1[i]) * s; for (let i = 0; i < d.follow.length * 2; i++) mix(fq1, i * 4, fq0, i * 4, s, fq, i * 4);
    if (me.up) me.fall.rise(k, goal[1] - rise0.y - ip[4] * size); else for (const [a, b] of WAYS[CHEST]) { mul(Q0, a * 4, Q0, b * 4, ra, 0, -1); mul(QT, a * 4, QT, b * 4, rb, 0, -1); mix(ra, 0, rb, 0, s, rc, 0); mul(Q, a * 4, rc, 0, Q, b * 4); }
    if (!me.up) for (let i = 0; i < 3; i++) X[3 + i] = from[i] + (goal[i] - from[i]) * s; chain(WAYS[CHEST], JA, JB); shapes(); let low = 0; for (let i = 0; i < K; i++) low = Math.max(low, rise0.y + capAt[i * 8 + 3] - E[i * 6 + 1], rise0.y + capAt[i * 8 + 7] - E[i * 6 + 4]); low = Math.max(0, low - Math.max(0, -rest) * s); if (low > 0) { for (let i = 0; i < N; i++) X[i * 3 + 1] += low; shapes(); } P.set(X);
  }

  /** The bones as the graphics chip wants them: two equal rows of 3 × 4 numbers per bone, seen from (ox, oy, oz), model units. */
  function draw(out, ox, oy, oz) {
    const row = B1 * 12, t = [0, 0, 0, 1], F = d.follow;
    for (let b = 0; b < B1; b++) {
      const n = F.findIndex((e) => e.bone === b), o = b * 12; let q = Q, i = of[b], x = X[i * 3], y = X[i * 3 + 1], z = X[i * 3 + 2];
      if (n >= 0) { const e = F[n], l = LINKS.findIndex((v) => v[1] === e.b) * 3; mul(Q, e.a * 4, fq, n * 8, ra, 0); mul(Q, e.b * 4, fq, n * 8 + 4, rb, 0); mix(ra, 0, rb, 0, e.k, t, 0); rot(Q, e.b * 4, JB[l], JB[l + 1], JB[l + 2], B3); x = X[e.b * 3] + B3[0]; y = X[e.b * 3 + 1] + B3[1]; z = X[e.b * 3 + 2] + B3[2]; q = t; i = 0; }
      for (let k = 0; k < 4; k++) { rot(q, i * 4, rel[o + k], rel[o + 4 + k], rel[o + 8 + k], R3); const s = k === 3 ? 1 : 0; out[o + k] = out[row + o + k] = R3[0] + (s ? (x - ox) / size : 0); out[o + 4 + k] = out[row + o + 4 + k] = R3[1] + (s ? (y - oy) / size : 0); out[o + 8 + k] = out[row + o + 8 + k] = R3[2] + (s ? (z - oz) / size : 0); }
    }
    return out;
  }
  /** v91: it falls, lies and gets up like in the video (fall.js). */
  function lively() { me.fall ||= createFall(me, { P, Q, V, W, X, iq, ip, JA0, JB0, LINKS, size, mass: d.mass, all, elbow: d.elbow, untwist, spinPart: turn }); return me.fall; }
  return Object.assign(me, { lively, up: false, shift, stand, goLimp, wake, step, see, push, yank, fly, spin, hit, H, spotAt, local, world, bindOf, startRise, rise, draw, com, vel, middle, bones: B1, real: P });
}
