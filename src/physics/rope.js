// ROPE2 web physics (PURE, no Three.js) — v28, the SpidyVR-style rebuild (NOTES.md "v28").
// Used when cfg.webModel === 'rope2'. The legacy web (web.js + the throw in step.js) is untouched
// and still selectable (webModel: 'legacy').
//
// A web is a ROPE held by your HAND (not your chest):
//  • the swing pivot is the real web spot (or the last building corner the rope bends round);
//  • the rope only PULLS (tension only): closer than its length = slack, no force at all;
//  • the hand point = body + where the controller is. Each physics step: if the hand is further
//    than the rope length from the pivot, the body is moved back so the hand is on the rope, and
//    the hand's speed AWAY from the pivot (body speed + the hand's own motion) is taken out of the
//    body. So pulling your hand down/in on a tight rope lifts you (an arm pull-up), pulling at the
//    bottom of a swing pumps it, and reaching up takes in the slack (hand over hand) — the same idea
//    as Gorilla hands pushing the world;
//  • the rope never changes length by itself (no hidden shortening): it only takes in slack the hand
//    made (it stays as tight as your hand holds it), and pays out during a soft catch;
//  • a sharp pull of the hand (a YANK) gives one push toward the web spot; the web stays on.
//  • GRIP on a web hand REELS IN (SpidyVR with webs on the trigger: the grip reels): the rope gets
//    shorter at up to ropeReelSpeed × grip, reaching that speed at ropeReelAccel (no jolt). Reeling
//    in at the bottom of a swing pumps it higher, like pulling the hand in.
//  • two webs are solved together (alternating passes, each rope hands back speed it over-took).
// Velocity is only changed here by bounded amounts; nothing teleports or depends on frame rate.

import { v3, set, copy, sub, addScaled, dot, len, dist } from './vec.js';
import { ropePivot } from './ropeWrap.js';

/** Attach a rope2 web at `hit` (the spot it stuck), held by the hand at world point `hand`. */
export function attachRope(web, hit, normal, hand, cfg) {
  web.active = true;
  web.nWraps = 0; web.wrapLen = 0; web.prevOk = false;
  web.zip = false; web.holding = false; web.pulled = false; web.travelPivot = false;
  web.pull = 0; web.yank = 0; web.yankT = 0; web.caught = 0; web.tension = 0; web.age = 0;
  copy(web.anchor, hit); copy(web.visualAnchor, hit);
  if (normal) copy(web.normal, normal); else set(web.normal, 0, 1, 0);
  web.length = Math.max(cfg.minRopeLength, dist(hand, hit));
  web.targetLength = web.length;
  web.taut = false;
  web.catching = true;    // soft catch: the first pull on the rope is limited (rope2CatchDecel)
  web.yankUsed = false; web.yankDist = 0; web.yankTime = 0; web.reel = 0; web.slip = false;
}

/** Let go: momentum kept. The rope's last pull fades out over ropeReleaseFade (no sudden change of
 *  acceleration at the moment you let go). */
export function releaseRope(web, rig, cfg) {
  if (web.active && web.taut && web.tension > 0 && rig && cfg.ropeReleaseFade > 0) {
    const p = ropePivot(web), a = Math.min(web.tension, cfg.ropeReleasePullMax);
    sub(_d, p, rig.position); const l = len(_d) || 1;
    rig.relPull = rig.relPull || v3();
    addScaled(rig.relPull, rig.relPull, _d, a / l);
    rig.relLeft = cfg.ropeReleaseFade;
  }
  web.active = false; web.taut = false; web.nWraps = 0; web.wrapLen = 0; web.prevOk = false;
  web.tension = 0; web.catching = false; web.zip = false; web.holding = false; web.pull = 0; web.reel = 0;
}

const _d = v3(), _r = v3(), _hp = [v3(), v3()], _piv = [v3(), v3()];

/**
 * Solve the (one or two) ropes for one physics step.
 * holds[i] = rig-local hand point of hand i this step; rates[i] = that hand's own velocity (rig
 * frame). Returns nothing; sets web.taut / web.tension. `free` = in the air and not on a wall: only
 * then does a rope take in the slack its hand made (on the ground / a wall the rope pays out).
 */
