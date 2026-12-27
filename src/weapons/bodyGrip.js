// v91: a hand that holds or touches a monkey lies ON its skin (PURE, no three.js), as in the user's video: palm to the body, fingers closed round the outside.
// It measures against the drawn skin (the points of the model), not against the rough shapes, so also a shirt or fur is outside the hand.
// Hand space as in render/handSculpt.js: wrist at 0, fingers -Y, thumb +Z, palm -X (the right hand is the mirror image: side = -1). Values: CONFIG.featureValues.folkPalm.
import { FINGERS, handD } from '../render/handSculpt.js';
import { WALL_POINT, fingerPoints } from '../render/handAnim.js';

const NAMES = ['index', 'middle', 'pinky', 'thumb'], rotBack = (q, x, y, z) => { const a = -q.x, b = -q.y, c = -q.z, u = 2 * (b * z - c * y), v = 2 * (c * x - a * z), t = 2 * (a * y - b * x); return [x + q.w * u + b * t - c * v, y + q.w * v + c * u - a * t, z + q.w * t + a * v - b * u]; };
export const rotBy = (q, x, y, z) => rotBack({ x: -q.x, y: -q.y, z: -q.z, w: q.w }, x, y, z);

/** What the drawn hand holds: 'body' (a monkey), the kind of weapon, or null. busy = the hand is taken (also by a monkey!), so the monkey is asked first. */
export const heldKind = (monkey, weapon, busy) => (monkey ? 'body' : busy ? weapon || 'melee' : null);
/** The points of the drawn skin within `far` m of a spot, in the world. skin = n.skin, body = doll.js. list = only these points are asked (from the last call), fresh list = null. */
export function skinNear(skin, body, p, far, list = null, fine = 0.007) {
  const seen = new Set();   // one point per 7 mm is enough
  const s = body.size, m = body.draw(skin.bones ||= new Float32Array(body.bones * 24), p.x, p.y, p.z), { pos, bone, wei } = skin, pts = [], ids = [], f2 = far * far, count = list ? list.length : pos.length / 3;
  for (let i = 0; i < count; i++) {
    const v = list ? list[i] : i, a = pos[v * 3], b = pos[v * 3 + 1], c = pos[v * 3 + 2]; let x = 0, y = 0, z = 0, w = 0;
    for (let k = v * 4; k < v * 4 + 4; k++) { const W = wei[k]; if (W < 2) continue; const o = bone[k] * 12; w += W; x += W * (m[o] * a + m[o + 1] * b + m[o + 2] * c + m[o + 3]); y += W * (m[o + 4] * a + m[o + 5] * b + m[o + 6] * c + m[o + 7]); z += W * (m[o + 8] * a + m[o + 9] * b + m[o + 10] * c + m[o + 11]); }
    x *= s / w; y *= s / w; z *= s / w; if (x * x + y * y + z * z >= f2) continue; ids.push(v); const key = Math.round(x / fine) * 73856093 ^ Math.round(y / fine) * 19349663 ^ Math.round(z / fine) * 83492791; if (seen.has(key)) continue; seen.add(key); pts.push(x + p.x, y + p.y, z + p.z);
  }
  return { pts, ids };
}

/** The hand's palm pad lies at the spot; q = the hand's turn in the world, k = its size. Gives the points in hand space (left hand). */
export function toHand(pts, spot, q, side, k) {
  const out = new Float32Array(pts.length); for (let i = 0; i < pts.length; i += 3) { const r = rotBack(q, pts[i] - spot.x, pts[i + 1] - spot.y, pts[i + 2] - spot.z); out[i] = r[0] * side / k + WALL_POINT[0]; out[i + 1] = r[1] / k + WALL_POINT[1]; out[i + 2] = r[2] / k + WALL_POINT[2]; } return out;
}

/** How far (hand sizes) the body has to go away from the palm so that the skin only touches it: below 0 = it can come nearer. */
export function palmLift(pts, C) {
  const all = pts; pts = []; for (let i = 0; i < all.length; i += 3) if (all[i + 1] < 0.08 && all[i + 1] > -0.14 && Math.abs(all[i + 2] - 0.01) < 0.075) pts.push(all[i], all[i + 1], all[i + 2]); if (!pts.length) return 0;
  const deep = (lift) => { let d = 9; for (let i = 0; i < pts.length; i += 3) d = Math.min(d, handD(pts[i] - lift, pts[i + 1], pts[i + 2], true)); return d; };
  let lo = -C.palmReach, hi = C.palmReach; if (deep(lo) > -C.palmPress) return lo; for (let k = 0; k < 12; k++) { const m = (lo + hi) / 2; if (deep(m) < -C.palmPress) lo = m; else hi = m; } return hi;
}

