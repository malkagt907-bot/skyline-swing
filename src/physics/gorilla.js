// Gorilla Tag hand locomotion (PURE, no Three.js). A port of the algorithm in Another Axiom's
// open-source GorillaLocomotion Player.cs (MIT), adapted to our world (ground plane + boxes).
// Runs once per RENDERED frame, like the original Update().
//
// Per frame:
//  1. Each hand's target = where the controller really is (clamped to maxArmLength from the head).
//  2. First sweep: move each hand sphere from where it was last frame (its anchor) to the target,
//     plus a tiny extra downward bit (2·g·dt²) so a hand resting on the floor keeps touching it.
//     If it hits something: stop the body (velocity = 0) and the body has to move by
//     (anchor − target) if the hand was already touching, or (contact − target) on a new touch.
//     That is the push: the hand stays put in the world and the body moves the opposite way.
//  3. Two touching hands → average their moves; otherwise add them. Then sweep the head so the
//     move can't push you into a wall, and apply it.
//  4. Final sweep from anchor to the new target: on a hit the hand stays on the surface,
//     otherwise it follows the controller.
//  5. Velocity history: average body velocity over the last few frames. While a hand touches and
//     that average is above pushMinSpeed, body velocity = average × pushMultiplier (capped).
//     Let go → you keep it (jump / run). Below pushMinSpeed you just hold still.
//  6. A hand stretched further than unStickDistance from where it's stuck lets go.

import { v3, set, copy, add, sub, scale, addScaled, dot, len } from './vec.js';
import { sphereCast } from './collision.js';

export function createGorillaState(frames) {
  return { hist: Array.from({ length: Math.max(1, frames) }, () => v3()), idx: 0, avg: v3(), lastPos: null };
}

const _hit = { t: 0, normal: v3(), center: v3() };
const _dir = v3(), _m = v3(), _rem = v3(), _end = v3(), _head = v3(), _off = v3();
const _fix = v3();
const _target = [v3(), v3()], _contrib = [v3(), v3()], _hitN = [v3(), v3()], _cur = v3(), _mv = v3();

/** Sweep a sphere from `from` to `to`. On a hit, writes the resting center (pushed out to the full
 *  radius, plus a sliver of slide along the surface) into out and returns true. */
function castTo(world, from, to, r, cfg, out, outNormal) {
  sub(_m, to, from);
  const d = len(_m);
  if (d < 1e-9) return false;
  scale(_dir, _m, 1 / d);
  if (!sphereCast(world, from, _dir, d, r * cfg.handCastPrecision, _hit)) return false;
  // Push out to the full radius (the cast used a slightly smaller one) → next frame a hand moving
  // exactly along the surface doesn't scrape it.
  addScaled(out, _hit.center, _hit.normal, r * (1 - cfg.handCastPrecision));
  // Slide: a small part of the leftover move continues along the surface (0 = glue, 1 = ice).
  sub(_rem, to, out);
  addScaled(_rem, _rem, _hit.normal, -dot(_rem, _hit.normal));
  addScaled(out, out, _rem, cfg.handSlip);
  copy(outNormal, _hit.normal);
  return true;
}

/**
 * One frame of Gorilla hand movement. hands[i]: connected, gripPos (rig-local), contact, anchor
 * (world), normal, justHit, hitSpeed, fresh. headLocal is rig-local. Returns # touching hands.
 */
