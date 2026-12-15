// Two-bone arm IK (shoulder → elbow → wrist) for the player model. PURE: plain {x,y,z}, no Three.js,
// no allocation (writes into `out`). Tested in tests/armIK.test.js.
//
// The wrist always lands exactly on the target (your real hand). If the target is farther than the
// arm can reach, the arm stretches (out.stretch > 1, Gorilla-style long arms) up to maxStretch; past
// that the wrist still goes to the target and the arm just points at it.

const EPS = 1e-6;

/**
 * @param S shoulder, W wrist target, pole = direction the elbow should point (e.g. down/out/back)
 * @param L1 upper arm length, L2 forearm length
 * @param out { elbow:{x,y,z}, stretch }  (elbow written in the same space as S/W)
 */
export function solveArm(S, W, L1, L2, pole, maxStretch, out) {
  let dx = W.x - S.x, dy = W.y - S.y, dz = W.z - S.z;
  let d = Math.hypot(dx, dy, dz);
  if (d < EPS) { dx = 0; dy = -1; dz = 0; d = EPS; }
  const ux = dx / d, uy = dy / d, uz = dz / d;           // shoulder → wrist unit
  // pole component perpendicular to the shoulder→wrist line = bend direction
  const pd = pole.x * ux + pole.y * uy + pole.z * uz;
  let bx = pole.x - pd * ux, by = pole.y - pd * uy, bz = pole.z - pd * uz;
  let bl = Math.hypot(bx, by, bz);
  if (bl < EPS) {                                          // pole along the arm: pick any perpendicular
    bx = -uy; by = ux; bz = 0; bl = Math.hypot(bx, by, bz);
    if (bl < EPS) { bx = 1; by = 0; bz = 0; bl = 1; }
  }
  bx /= bl; by /= bl; bz /= bl;

  let stretch = 1;
  const reach = L1 + L2;
  if (d >= reach) stretch = Math.min(maxStretch, d / reach);
  const l1 = L1 * stretch, l2 = L2 * stretch;
  // distance along the line (a) and sideways (h) of the elbow, law of cosines; clamp for too-close targets
  const dc = Math.max(Math.abs(l1 - l2) + 1e-4, Math.min(d, l1 + l2));
  const a = (l1 * l1 - l2 * l2 + dc * dc) / (2 * dc);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  out.elbow.x = S.x + ux * a + bx * h;
  out.elbow.y = S.y + uy * a + by * h;
  out.elbow.z = S.z + uz * a + bz * h;
  out.stretch = stretch;
  return out;
}

/** Smooth yaw follow (radians), shortest way round. k = 0..1 per frame. */
export function followYaw(current, target, k) {
  let d = target - current;
  d = Math.atan2(Math.sin(d), Math.cos(d));
  return current + d * k;
}