const gap = (pts, lift, a, b, r) => { const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], l = x * x + y * y + z * z; let d = 9; for (let i = 0; i < pts.length; i += 3) { const px = pts[i] - lift - a[0], py = pts[i + 1] - a[1], pz = pts[i + 2] - a[2], t = Math.min(1, Math.max(0, (px * x + py * y + pz * z) / l)); d = Math.min(d, Math.hypot(px - x * t, py - y * t, pz - z * t)); } return d - r; };
/** Every finger closes until it lies on the skin: first the whole finger, then what is still free. fist = the 12 angles of a closed hand. Gives 12 angles. */
export function wrap(pts, lift, fist, C, out = new Float32Array(12), first = 0, last = 3) {
  const N = C.wrapSteps;
  for (let f = first; f <= last; f++) {
    const F = FINGERS[NAMES[f]], full = fist.slice(f * 3, f * 3 + 3), ang = [0, 0, 0], r = (j) => (F.r[0] + (F.r[1] - F.r[0]) * (j + 1) / 3);
    const near = []; for (let i = 0; i < pts.length; i += 3) if (Math.hypot(pts[i] - lift - F.base[0], pts[i + 1] - F.base[1], pts[i + 2] - F.base[2]) < F.total + 0.03) near.push(pts[i], pts[i + 1], pts[i + 2]);
    const hits = (from) => { const p = fingerPoints(NAMES[f], ang); for (let j = from; j < 3; j++) if (gap(near, lift, p[j], p[j + 1], r(j)) < -C.fingerPress) return j; return -1; };
    let open = 0; for (let o = 0; o <= N && hits(0) >= 0; o++) { open = -C.wrapBack * o / N; ang[0] = open; ang[1] = ang[2] = open * 0.2; }   // a bulge under the fingers: they bend back first
    for (let j = 0; j < 3; j++) for (let s = 0; s < N; s++) {   // joint j and all behind it close together until one of them touches
      const was = ang.slice(); let free = false; for (let k = j; k < 3; k++) if (ang[k] < full[k] * C.wrapMost) { ang[k] = Math.min(full[k] * C.wrapMost, ang[k] + full[k] / N); free = true; } if (!free) break;
      if (hits(j) >= 0) { for (let k = j; k < 3; k++) ang[k] = was[k]; break; }
    }
    for (let j = 0; j < 3; j++) out[f * 3 + j] = ang[j];
  }
  return out;
}

/** How deep the skin is inside the drawn hand, in m (0 = nowhere): the palm and every finger. For the tests. */
export function inside(pts, lift, curls, k) {
  let palm = 0; for (let i = 0; i < pts.length; i += 3) palm = Math.max(palm, -handD(pts[i] - lift, pts[i + 1], pts[i + 2], true)); let finger = 0;
  for (let f = 0; f < 4; f++) { const F = FINGERS[NAMES[f]], p = fingerPoints(NAMES[f], [curls[f * 3], curls[f * 3 + 1], curls[f * 3 + 2]]); for (let j = 0; j < 3; j++) finger = Math.max(finger, -gap(pts, lift, p[j], p[j + 1], F.r[0] + (F.r[1] - F.r[0]) * (j + 1) / 3)); }
  return { palm: palm * k, finger: finger * k };
}

/** An open hand that only touches: how far it has to be drawn outside so that palm and fingertips stay on the skin. spots = points of the hand from its middle (world). */
export function keepOut(bodies, npcs, at, spots, r, most, out) {
  out.x = out.y = out.z = 0; const s = keepOut.s ||= { l: { x: 0, y: 0, z: 0 } };
  for (const n of npcs) { if (!n.body || n.state === 'gone' || Math.hypot(n.p.x - at.x, n.p.y - at.y, n.p.z - at.z) > 1.2) continue; const b = bodies.place(n); for (let k = 0; k < 2; k++) for (const p of spots) { b.spotAt(at.x + p.x + out.x, at.y + p.y + out.y, at.z + p.z + out.z, 0, s); if (s.d < r) { const e = r - s.d; out.x += s.nx * e; out.y += s.ny * e; out.z += s.nz * e; } } }
  const l = Math.hypot(out.x, out.y, out.z); if (l > most) { const k = Math.max(0, 2 - l / most); out.x *= k * most / l; out.y *= k * most / l; out.z *= k * most / l; } return out;
}
