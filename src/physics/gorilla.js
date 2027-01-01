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
//
// Our additions (all switchable in config.js):
//  - Grip-hold (wall stick): holding Grip (with no web on that hand) while the hand touches or is
//    within gripReach of a surface GRABS it. A grabbed hand stays locked to that spot even when you
//    pull it away from the surface, so you can hang from walls/ledges and pull yourself in.
//  - Wall catch: touching a wall cancels your falling / into-the-wall speed so you catch on, but
//    upward speed is kept, so Gorilla-style climbing flings still carry you up the wall.

import { v3, set, copy, add, sub, scale, addScaled, dot, len } from './vec.js';
import { isWall, onFace, wallStroke, wallTouch, wallOff, wallFree } from './wallHand.js';
import { bodyCast, handCast, handOverlap } from './skin.js';   // where the world has its real shapes (the big city) a hand meets those, else the boxes as ever

export function createGorillaState(frames) {
  return { hist: Array.from({ length: Math.max(1, frames) }, () => v3()), idx: 0, avg: v3(), lastPos: null };
}

const _hit = { t: 0, normal: v3(), center: v3() };
const _dir = v3(), _m = v3(), _rem = v3(), _end = v3(), _head = v3(), _off = v3();
const _fix = v3(), _wallN = v3(), _step = v3();
const _target = [v3(), v3()], _contrib = [v3(), v3()], _hitN = [v3(), v3()], _cur = v3(), _mv = v3();

/** Sweep a sphere from `from` to `to`. On a hit, writes the resting center (pushed out to the full
 *  radius, plus a sliver of slide along the surface) into out and returns true. */
