// Gorilla-style hand locomotion + body physics (PURE, no Three.js).
//
// How it works (brief §4):
//  • Each hand is a small sphere at the controller grip. The world is solid.
//  • When a hand touches a surface it "plants": its contact point (anchor) stays fixed in the
//    world, and the RIG is moved so the real hand lines up with the anchor again. Push your hand
//    down → the body goes up. Sweep it backward → the body goes forward. You push the world.
//  • While planted, rig velocity = −(hand velocity relative to rig) × pushMultiplier, so when the
//    hand leaves the surface you keep that momentum (that's the jump / run).
//  • A planted hand lets go when it moves away from the surface (it only pushes, never pulls),
//    or when it gets stretched too far from its anchor.
//  • A hand that appears deep inside geometry (tracking glitch) is ignored, never a launch.
//  • Grip < 1 lets the planted point slide along the surface (ice / glass later).
//  • Gravity + air drag + soft speed limit every step; head & feet spheres keep the body out of
//    geometry by sliding along it (velocity into the surface is removed, the rest is kept).

import { v3, set, copy, add, sub, scale, addScaled, dot, len, clampLen } from './vec.js';
import { sphereVsWorld } from './collision.js';

export function createHandContact() {
  return { contact: false, anchor: v3(), normal: v3(0, 1, 0), justHit: false, hitSpeed: 0 };
}

/** Integrate gravity, drag and position. Call first in each physics step. */
export function integrateBody(rig, cfg, dt) {
  const v = rig.velocity;
  v.y += cfg.gravity * dt;
  const speed = len(v);
  let k = cfg.airDrag;
  if (speed > cfg.maxSpeed) k += cfg.overspeedDrag * (speed - cfg.maxSpeed) / cfg.maxSpeed;
  const f = Math.max(0, 1 - k * dt);
  scale(v, v, f);
  if (rig.grounded && !rig.webPull) {
    const g = Math.max(0, 1 - cfg.groundFriction * dt);
    v.x *= g; v.z *= g;
  }
  addScaled(rig.position, rig.position, v, dt);
}

const _H = v3(), _delta = v3(), _tan = v3(), _corr = v3(), _vel = v3(), _n = v3(), _tmp = v3();

/**
 * Apply both hands. hands[i] needs: connected, gripPos (rig-local), tracker.velocity (rig-local),
 * and the contact fields from createHandContact(). Moves rig.position, may set rig.velocity.
 * Returns number of planted hands.
 */
export function applyHands(rig, hands, world, cfg, handRadius) {
  set(_corr, 0, 0, 0); set(_vel, 0, 0, 0);
  let nCorr = 0, nPlanted = 0;

  for (const h of hands) {
    h.justHit = false;
    if (!h.connected) { h.contact = false; continue; }
    add(_H, rig.position, h.gripPos);

    if (h.contact) {
      sub(_delta, _H, h.anchor);
      const dn = dot(_delta, h.normal);
      if (dn > 0 || len(_delta) > cfg.maxHandStretch) {
        h.contact = false;               // lifted off (or over-stretched): let go, keep momentum
      } else {
        const grip = h.normal.y > 0.7 ? cfg.groundGrip : cfg.wallGrip;
        addScaled(_tan, _delta, h.normal, -dn);          // tangential part of hand motion
        addScaled(h.anchor, h.anchor, _tan, 1 - grip);   // slippery surfaces let the anchor slide
        sub(_tmp, h.anchor, _H);                         // move the rig so hand returns to anchor
        add(_corr, _corr, _tmp); nCorr++;
        sub(_vel, _vel, h.tracker.velocity); nPlanted++;
        continue;
      }
    }

    // Not planted: does the hand sphere touch anything?
    const depth = sphereVsWorld(world, _H, handRadius, _n);
    // Deeper than maxHandDepth = tracking glitch or hand already inside geometry: ignore it,
    // never convert it into a big push.
    if (depth > 0 && depth <= cfg.maxHandDepth) {
      h.contact = true;
      copy(h.normal, _n);
      addScaled(h.anchor, _H, _n, depth);                 // surface point for the hand center
      addScaled(_corr, _corr, _n, depth); nCorr++;
      h.justHit = true;
      // impact speed = how fast hand+body were moving into the surface
      h.hitSpeed = Math.max(0, -dot(rig.velocity, _n) - dot(h.tracker.velocity, _n));
      // body stops moving into the surface the hand hit
      const vn = dot(rig.velocity, _n);
      if (vn < 0) addScaled(rig.velocity, rig.velocity, _n, -vn);
    }
  }

  if (nCorr > 0) addScaled(rig.position, rig.position, _corr, 1 / nCorr);
  if (nPlanted > 0) {
    scale(_vel, _vel, 1 / nPlanted);
    // Like Gorilla Tag: below a small speed the hand just holds you in place (no creep / slide).
    if (len(_vel) < cfg.pushMinSpeed) set(rig.velocity, 0, 0, 0);
    else { scale(_vel, _vel, cfg.pushMultiplier); clampLen(rig.velocity, _vel, cfg.maxPushSpeed); }
  }
  return nPlanted;
}

/**
 * Keep head and feet out of the world. headLocal = head position relative to rig (rig-local).
 * Sets rig.grounded when the feet rest on an upward-facing surface.
 */
const _c = v3();
export function collideBody(rig, headLocal, world, cfg) {
  rig.grounded = false;
  const spheres = [
    [cfg.feetRadius, headLocal.x, cfg.feetRadius, headLocal.z],
    [cfg.headRadius, headLocal.x, Math.max(headLocal.y, cfg.feetRadius * 2), headLocal.z],
  ];
  for (const [r, ox, oy, oz] of spheres) {
    for (let iter = 0; iter < 3; iter++) {
      set(_c, rig.position.x + ox, rig.position.y + oy, rig.position.z + oz);
      const depth = sphereVsWorld(world, _c, r, _n);
      if (depth <= 0) break;
      addScaled(rig.position, rig.position, _n, depth);
      const vn = dot(rig.velocity, _n);
      if (vn < 0) addScaled(rig.velocity, rig.velocity, _n, -vn);   // slide, don't stick
      if (_n.y > 0.7) rig.grounded = true;
    }
  }
  // Small tolerance so standing still on the floor counts as grounded every step.
  if (!rig.grounded && world.groundY != null && rig.position.y - world.groundY < 0.002 && rig.velocity.y <= 0) rig.grounded = true;
}
