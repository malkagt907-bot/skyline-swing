// The slingshot you really pull (PURE, no three.js; switch slingPull): one hand holds the fork, the other takes the pouch, pulls back and lets go.
// Which hand does what: carry.js. How the ball flies: combat.js. Numbers: CONFIG.featureValues.slingPull.
import { qRot, qMul, qAxis } from './combat.js';

export const FORK = { x: 0, y: 0.142, z: 0.004 };       // m, weapon frame: the middle between the two tips
export const POUCH = { x: 0, y: 0.124, z: 0.122 };      // the pouch when nobody pulls
const REST = Math.hypot(POUCH.y - FORK.y, POUCH.z - FORK.z), AHEAD = { x: 0, y: 0, z: -1 }, clamp = (a, lo, hi) => Math.max(lo, Math.min(hi, a));

/** by = the hand that pulls (-1 = nobody), p = the pouch, f = the middle of the fork, d = from pouch to fork (all world), s = m stretched, u = 0 … 1 of the longest pull. */
export const createBand = () => ({ by: -1, key: 'gripDown', p: { x: 0, y: 0, z: 0 }, f: { x: 0, y: 0, z: 0 }, d: { x: 0, y: 0, z: -1 }, s: 0, u: 0, start: -1, said: 0, wait: 0, free: 9, off: { x: 0, y: 0, z: 0 }, lead: null });

const put = (out, p, r) => { out.x = p.x + r.x; out.y = p.y + r.y; out.z = p.z + r.z; };
/** Pulled: the pouch goes with the hand at b, but never further than the band is long. */
export function pullTo(B, b, C) {
  const x = B.f.x - b.x, y = B.f.y - b.y, z = B.f.z - b.z, l = Math.hypot(x, y, z); if (l > 1e-4) { B.d.x = x / l; B.d.y = y / l; B.d.z = z / l; }
  const far = clamp(l - C.slingHand, 0.02, REST + C.slingMax); B.p.x = B.f.x - B.d.x * far; B.p.y = B.f.y - B.d.y * far; B.p.z = B.f.z - B.d.z * far;
  B.s = Math.max(0, far - REST); B.u = B.s / C.slingMax; if (B.start < 0) B.start = B.s;
}
/** Every picture: p, q = the weapon, b = the pulling hand or null. Gives how much the band creaks now (0 = not). */
export function stepBand(B, p, q, b, dt, C) {
  put(B.f, p, qRot(q, FORK)); B.free += dt; B.wait -= dt;
  if (b) {
    pullTo(B, b, C); if (B.s < B.said - C.slingCreak) B.said = B.s; if (B.s > B.said + C.slingCreak && B.wait <= 0) { B.said = B.s; B.wait = 0.09; return B.u; } return 0;
  }
  const k = Math.exp(-C.slingCalm * B.free) * Math.cos(C.slingSwing * B.free), o = B.off; B.s = B.u = 0; put(B.p, p, qRot(q, { x: POUCH.x + o.x * k, y: POUCH.y + o.y * k, z: POUCH.z + o.z * k })); return 0;
}
/** Let go: the band jumps back to its place. q = the weapon's turn, p its place. */
export function loose(B, p, q) { const l = qRot({ x: -q.x, y: -q.y, z: -q.z, w: q.w }, { x: B.p.x - p.x, y: B.p.y - p.y, z: B.p.z - p.z }); B.off.x = l.x - POUCH.x; B.off.y = l.y - POUCH.y; B.off.z = l.z - POUCH.z; B.by = -1; B.free = 0; B.start = -1; B.said = 0; B.s = B.u = 0; B.lead = null; }
/** What a shot from here is worth, or null: too short a pull. */
export function shotOf(B, W, C) {
  if (B.s < C.slingMin || B.s - Math.min(B.start, C.slingMin) < C.slingMin / 2) return null;
  const speed = C.slingSlow + (C.slingFast - C.slingSlow) * B.u, k = speed / W.speed; return { speed, dmg: W.dmg * k, push: W.push * (0.4 + 0.6 * k), draw: B.u };
}
/** The fork turns so that it faces away from the pull (a wrist is never exactly straight). a = the holding hand, b = the pulling hand. Changes nothing for a slack band. */
export function facing(q, a, b, C) {
  let t = q; const w = qRot(q, AHEAD);
  for (let k = 0; k < 3; k++) {
    const f = qRot(t, FORK), x = a.x + f.x - b.x, y = a.y + f.y - b.y, z = a.z + f.z - b.z, l = Math.hypot(x, y, z); if (l < 0.05) return q;
    const d = { x: x / l, y: y / l, z: z / l }, ang = Math.acos(clamp(w.x * d.x + w.y * d.y + w.z * d.z, -1, 1)), to = Math.min(ang, C.slingTurn) * clamp((l - REST) / C.slingLine, 0, 1); if (ang < 1e-4) return q;
    const n = { x: w.y * d.z - w.z * d.y, y: w.z * d.x - w.x * d.z, z: w.x * d.y - w.y * d.x }, m = Math.hypot(n.x, n.y, n.z); if (m < 1e-5) return q; t = qMul(qAxis(n.x / m, n.y / m, n.z / m, to), q);
  }
  return t;
}
