// Body physics (PURE, no Three.js): gravity, drag, soft speed limit, head/feet collision.
// The Gorilla hand movement itself lives in gorilla.js.

import { v3, set, copy, add, sub, scale, addScaled, dot, len, clampLen } from './vec.js';
import { bodyOverlap } from './skin.js';

export function createHandContact() {
  return { contact: false, wasContact: false, fresh: true, anchor: v3(), normal: v3(0, 1, 0), justHit: false, hitSpeed: 0,
    holdGrip: false, grabbing: false, wasGrabbing: false };
}

/** Strength of the extra air resistance above maxSpeed, chosen so a straight fall tops out at
 *  cfg.terminalVelocity (drag = gravity there). Older configs without it: cfg.overspeedDrag. */
export function overspeedDrag(cfg) {
  const vt = cfg.terminalVelocity;
  if (!(vt > cfg.maxSpeed)) return cfg.overspeedDrag || 0;
  return Math.max(0, (-cfg.gravity / vt - cfg.airDrag) * cfg.maxSpeed / (vt - cfg.maxSpeed));
}

/** Integrate gravity, drag and position. Call first in each physics step. */
export function integrateBody(rig, cfg, dt) {
  const v = rig.velocity;
  v.y += cfg.gravity * dt;   // one constant gravity, every step, in every situation
  const speed = len(v), od = overspeedDrag(cfg);
  // v26: the soft speed limit is maxSpeed on the ground (Gorilla running, unchanged) but airMaxSpeed
  // in the air (swings / launches were braked hard above 16 m/s: "slowing you down at the edge")
  const air = !rig.grounded && cfg.airMaxSpeed > cfg.maxSpeed, th = air ? cfg.airMaxSpeed : cfg.maxSpeed;
  let k = cfg.airDrag, ext = speed > th ? od * (speed - th) / th : 0;
  // ...but falling still tops out at terminalVelocity: downward speed keeps the old limit
  if (air && -v.y > cfg.maxSpeed) ext = Math.max(ext, od * (-v.y - cfg.maxSpeed) / cfg.maxSpeed);
  k += ext;
  const f = Math.max(0, 1 - k * dt);
  scale(v, v, f);
  if (rig.grounded && !rig.webPull && !rig.slick) {   // slick: on a slide of the lobby (v111, city/lobby/ride.js)
    const g = Math.max(0, 1 - cfg.groundFriction * (rig.glide > 0 ? cfg.floorPullGlide : 1) * dt);   // v86 groundPull: you slide on after a haul along the floor
    v.x *= g; v.z *= g;
  }
  if (rig.glide > 0) rig.glide -= dt;
  addScaled(rig.position, rig.position, v, dt);
}

/**
 * Keep head and feet out of the world. headLocal = head position relative to rig (rig-local).
 * Sets rig.grounded when the feet rest on an upward-facing surface.
 */
const _c = v3(), _n = v3();
export function collideBody(rig, headLocal, world, cfg) {
  rig.grounded = false;
  rig.wallHit = false;   // body pressed against a wall this step (probes/tests read it)
  const spheres = [
    [cfg.feetRadius, headLocal.x, cfg.feetRadius, headLocal.z],
    [cfg.headRadius, headLocal.x, Math.max(headLocal.y, cfg.feetRadius * 2), headLocal.z],
  ];
  for (const [r, ox, oy, oz] of spheres) {
    for (let iter = 0; iter < 3; iter++) {
      set(_c, rig.position.x + ox, rig.position.y + oy, rig.position.z + oz);
      const depth = bodyOverlap(world, _c, r, _n);
      if (depth <= 0) break;
      addScaled(rig.position, rig.position, _n, depth);
      const vn = dot(rig.velocity, _n);
      if (vn < 0) addScaled(rig.velocity, rig.velocity, _n, -vn);   // slide, don't stick
      if (_n.y > 0.7) rig.grounded = true; else rig.wallHit = true;
    }
  }
  // Small tolerance so standing still on the floor counts as grounded every step.
  if (!rig.grounded && world.groundY != null && rig.position.y - world.groundY < 0.002 && rig.velocity.y <= 0) rig.grounded = true;
}