export function solveRopes(webs, rig, holds, rates, cfg, dt, free, grips) {
  const v = rig.velocity;
  const bearing = [false, false];
  for (let i = 0; i < webs.length; i++) {
    const w = webs[i];
    if (!w.active) continue;
    w.age = (w.age || 0) + dt;
    // reel: eased toward grip × ropeReelSpeed; the rope is shortened by it (not below minRopeLength)
    // (an arm has a strength: the reel stops pulling while the rope already pulls harder than
    // ropeReelMaxTension — a short rope at speed — and not during a new web's soft catch)
    const want = grips && !w.catching && w.length > cfg.minRopeLength && !(w.tension > cfg.ropeReelMaxTension) ? cfg.ropeReelSpeed * grips[i] : 0;
    const dr = cfg.ropeReelAccel * dt;
    const cur = w.reel || 0;
    w.reel = cur < want ? Math.min(want, cur + dr) : Math.max(want, cur - dr);
    if (w.reel > 0 && !w.catching) w.length = Math.max(cfg.minRopeLength, w.length - w.reel * dt);
    copy(_piv[i], ropePivot(w));
    set(_hp[i], rig.position.x + holds[i].x, rig.position.y + holds[i].y, rig.position.z + holds[i].z);
    const span = dist(_hp[i], _piv[i]);
    // Taut in the air: the rope keeps in the slack its hand made (reach up = hand over hand).
    if (free && !w.catching && span < w.length) w.length = Math.max(Math.min(cfg.minRopeLength, w.length), span);
    // A soft catch, or a rope pulling at its limit (it slipped last step), pays out while it slows
    // you (the web stretches / slips over a corner), never snaps.
    if (w.catching || w.slip) w.length = Math.max(w.length, span);
    bearing[i] = true;
    w.taut = span >= w.length - 1e-4;
  }
  for (let i = 0; i < webs.length; i++) if (bearing[i]) webs[i].tension = 0;
  const pull = [0, 0];   // speed each rope took out of the body this step
  for (let pass = 0; pass < cfg.ropeSolverPasses; pass++) {
    for (let j = 0; j < webs.length; j++) {
      const i = (pass % 2) ? webs.length - 1 - j : j;
      if (!bearing[i]) continue;
      const w = webs[i];
      set(_hp[i], rig.position.x + holds[i].x, rig.position.y + holds[i].y, rig.position.z + holds[i].z);
      sub(_d, _hp[i], _piv[i]);
      const d = len(_d);
      if (d < 1e-5 || d < w.length - cfg.ropeNearlyTaut) continue;
      set(_r, _d.x / d, _d.y / d, _d.z / d);                     // radial, pivot → hand (outward)
      if (d > w.length && !w.catching && !w.slip) addScaled(rig.position, rig.position, _r, w.length - d);
      // hand speed away from the pivot = body speed + the hand's own motion + the reel
      const outward = dot(v, _r) + dot(rates[i], _r) + (w.catching ? 0 : (w.reel || 0));
      // hand back what it over-took (never more than it took); never more than the rope's strength
      // this step (a new web's soft catch: rope2CatchDecel; any rope: ropeMaxPull)
      const cap = (w.catching ? cfg.rope2CatchDecel : cfg.ropeMaxPull) * dt;
      const change = Math.min(Math.max(outward, -pull[i]), cap - pull[i]);
      pull[i] += change;
      addScaled(v, v, _r, -change);
    }
  }
  for (let i = 0; i < webs.length; i++) {
    const w = webs[i];
    if (!bearing[i]) continue;
    w.tension = pull[i] / dt;
    w.taut = w.taut || pull[i] > 0;
    w.slip = !w.catching && pull[i] >= cfg.ropeMaxPull * dt * 0.999;
    if (w.catching && w.age >= cfg.ropeCatchMinTime) {
      sub(_d, _hp[i], _piv[i]); const d = len(_d) || 1;
      if ((v.x * _d.x + v.y * _d.y + v.z * _d.z) / d <= cfg.ropeCatchEndSpeed) w.catching = false;
    }
  }
}

/**
 * YANK detection for one hand, once per frame (SpidyVR's rule): the hand, measured RELATIVE TO THE
 * HEAD (so walking in the room or turning your head is not a pull), moving toward you along the
 * rope at least yankDistance within yankWindow and faster than yankSpeed. Returns the push (m/s,
 * ≤ yankMaxImpulse) or 0. Once per web.
 */
export function detectYank(web, relDelta, toPivot, frameDt, cfg) {
  if (!web.active || web.yankUsed || !(frameDt > 0)) return 0;
  const l = len(toPivot) || 1;
  const p = -(relDelta.x * toPivot.x + relDelta.y * toPivot.y + relDelta.z * toPivot.z) / l;
  if (p <= 0) { web.yankDist = 0; web.yankTime = 0; return 0; }
  web.yankDist += p; web.yankTime += frameDt;
  if (web.yankTime > cfg.yankWindow) { web.yankDist = p; web.yankTime = frameDt; }
  const speed = p / frameDt;
  if (web.yankDist >= cfg.yankDistance && speed >= cfg.yankSpeed) {
    web.yankUsed = true;
    return Math.min(speed * cfg.yankMultiplier, cfg.yankMaxImpulse);
  }
  return 0;
}