function castTo(world, from, to, r, cfg, out, outNormal, slip, cast = handCast) {
  sub(_m, to, from);
  const d = len(_m);
  if (d < 1e-9) return false;
  scale(_dir, _m, 1 / d);
  if (!cast(world, from, _dir, d, r * cfg.handCastPrecision, _hit)) return false;
  // Push out to the full radius (the cast used a slightly smaller one) → next frame a hand moving
  // exactly along the surface doesn't scrape it.
  addScaled(out, _hit.center, _hit.normal, r * (1 - cfg.handCastPrecision));
  // Slide: a small part of the leftover move continues along the surface (0 = glue, 1 = ice).
  sub(_rem, to, out);
  addScaled(_rem, _rem, _hit.normal, -dot(_rem, _hit.normal));
  addScaled(out, out, _rem, slip);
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
  // Fast (swinging/falling): hands brush past walls instead of catching on them, so a hand touching
  // a building at swing speed never stops you dead. The body still slides along walls. Grip grabs.
  // Same while a web is carrying you (zipping / swinging on a tight web): your hands slide up the wall
  // with you instead of stopping you dead against it.
  const sp = len(rig.velocity);
  const fast = rig.webPulling || (cfg.handGhostSpeed > 0 && (sp > cfg.handGhostSpeed || (rig.webPull && sp > cfg.webHandGhostSpeed)));

  // v114 wallHands: not while webs carry you from one to the next (the swing beside walls is approved as it is), but always for a hand that holds a wall already
  const calm = cfg.wallPress > 0 && (rig.webFree !== false || hands.some((h) => h.wall && h.contact));
  // 1+2) targets and first sweep
  for (let i = 0; i < hands.length; i++) {
    const h = hands[i], T = _target[i];
    h.justHit = false; h.idle = false;      // idle: still touches, but does not push (drawn back, or going up a wall)
    set(_contrib[i], 0, 0, 0);
    h.wasContact = h.contact;
    if (!h.connected) { h.contact = false; h.fresh = true; continue; }
    if (h.gripWas) { sub(_off, h.gripPos, h.gripWas); h.gripStep = len(_off); copy(_step, _off); h.pace = (h.pace || 0) * 0.5 + h.gripStep / dt * 0.5; } else { h.gripWas = v3(); h.gripStep = 0; set(_step, 0, 0, 0); }
    copy(h.gripWas, h.gripPos);
    add(T, rig.position, h.gripPos);
    sub(_off, T, _head);                                   // arm length limit around the head
    const arm = len(_off);
    if (arm > cfg.maxArmLength) addScaled(T, _head, _off, cfg.maxArmLength / arm);
    if (h.fresh) { copy(h.anchor, T); h.contact = false; h.fresh = false; h.wasContact = false; continue; }
    let quick = false; h.skim = null;
    if ((fast || (!h.wasContact && !h.grabbing && sp > cfg.wallStrokeFrom)) && calm && !rig.webPull && !rig.webPulling && !h.holdGrip) {   // v114: out of a swing into a wall run
      set(_rem, _head.x, T.y, _head.z); sub(_off, T, _rem); _off.y = 0; const d = len(_off), was = !!h.stroke; h.stroke = false;
      if (d > 0.1 && handCast(world, _rem, scale(_dir, _off, 1 / d), d, r, _hit) && isWall(_hit.normal)) { const N = _hit.normal; h.skim = { nx: N.x, ny: N.y, nz: N.z, plane: dot(_hit.center, N) }; if (!wallStroke(rig.velocity, _hit.normal, _step, dt, cfg)) quick = h.pace > cfg.wallStill && dot(rig.velocity, _hit.normal) > -cfg.wallAside; else { h.stroke = quick = true; if (!was) { h.justHit = true; h.hitSpeed = 3; copy(h.normal, _hit.normal); } } }
    }
    if ((fast || quick) && !h.holdGrip && !h.grabbing) { copy(h.anchor, T); h.contact = false; h.wasContact = false; h.ghost = true; continue; }
    h.ghost = false;
    // Glitch guard: a hand that jumps further than this in one frame is a tracking error.
    sub(_m, T, h.anchor);
    if (len(_m) > cfg.handTeleportDistance) { copy(h.anchor, T); h.contact = false; h.wasContact = false; h.grabbing = false; continue; }

    // Grip-hold: an already grabbed hand stays exactly where it grabbed (pushing AND pulling).
    h.wasGrabbing = h.grabbing;
    if (h.grabbing && h.holdGrip) {
      h.contact = true;
      sub(_contrib[i], h.anchor, T);
      set(rig.velocity, 0, 0, 0);
      continue;
    }
    h.grabbing = false;
    if (h.off && !h.holdGrip && wallFree(h, T, h.anchor, cfg)) { copy(h.anchor, T); h.contact = false; h.wasContact = false; continue; }   // v114: on its way back to reach on

    let inside = false;
    if (calm && !h.wasContact) {   // v114: a hand that is inside a wall already (you slid against it with your arms out) takes hold of its face
      set(_rem, _head.x, h.anchor.y, _head.z); sub(_off, h.anchor, _rem); _off.y = 0; const d = len(_off);
      if (d > 0.1 && handCast(world, _rem, scale(_dir, _off, 1 / d), d, r * 0.9, _hit) && isWall(_hit.normal) && d - _hit.t > 0.01 && -dot(_step, _hit.normal) > cfg.wallTake * dt) { copy(h.anchor, _hit.center); addScaled(h.anchor, h.anchor, _hit.normal, 0.02); inside = true; }
    }
    set(_end, T.x, T.y - 2 * -cfg.gravity * dt * dt, T.z); // tiny downward bit (keeps floor contact)
    // Sticky surfaces: a hand already touching stays on until it moves surfaceStick off the surface
    // (in VR there is no real wall, so without this a hand drifting 1 cm back loses its grip).
    if (h.wasContact && cfg.surfaceStick > 0) addScaled(_end, _end, h.normal, -cfg.surfaceStick);
    // GT: the first sweep always uses the one-hand slip (0.001 = practically glued).
    h.contact = castTo(world, h.anchor, _end, r, cfg, _cur, _hitN[i], cfg.handSlipOneHand);
    if (h.contact && calm && !h.holdGrip && !h.wasContact) {
      // v114: reaching up under a ledge, or brushing the side of a pillar while you run along a wall: the hand slips past, it neither pushes you down nor stops you
      const N = _hitN[i], along = dot(rig.velocity, N) < -cfg.wallBrush; let past = N.y < -0.5;
      if (!past && along && isWall(N)) { const f = cfg.wallPillar / (Math.hypot(h.gripPos.x - headLocal.x, h.gripPos.z - headLocal.z) || 1), x = (headLocal.x - h.gripPos.x) * f, z = (headLocal.z - h.gripPos.z) * f; set(_rem, h.anchor.x + x, h.anchor.y, h.anchor.z + z); past = !handCast(world, _rem, scale(_step, N, -1), 0.45, r, _hit); }
      if (past) { wallOff(h, N, _cur, T); copy(h.anchor, T); h.contact = false; continue; }
    }
    if (h.contact && inside && !isWall(_hitN[i])) { copy(h.anchor, T); h.contact = false; continue; }      // it came out at something that is no wall: that would push you by the whole depth
    if (h.contact) {
      sub(_contrib[i], h.wasContact ? h.anchor : _cur, T);
      // A hand held on only by surfaceStick (moving away from the surface) never pulls you toward
      // it: only pushing and sliding count. Pulling toward a wall is what Grip-hold is for.
      const pull = dot(_contrib[i], h.normal);
      if (h.wasContact && pull < 0) { addScaled(_contrib[i], _contrib[i], h.normal, -pull); h.idle = true; }
      if (calm && !h.holdGrip && isWall(_hitN[i])) {   // v114 wallHands: pressing holds, a shove jumps, drawing back lets go
        if (inside) { const k = dot(_contrib[i], _hitN[i]); scale(_contrib[i], _hitN[i], k); add(h.anchor, T, _contrib[i]); copy(_cur, h.anchor); set(_step, 0, 0, 0); }      // it takes hold where it is: no push at all
        copy(_rem, h.wasContact ? h.anchor : _cur);
        if (wallTouch(h, _contrib[i], _hitN[i], _step, dt, cfg, !h.wasContact || !h.wall, rig.webFree !== false)) { wallOff(h, _hitN[i], _rem, T); set(_contrib[i], 0, 0, 0); copy(h.anchor, T); h.contact = false; continue; }
      } else {
        if (h.wall && h.wasContact) { const k = Math.min(h.wall.held, Math.max(0, dot(_contrib[i], h.normal))); addScaled(_contrib[i], _contrib[i], h.normal, -k); addScaled(h.anchor, h.anchor, h.normal, -k); }      // from a wall onto a round edge: what was only pressed is no push now either
        h.wall = null;
      }
      // v111 handCalm: a hand that could not move your body (your head or body was held up) must not save that up and pull it all at
      // once when the way is free. It slips along instead: it never moves you further than it moved itself (and you moved) in this frame.
      if (h.wasContact && cfg.handSaveUp > 0) {
        const most = h.gripStep + sp * dt + cfg.handSaveUp, now = len(_contrib[i]);
        if (now > most) { scale(_contrib[i], _contrib[i], most / now); add(h.anchor, T, _contrib[i]); }
      }
      if (!h.wasContact) {
        copy(h.normal, _hitN[i]);
        sub(_mv, T, h.anchor);
        h.justHit = true; h.entry = sp;
        h.hitSpeed = Math.max(0, -dot(_mv, h.normal) / dt - dot(rig.velocity, h.normal));
      }
      set(rig.velocity, 0, 0, 0);                          // touching stops the body
    } else if (h.holdGrip && cfg.gripReach > 0) {
      // Grip pressed near a surface (not touching yet): reach out and grab it.
      const d = handOverlap(world, T, r + cfg.gripReach, _hitN[i]);
      if (d > 0) {
        addScaled(h.anchor, T, _hitN[i], Math.max(0, d - cfg.gripReach));
        h.contact = true;
        copy(h.normal, _hitN[i]);
        h.justHit = true; h.hitSpeed = 0;
        sub(_contrib[i], h.anchor, T);
        set(rig.velocity, 0, 0, 0);
      }
    }
    if (h.contact && h.holdGrip) h.grabbing = true;
  }

  // 3) combine, head sweep, apply
  const both = (hands[0].contact || hands[0].wasContact) && (hands[1].contact || hands[1].wasContact);
  add(_mv, _contrib[0], _contrib[1]);
  const share = both && !(calm && (hands[0].idle || hands[1].idle));      // v114: a hand that does not push does not halve the push of the other
  if (share) scale(_mv, _mv, 0.5);
  // Better wall grip than the original: the small "pop out of the surface" fix on a NEW touch is a
  // position correction, not a push, so it is kept out of the velocity history below. Otherwise
  // gently reaching a wall bumps you away from it and you can't catch on.
  set(_fix, 0, 0, 0);
  let grabbedWall = false, gripCaught = false;
  for (let i = 0; i < hands.length; i++) {
    const h = hands[i];
    if (h.grabbing && !h.wasGrabbing) gripCaught = true;
    if (!h.contact || h.wasContact) continue;
    add(_fix, _fix, _contrib[i]);
    if (Math.abs(h.normal.y) < 0.5) { grabbedWall = true; copy(_wallN, h.normal); }
  }
  if (share) scale(_fix, _fix, 0.5);
  if (len(_mv) > 1e-9) {
    add(_end, _head, _mv);
    if (castTo(world, _head, _end, cfg.headRadius, cfg, _cur, _off, 0, bodyCast)) sub(_mv, _cur, _head);
    add(rig.position, rig.position, _mv);
  }

  let onWall = false;
  // 4) final sweep: hand rests on the surface or follows the controller
  for (let i = 0; i < hands.length; i++) {
    const h = hands[i];
    if (!h.connected) continue;
    const T = _target[i];
    add(T, T, _mv);                                         // body moved, so did the real hand
    if (h.ghost || h.off) { copy(h.anchor, T); if (h.off || h.skim) onFace(h.anchor, h.off || h.skim); }
    else if (h.grabbing) { /* grabbed hand stays locked where it is */ }
    // GT: slip is 0.03 only while BOTH hands touch, else 0.001. A hit here also counts as touching.
    else if (castTo(world, h.anchor, T, r, cfg, _cur, _hitN[i], both ? cfg.handSlip : cfg.handSlipOneHand)) {
      copy(h.anchor, _cur); copy(h.normal, _hitN[i]); h.contact = true;
    }
    else copy(h.anchor, T);
    if (h.contact) { touching++; if (Math.abs(h.normal.y) < 0.5) { onWall = true; copy(_wallN, h.normal); } }
  }

  // 5) velocity history → push velocity while touching
  if (!g.lastPos) g.lastPos = v3(rig.position.x, rig.position.y, rig.position.z);
  else if (cfg.catchSurfaces) {
    add(g.lastPos, g.lastPos, _fix);
    // Grip-grab: a full stop. Touching a wall: drop falling and toward/away-from-wall speed but keep upward
    // speed (climbing flings). Floors keep everything, so running through hand taps works like GT.
    if (gripCaught) { for (const v of g.hist) set(v, 0, 0, 0); copy(g.lastPos, rig.position); }
    else if (grabbedWall) {
      for (const v of g.hist) {
        if (v.y < 0) v.y = 0;
        addScaled(v, v, _wallN, -dot(v, _wallN));        // no speed toward/away from the wall
      }
      copy(g.lastPos, rig.position);
    }
  }
  sub(_cur, rig.position, g.lastPos); scale(_cur, _cur, 1 / dt);
  copy(g.lastPos, rig.position);
  g.idx = (g.idx + 1) % g.hist.length;
  copy(g.hist[g.idx], _cur);
  set(g.avg, 0, 0, 0);
  for (const v of g.hist) add(g.avg, g.avg, v);
  scale(g.avg, g.avg, 1 / g.hist.length);
  if (touching > 0) {
    copy(_cur, g.avg);
    // On a wall, gently pressing in (real hands always drift a bit into a wall that isn't there)
    // must not slowly push you off it. Only a real shove (>= wallPushOffSpeed) pushes you away.
    if (onWall) {
      const away = dot(_cur, _wallN);
      if (away > 0 && away < cfg.wallPushOffSpeed) addScaled(_cur, _cur, _wallN, -away);
    }
    const s = len(_cur);
    if (s > cfg.pushMinSpeed) {
      // v114: only a hand that pushes multiplies your speed. One that merely still touched did too, in every picture: 1 -> 9 m/s in a tenth of a second.
      const drives = !calm || hands.some((h) => h.contact && !h.idle); let k = Math.min(s * (drives ? cfg.pushMultiplier : 1), cfg.maxPushSpeed) / s;
      // v114: on a wall you keep the speed you came with and your arm adds its own, it is not multiplied by every touch
      if (calm && onWall && k > 1) { let most = 0; for (const h of hands) if (h.contact) most = Math.max(most, h.entry || 0, (h.pace || 0) * cfg.pushMultiplier); k = Math.max(1, Math.min(k, most / s)); }
      scale(rig.velocity, _cur, k);
      if (calm && onWall && hands.every((h) => !h.contact || h.wall && h.wall.still > cfg.wallSlipAfter)) rig.velocity.y = Math.max(0, rig.velocity.y);      // v116: resting hands slide down at their own slow speed, it does not add up to a fall
    }
  }

  // 6) unstick a hand stretched too far from where it's stuck
  for (let i = 0; i < hands.length; i++) {
    const h = hands[i];
    if (!h.contact) continue;
    const T = _target[i];                                   // current (arm-clamped) hand position
    sub(_m, T, h.anchor);
    if (len(_m) <= cfg.unStickDistance) continue;
    // GT: only let go if nothing is between your head and your real hand (no unsticking through a wall).
    add(_head, rig.position, headLocal);
    sub(_off, T, _head);
    const d = len(_off);
    if (d > r && handCast(world, _head, scale(_dir, _off, 1 / d), d - r, r * cfg.handCastPrecision, _hit)) continue;
    copy(h.anchor, T); h.contact = false; h.grabbing = false;
  }
  return touching;
}

/** Forget velocity history (call on respawn so you don't inherit a fake speed). */
export function resetGorillaState(g) {
  for (const v of g.hist) set(v, 0, 0, 0);
  set(g.avg, 0, 0, 0);
  g.lastPos = null;
}
