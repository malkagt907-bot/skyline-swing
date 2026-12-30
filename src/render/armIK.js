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

// Which way the elbow bends. One fixed direction for every arm (out, down, back) is wrong twice: where the arm lies along it
// (hand up in front of your face, arm hanging back) the elbow flipped to the other side in one picture. So the bend is given
// for one arm (REACH: forward and out, elbow BEND: down, out, back) and turned with the arm the shortest way. The only arm
// left without an answer points straight away from REACH: back, up and in, behind your own neck.
const REACH = [0.59, -0.15], BEND = [0.43, -0.78];        // out, up; forward follows (unit, at a right angle)
const RZ = Math.sqrt(1 - REACH[0] ** 2 - REACH[1] ** 2), BZ = -(REACH[0] * BEND[0] + REACH[1] * BEND[1]) / RZ;
const BL = Math.hypot(BEND[0], BEND[1], BZ);
/** Unit direction the elbow bends to (at a right angle to the arm). sx = 1 left arm (+x is out), -1 right. */
export function elbowDir(S, W, sx, out) {
  let x = (W.x - S.x) * sx, y = W.y - S.y, z = W.z - S.z;
  const l = Math.hypot(x, y, z);
  if (l < EPS) { x = 0; y = -1; z = 0; } else { x /= l; y /= l; z /= l; }
  const bx = BEND[0] / BL, by = BEND[1] / BL, bz = BZ / BL;
  const k = (bx * x + by * y + bz * z) / Math.max(1e-4, 1 + REACH[0] * x + REACH[1] * y + RZ * z);
  out.x = (bx - k * (REACH[0] + x)) * sx; out.y = by - k * (REACH[1] + y); out.z = bz - k * (RZ + z);
  return out;
}

/** How far the forearm rolls with the hand. raw = roll of the hand against the elbow (rad, any whole turn), k = the share the
 *  forearm takes (0 = the wrist is bent so far that there is no clear roll). Half of raw means something else just before and
 *  just after half a turn, so the cuff spun round in one picture there: the roll keeps counting (t.at) up to MOST, and if it
 *  must start again from the other side, it goes there in a few pictures (t.gap). t = { at, gap, out } per arm. */
const MOST = Math.PI + 0.9;
export function rollWith(t, raw, k, dt) {
  const turn = 2 * Math.PI;
  let at = raw - turn * Math.round((raw - (k > 0.02 ? t.at : 0)) / turn);
  if (Math.abs(at) > MOST) at -= turn * Math.sign(at);
  t.gap *= Math.exp(-dt * 9);
  if (Math.abs(at - t.at) > Math.PI) t.gap += (t.at - at) * k;
  t.at = at; t.out = at * k + t.gap;
  return t.out;
}

/** Where the body faces (yaw, rad): where you look. Looking (nearly) straight down or up the look has no direction, and just past it
 *  it points backwards (the body spun half round): there the top of your head tells it. fwd, up = the head's own axes (world, unit). */
export function bodyYaw(fwd, up) {
  const t = Math.min(1, Math.max(0, (Math.abs(fwd.y) - 0.8) / 0.18)), k = -Math.sign(fwd.y) * t * t * (3 - 2 * t);
  const x = fwd.x * (1 - Math.abs(k)) + up.x * k, z = fwd.z * (1 - Math.abs(k)) + up.z * k;
  return Math.abs(x) + Math.abs(z) > 1e-4 ? Math.atan2(x, z) : null;
}

/** Smooth yaw follow (radians), shortest way round. k = 0..1 per frame. */
export function followYaw(current, target, k) {
  let d = target - current;
  d = Math.atan2(Math.sin(d), Math.cos(d));
  return current + d * k;
}
