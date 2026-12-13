// Ground protection for rope2 swings (PURE) — v28. Replaces the legacy rope auto-shortening
// (swingMinHeight / autoShortenSpeed): the rope never changes length by itself.
//
// SKIM: only while a TIGHT web holds you from ABOVE and you are falling toward the ground below
// (a downward ray), your fall is slowed so your feet stop at groundClearance: it holds you up
// against gravity and brakes the fall by at most skimMaxDecel on top. The vertical speed taken out is turned into speed along your swing (horizontal),
// so you skim along the street with your momentum instead of hitting it. Speed is only redirected,
// never added. No web / a slack web / a web below you: normal gravity and landing (Gorilla).

import { v3, set } from './vec.js';
import { raycast } from './collision.js';

const _o = v3(), _down = v3(0, -1, 0), _hit = { point: v3(), normal: v3(), t: 0, boxIndex: -1 };

/** Height of the ground under the feet at `p` (rig position), searched up to `range` below. */
export function groundBelow(world, p, range) {
  set(_o, p.x, p.y + 0.05, p.z);
  const hit = raycast(world.grid, _o, _down, range + 0.05, world.groundY, _hit);
  return hit ? p.y + 0.05 - hit.t : -Infinity;
}

/** One physics step of the skim. `holdingFromAbove` = a taut web whose pivot is above the chest. */
export function groundSkim(rig, world, cfg, dt, holdingFromAbove) {
  rig.skimming = false;
  const v = rig.velocity, was = rig.skimA || 0;
  // not braking this step: the brake eases off (it is not gone at once, so a skim that pauses for a
  // step at the bottom picks up again where it was)
  rig.skimA = Math.max(0, was - cfg.skimRamp * dt);
  if (!holdingFromAbove || rig.grounded || rig.onWall) { rig.skimA = 0; return; }
  if (!(v.y < 0) || !(cfg.groundClearance > 0)) return;
  // look as far down as a fall this fast needs to stop gently (planned at skimPlan × skimMaxDecel,
  // leaving room for the brake to build up)
  const range = Math.max(cfg.skimRange, v.y * v.y / (2 * cfg.skimPlan * cfg.skimMaxDecel) + cfg.groundClearance + 0.5);
  const gy = groundBelow(world, rig.position, range);
  if (!Number.isFinite(gy)) return;
  const h = rig.position.y - gy;                      // feet above the ground
  if (h > range) return;
  const room = Math.max(0.05, h - cfg.groundClearance);
  const need = v.y * v.y / (2 * room);                // braking that stops the fall at the clearance
  // (at the clearance height it always holds you against gravity: skimming along the street)
  if (need < cfg.skimMinDecel && h > cfg.groundClearance + cfg.skimBand) return;
  // the skim holds you up against gravity, plus slows the fall by at most skimMaxDecel
  // the brake builds up at most skimRamp per second (no sudden push)
  const a = Math.min(Math.min(need, cfg.skimMaxDecel) - cfg.gravity, was + cfg.skimRamp * dt);
  rig.skimA = a;
  const vy0 = v.y, vy1 = Math.min(0, vy0 + a * dt);
  const hx = v.x, hz = v.z, hs = Math.hypot(hx, hz);
  v.y = vy1;
  rig.skimming = true;
  if (hs > 0.3) {   // the fall's speed goes on along the swing — never faster than the brake (rest is lost)
    const hs1 = Math.min(Math.sqrt(hs * hs + vy0 * vy0 - vy1 * vy1), hs + Math.max(0, a) * dt);
    v.x = hx * hs1 / hs; v.z = hz * hs1 / hs;
  }
}