export function gorillaHands(rig, hands, headLocal, world, cfg, g, dt) {
  if (dt <= 0) return 0;
  const r = cfg.handRadius;
  add(_head, rig.position, headLocal);
  let touching = 0;

  // 1+2) targets and first sweep
  for (let i = 0; i < hands.length; i++) {
    const h = hands[i], T = _target[i];
    h.justHit = false;
    set(_contrib[i], 0, 0, 0);
    h.wasContact = h.contact;
    if (!h.connected) { h.contact = false; h.fresh = true; continue; }
    add(T, rig.position, h.gripPos);
    sub(_off, T, _head);                                   // arm length limit around the head
    const arm = len(_off);
    if (arm > cfg.maxArmLength) addScaled(T, _head, _off, cfg.maxArmLength / arm);
    if (h.fresh) { copy(h.anchor, T); h.contact = false; h.fresh = false; h.wasContact = false; continue; }
    // Glitch guard: a hand that jumps further than this in one frame is a tracking error.
    sub(_m, T, h.anchor);
    if (len(_m) > cfg.handTeleportDistance) { copy(h.anchor, T); h.contact = false; h.wasContact = false; continue; }

    set(_end, T.x, T.y - 2 * -cfg.gravity * dt * dt, T.z); // tiny downward bit (keeps floor contact)
    h.contact = castTo(world, h.anchor, _end, r, cfg, _cur, _hitN[i]);
    if (h.contact) {
      sub(_contrib[i], h.wasContact ? h.anchor : _cur, T);
      if (!h.wasContact) {
        copy(h.normal, _hitN[i]);
        sub(_mv, T, h.anchor);
        h.justHit = true;
        h.hitSpeed = Math.max(0, -dot(_mv, h.normal) / dt - dot(rig.velocity, h.normal));
      }
      set(rig.velocity, 0, 0, 0);                          // touching stops the body
    }
  }

  // 3) combine, head sweep, apply
  const both = (hands[0].contact || hands[0].wasContact) && (hands[1].contact || hands[1].wasContact);
  add(_mv, _contrib[0], _contrib[1]);
  if (both) scale(_mv, _mv, 0.5);
  // Better wall grip than the original: the small "pop out of the surface" fix on a NEW touch is a
  // position correction, not a push, so it is kept out of the velocity history below. Otherwise
  // gently reaching a wall bumps you away from it and you can't catch on.
  set(_fix, 0, 0, 0);
  let grabbedWall = false;
  for (let i = 0; i < hands.length; i++) {
    if (!hands[i].contact || hands[i].wasContact) continue;
    add(_fix, _fix, _contrib[i]);
    if (Math.abs(hands[i].normal.y) < 0.5) grabbedWall = true;
  }
  if (both) scale(_fix, _fix, 0.5);
  if (len(_mv) > 1e-9) {
    add(_end, _head, _mv);
    if (castTo(world, _head, _end, cfg.headRadius, cfg, _cur, _off)) sub(_mv, _cur, _head);
    add(rig.position, rig.position, _mv);
  }

  // 4) final sweep: hand rests on the surface or follows the controller
  for (let i = 0; i < hands.length; i++) {
    const h = hands[i];
    if (!h.connected) continue;
    const T = _target[i];
    add(T, T, _mv);                                         // body moved, so did the real hand
    if (castTo(world, h.anchor, T, r, cfg, _cur, _hitN[i])) { copy(h.anchor, _cur); copy(h.normal, _hitN[i]); }
    else copy(h.anchor, T);
    if (h.contact) touching++;
  }

  // 5) velocity history → push velocity while touching
  if (!g.lastPos) g.lastPos = v3(rig.position.x, rig.position.y, rig.position.z);
  else if (cfg.catchSurfaces) {
    add(g.lastPos, g.lastPos, _fix);
    // Grabbing a wall catches you: forget the fall/approach speed (floors keep it, so running
    // momentum through hand taps still works like Gorilla Tag).
    if (grabbedWall) { for (const v of g.hist) set(v, 0, 0, 0); copy(g.lastPos, rig.position); }
  }
  sub(_cur, rig.position, g.lastPos); scale(_cur, _cur, 1 / dt);
  copy(g.lastPos, rig.position);
  g.idx = (g.idx + 1) % g.hist.length;
  copy(g.hist[g.idx], _cur);
  set(g.avg, 0, 0, 0);
  for (const v of g.hist) add(g.avg, g.avg, v);
  scale(g.avg, g.avg, 1 / g.hist.length);
  if (touching > 0) {
    const s = len(g.avg);
    if (s > cfg.pushMinSpeed) {
      const k = Math.min(s * cfg.pushMultiplier, cfg.maxPushSpeed) / s;
      scale(rig.velocity, g.avg, k);
    }
  }

  // 6) unstick a hand stretched too far from where it's stuck
  for (let i = 0; i < hands.length; i++) {
    const h = hands[i];
    if (!h.contact) continue;
    add(_end, rig.position, h.gripPos);
    sub(_m, _end, h.anchor);
    if (len(_m) > cfg.unStickDistance) { copy(h.anchor, _end); h.contact = false; }
  }
  return touching;
}

/** Forget velocity history (call on respawn so you don't inherit a fake speed). */
export function resetGorillaState(g) {
  for (const v of g.hist) set(v, 0, 0, 0);
  set(g.avg, 0, 0, 0);
  g.lastPos = null;
}
