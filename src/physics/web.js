// Web physics (PURE, no Three.js). Brief §5.
//  • A web is a ROPE (not a rod): only stops you going further than ropeLength from the anchor.
//  • When taut: project the body back onto the rope sphere and remove the outward velocity,
//    keeping the tangential part → natural pendulum arc, momentum kept on release.
//  • Hand-pull (BattleGlide style): yank the web hand back (away from the anchor) and you are
//    launched toward the anchor. Faster yank = faster launch (like a Gorilla push, on a rope).
//  • Old button reel (Grip) still exists behind cfg.gripReel (off by default).
//  • swingAssist: a small push along the swing direction while taut, so swings don't die out
//    (a pure pendulum can never gain height; games cheat a little here).

import { v3, set, copy, sub, scale, addScaled, dot, len, dist, normalize } from './vec.js';

export function createWeb(side) {
  // anchor = physics pivot; visualAnchor = where the web actually sticks (drawn).
  return { side, active: false, anchor: v3(), visualAnchor: v3(), length: 0, targetLength: 0, taut: false, pulling: false, pullBase: 0, pullCooldown: 0, caught: 0, pullT: 0, pullTarget: 0, zip: false, normal: v3(0, 1, 0) };
}

/**
 * Attach at `anchor`; rope length = current distance from `point` (the body's rope point).
 * Swing-height assist: if the bottom of the swing arc would be lower than swingMinHeight above
 * the ground, the rope auto-shortens (at autoShortenSpeed) to a targetLength that keeps the arc
 * off the floor. `ropeToFeet` = distance from the rope point down to the feet.
 * `surfaceNormal` (optional) enables the wall pivot assist (see cfg.wallPivotAssist).
 * `vel` (optional) = your velocity: when moving, the pivot is moved SIDEWAYS only, over your line of
 * travel (keeps the forward distance), so every swing carries you forward instead of into a wall.
 */
export function attachWeb(web, anchor, point, cfg, groundY = null, ropeToFeet = 1.2, surfaceNormal = null, vel = null) {
  web.active = true;
  web.zip = false;
  if (surfaceNormal) copy(web.normal, surfaceNormal); else set(web.normal, 0, 1, 0);
  copy(web.visualAnchor, anchor);
  copy(web.anchor, anchor);
  // Wall pivot assist: on a vertical wall, move the pivot out from the wall toward the player,
  // so the swing's low point is in the street instead of inside the building.
  const hs = vel ? Math.hypot(vel.x, vel.z) : 0;
  if (hs > cfg.pivotTravelMinSpeed && cfg.wallPivotAssist > 0 && (!surfaceNormal || surfaceNormal.y < 0.5)) {
    // Travel-line pivot: remove the forward part of (you − anchor), move the pivot by the sideways rest.
    let fx = vel.x / hs, fz = vel.z / hs;
    // Web on the FRONT of a building (face turned toward you): slide the pivot along that face
    // toward you instead — following a drifting travel line there leads straight into a side wall.
    const nl = surfaceNormal ? Math.hypot(surfaceNormal.x, surfaceNormal.z) : 0;
    if (nl > 0.5) {
      const nx = surfaceNormal.x / nl, nz = surfaceNormal.z / nl, vn = nx * fx + nz * fz;
      if (Math.abs(vn) > 0.7) { fx = nx; fz = nz; }
      else {
        // Side wall: use the wall's own direction (= the street) instead of your drift, so a
        // sideways drift is not carried on into the opposite wall; the swing pulls you back.
        fx -= nx * vn; fz -= nz * vn; const fl = Math.hypot(fx, fz); fx /= fl; fz /= fl;
      }
    }
    const hx = point.x - anchor.x, hz = point.z - anchor.z;
    const along = hx * fx + hz * fz;
    addScaled(web.anchor, anchor, { x: hx - fx * along, y: 0, z: hz - fz * along }, cfg.wallPivotAssist);
  } else if (surfaceNormal && Math.abs(surfaceNormal.y) < 0.5 && cfg.wallPivotAssist > 0) {
    const perp = (point.x - anchor.x) * surfaceNormal.x + (point.z - anchor.z) * surfaceNormal.z;
    if (perp > 0) addScaled(web.anchor, anchor, surfaceNormal, perp * cfg.wallPivotAssist);
  }
  anchor = web.anchor;
  web.length = Math.max(cfg.minRopeLength, dist(point, anchor));
  web.targetLength = web.length;
  if (groundY !== null && cfg.swingMinHeight > 0) {
    const maxLen = anchor.y - groundY - cfg.swingMinHeight - ropeToFeet;
    // High anchor = a real swing: shorten as needed so the swing clears the street.
    // Low anchor (a spot just above the street): never shorten more than swingMaxShorten, or it
    // would reel you violently into the wall.
    const lowAnchor = anchor.y - groundY < cfg.swingHighAnchor;
    const floor = lowAnchor ? web.length * (1 - cfg.swingMaxShorten) : 0;
    web.targetLength = Math.max(cfg.minRopeLength, floor, Math.min(web.length, maxLen));
  }
  web.taut = false;
  web.caught = 0;
}

/**
 * BattleGlide-style high anchor: a web that hits the SIDE of a building low down (you aimed
 * fairly straight ahead) slides up the wall to at least webAnchorAbove metres above your eyes
 * (never above the roof edge). High anchor = long rope = big swing that lifts you to roof
 * height, instead of skimming the street. Changes hit.point in place. box = the building hit.
 */
export function liftWebAnchor(hit, box, eyeY, cfg) {
  if (!box || !(cfg.webAnchorAbove > 0) || Math.abs(hit.normal.y) > 0.5) return hit;
  const want = eyeY + cfg.webAnchorAbove, top = box.max.y - 0.3;
  if (hit.point.y < want) hit.point.y = Math.max(hit.point.y, Math.min(want, top));
  return hit;
}

export function detachWeb(web) { web.zip = false; web.active = false; web.taut = false; web.pulling = false; web.pullCooldown = 0; web.caught = 0; }

/**
 * Let go of a web (trigger released). Keeps all momentum; if you let go while swinging upward on
 * a taut rope, add a small pop along your motion + up (the classic "release launch").
 */
export function releaseWeb(web, rig, cfg) {
  const wasTaut = web.active && web.taut;
  detachWeb(web);
  const sp = len(rig.velocity);
  if (!wasTaut || sp < 4 || rig.velocity.y < -1) return false;
  addScaled(rig.velocity, rig.velocity, rig.velocity, cfg.releaseBoost / sp);
  rig.velocity.y += cfg.releaseUpBoost;
  return true;
}

const _d = v3(), _n = v3(), _t = v3(), _pd = v3();

/** Fastest you may close on a zip's web spot at distance d: arrive with enough speed to coast
 *  webZipOvershoot m past it, braking at most webArriveDecel before that. */
export function zipArriveSpeed(d, cfg) {
  const h = cfg.webZipOvershoot ?? 2;
  return Math.sqrt(2 * 9.81 * h + 2 * cfg.webArriveDecel * Math.max(0, d - cfg.webArriveDist));
}

/**
 * Apply one web for one physics step. `point` = world position of the rope point on the body
 * (rig.position + chest offset); the correction is applied to rig.position.
 */
export function applyWeb(web, rig, point, reeling, cfg, dt, swingGravity = true) {
  if (!web.active) return;
  sub(_d, web.anchor, point);                 // toward the anchor
  const d = len(_d);
  if (d < 1e-6) return;
  scale(_n, _d, 1 / d);                       // unit, body → anchor
  // Zip landing: flying in to where the web sticks, you slow down smoothly over the last metres
  // (at most webArriveDecel) and arrive gently at the wall instead of slamming into it.
  // (braking only your speed INTO the surface the web is on; sliding up/along it is kept)
  if (web.zip && cfg.webArriveDecel > 0) {
    const nm = web.normal;
    const gap = (point.x - web.visualAnchor.x) * nm.x + (point.y - web.visualAnchor.y) * nm.y + (point.z - web.visualAnchor.z) * nm.z;
    const vInto = -dot(rig.velocity, nm), vMax = Math.sqrt(2 * cfg.webArriveDecel * Math.max(0, gap - cfg.webArriveDist));
    if (vInto > vMax) addScaled(rig.velocity, rig.velocity, nm, Math.min(vInto - vMax, 2.5 * cfg.webArriveDecel * dt));
    // ...and along the rope: you reach the web spot with just enough speed to rise webZipOvershoot
    // metres past it (pop over a ledge), never so fast that the short rope has to yank you back.
    const vTo = dot(rig.velocity, _n), vCap = zipArriveSpeed(d, cfg);
    if (vTo > vCap) addScaled(rig.velocity, rig.velocity, _n, -Math.min(vTo - vCap, 2.5 * cfg.webArriveDecel * dt));
  }
  let pullIn = 0;   // metres the rope was actively shortened this step (auto-shorten + hold-reel)
  // The assists below shorten the rope; they never make it so short that holding you on its circle
  // would take more than ropeTurnMaxDecel (speed²/length). A real web doesn't reel itself in at
  // all, so the assists must not whip you round a tight circle when you fly fast past the anchor.
  addScaled(_t, rig.velocity, _n, -dot(rig.velocity, _n));
  // (gravity along the rope counts too: the rope holds your weight AND turns you)
  const turnMin = cfg.ropeTurnMaxDecel > 0 ? dot(_t, _t) / Math.max(10, cfg.ropeTurnMaxDecel - Math.max(0, -cfg.gravity * cfg.swingGravityScale * _n.y)) : 0;

  if (reeling) {
    web.length = Math.max(cfg.minRopeLength, Math.min(web.length, d) - cfg.reelSpeed * dt);
    web.targetLength = Math.min(web.targetLength, web.length);
    addScaled(rig.velocity, rig.velocity, _n, cfg.reelAcceleration * dt);
  } else if (web.length > web.targetLength && d <= web.length + 0.5 * (cfg.ropeStretch || 0) + 0.05) {   // (paused while a catch has used half the stretch: shortening then only adds stretch)
    const l0 = web.length;
    web.length = Math.max(web.targetLength, turnMin, web.length - cfg.autoShortenSpeed * dt); // swing-height assist
    if (web.length > l0) web.length = l0;   // (the assist only ever shortens)
    pullIn += l0 - web.length;
  }

  // BattleGlide-style "pull-swing": while you hold a web it keeps pulling you toward the anchor
  // (up to webTensionMaxSpeed toward it), and the rope takes up any slack, so instead of a long
  // low pendulum you arc forward AND up the building, then let go near the top.
  if (cfg.webTension > 0 && d > cfg.webTensionStopDist && web.anchor.y - point.y > cfg.webHoldReelMinAbove) {
    const vIn = dot(rig.velocity, _n);
    if (vIn < cfg.webTensionMaxSpeed) addScaled(rig.velocity, rig.velocity, _n, Math.min(cfg.webTension * dt, cfg.webTensionMaxSpeed - vIn));
  }
  // Holding the web slowly reels it in (rope shortens), until webHoldReelStop from the anchor.
  // Only for webs well above you: a low web must never drag you along the floor into a wall.
  // And only while you are actually swinging (moving fast across the rope): a slow player is not
  // dragged up to the anchor to hang there against the wall.
  if (cfg.webHoldReel > 0 && web.length > cfg.webHoldReelStop && web.anchor.y - point.y > cfg.webHoldReelMinAbove &&
      len(rig.velocity) > cfg.webHoldReelMinSpeed) {
    const l0 = web.length;   // shrinks at its own speed; if you already move in faster, it just goes slack
    web.length = Math.max(cfg.webHoldReelStop, l0 - cfg.webHoldReel * dt);
    pullIn += l0 - web.length;
    web.targetLength = Math.min(web.targetLength, web.length);
  }
  // (never tighter than webHoldReelStop: flying close past the anchor must not whip you round it)
  if (cfg.webTakeUpSlack && d < web.length && web.length > cfg.webHoldReelStop) {
    web.length = Math.max(cfg.minRopeLength, cfg.webHoldReelStop, d, Math.min(web.length, turnMin));
    web.targetLength = Math.min(web.targetLength, web.length);
  }

  web.taut = d >= web.length - 1e-6;
  if (!web.taut) { web.caught = 0; return; }  // slack rope: no force

  // Swing gravity: heavier while hanging on a taut web → quicker, weightier swings (game trick).
  // (once per step, however many webs are taut: two webs must not make you twice as heavy)
  if (swingGravity) rig.velocity.y += cfg.gravity * (cfg.swingGravityScale - 1) * dt;
  // Web stretch: a hard catch (rope snapping tight while you fly outward) is spread over a few
  // frames, at most ropeCatchDecel m/s² (~5 g), the rope stretching a little meanwhile, like a
  // real web. A normal swing needs far less than that, so swinging stays an exact pendulum.
  const vToward = dot(rig.velocity, _n);
  // (half as hard while a hand-pull is easing in, so the two together stay smooth)
  const stretch = d - web.length;
  // Progressive web: it gets stiffer as it stretches, so it ALWAYS stops you inside its ropeStretch
  // (deceleration = what's needed to stop in the give that's left). It never runs out of give and
  // never has to snap you back (that snap was a jolt: position moved, speed not).
  const vOut0 = -vToward, giveLeft = Math.max(0.05, (cfg.ropeStretch || 0) - Math.max(0, stretch));
  const needDecel = vOut0 > 0 && cfg.ropeStretch > 0 ? vOut0 * vOut0 / (2 * giveLeft) : 0;
  // The soft limit is only for the CATCH. On top of it the rope always gives what a pendulum needs
  // to hold you on its circle (tangential speed²/length + gravity along the rope) — capping that
  // made fast swings on short ropes stretch the rope to its end and then snap.
  addScaled(_t, rig.velocity, _n, -vToward);
  const holdDecel = dot(_t, _t) / Math.max(0.5, web.length) + Math.max(0, -cfg.gravity * cfg.swingGravityScale * _n.y);
  const maxRemove = cfg.ropeCatchDecel > 0 ? Math.max(cfg.ropeCatchDecel * (web.pulling ? 0.5 : 1), needDecel, holdDecel) * dt : Infinity;
  // Pull back onto the rope sphere (allowing ropeStretch metres of give while a catch is soaked up).
  // Once the catch is over, the stretch goes away smoothly (ropeStretchReturn m/s), never in a jump.
  const catching = vToward < -maxRemove;
  const give = Math.min(cfg.ropeStretch || 0, Math.max(0, stretch - (catching ? 0 : cfg.ropeStretchReturn * dt)));
  const moved = Math.max(0, stretch - give);
  if (moved > 0) addScaled(rig.position, rig.position, _n, moved);
  // The rope moving you always moves you WITH velocity (else you'd keep "falling" while held up
  // and then thump into the floor / bounce along it).
  // (Only for webs well above you: a low web never drags you across the floor into the wall.)
  if (web.anchor.y - point.y > cfg.webHoldReelMinAbove) pullIn = Math.max(pullIn, moved); else pullIn = 0;
  // A shortening rope (auto-shorten / hold-reel) carries you with it: your speed toward the anchor
  // is raised toward the shortening speed (smoothly, ≤ ropeCatchDecel). Without this the rope would
  // move only your POSITION and you'd keep "falling" while held up, then thump into the floor.
  let budget = maxRemove;   // carry + catch together never exceed ropeCatchDecel in one step
  if (pullIn > 0 && (!web.pulling || rig.grounded)) {   // (in the air, a hand-pull easing in moves you alone)
    const need = pullIn / dt, vt = dot(rig.velocity, _n);
    if (vt < need) { const a = Math.min(need - vt, budget); addScaled(rig.velocity, rig.velocity, _n, a); budget -= a; }
  }

  // Remove velocity going away from the anchor (outward)...
  const vOut = -dot(rig.velocity, _n);
  if (vOut > 0) {
    addScaled(rig.velocity, rig.velocity, _n, Math.min(vOut, budget));   // (soft catch)
    // ...but when the rope snaps tight, turn (part of) that speed into swing speed instead of
    // losing it: tangential speed → sqrt(ts² + (keep·lost)²). Tiny per-step losses add ~nothing,
    // so this never pumps energy into a normal swing; it only saves the speed of a hard catch.
    // A soft catch is spread over several steps, so it is counted as ONE catch (web.caught = speed
    // removed so far): ts² grows by keep²·(caught_new² − caught_old²), same as one hard catch.
    const removed = Math.min(vOut, budget);
    addScaled(_t, rig.velocity, _n, -dot(rig.velocity, _n));
    const ts = len(_t), k = cfg.ropeCatchKeep;
    const c0 = vOut > 0.5 ? web.caught : 0, c1 = c0 + removed;
    web.caught = vOut > 0.5 ? c1 : 0;
    const add2 = k * k * (c1 * c1 - c0 * c0);
    if (ts > 0.3 && add2 > 0) addScaled(rig.velocity, rig.velocity, _t, (Math.sqrt(ts * ts + add2) - ts) / ts);
  } else web.caught = 0;

  // Swing assist along the tangential velocity.
  addScaled(_t, rig.velocity, _n, -dot(rig.velocity, _n));
  const ts = len(_t);
  if (ts > 0.5 && cfg.swingAssist > 0) addScaled(rig.velocity, rig.velocity, _t, cfg.swingAssist * dt / ts);
}

/**
 * Hand-pull (BattleGlide style, like a Gorilla push on a rope): while you pull the web hand back
 * (away from the anchor) faster than webPullMinSpeed, your speed toward the anchor is raised to
 * (speed when the pull began + fastest extra hand speed × webPullMultiplier), never faster than
 * webPullAccel m/s². It follows your arm: a slow pull = gentle, a fast pull = strong; the speed
 * keeps arriving smoothly for a moment after a short sharp pull (no kick, nothing cut off).
 * Returns the hand's pull speed (0 = none).
 */
export function applyWebPull(web, rig, point, handVel, cfg, dt = 0) {
  if (!web.active || !cfg.webPull) { web.pulling = false; return 0; }
  sub(_d, web.anchor, point);
  const d = len(_d);
  if (d < 1e-6) return 0;
  scale(_n, _d, 1 / d);
  // Spider-Man zip: when you're slow (standing, hanging), a pull takes you to where the web REALLY
  // sticks — the swing pivot (moved over your path for swinging) snaps back to the web's spot.
  const hvx = handVel.x, hvy = handVel.y, hvz = handVel.z, hs = Math.hypot(hvx, hvy, hvz);
  let back = -(hvx * _n.x + hvy * _n.y + hvz * _n.z);
  // A pull "roughly away from the web" (back, down, back-and-down) counts at almost full arm speed,
  // so a natural pull works even when the web is high above you.
  if (hs > 0 && back > cfg.webPullAngleCos * hs) back = Math.max(back, hs * 0.9);
  const extra = back - cfg.webPullMinSpeed;
  if (extra > 0 && !web.pulling && len(rig.velocity) < cfg.webZipMaxSpeed && dist(web.anchor, web.visualAnchor) > 0.01) {
    copy(web.anchor, web.visualAnchor);
    web.zip = true;
    sub(_d, web.anchor, point);
    const d2 = len(_d); if (d2 < 1e-6) return 0;
    scale(_n, _d, 1 / d2);
    web.length = Math.max(web.length, d2); web.targetLength = Math.max(web.targetLength, Math.min(web.length, d2));
  }
  if (extra > 0) web.pullT = 0; else web.pullT += dt;
  if (extra <= 0 && (!web.pulling || web.pullT > cfg.webPullFollow)) { web.pulling = false; return 0; }
  // Pull direction: toward the anchor, bent toward the way you're already swinging (forward).
  addScaled(_t, rig.velocity, _n, -dot(rig.velocity, _n));
  const ts = len(_t);
  const w = ts > 2 ? cfg.webPullSwingBlend : 0;
  set(_pd, _n.x * (1 - w) + (w ? _t.x / ts * w : 0), _n.y * (1 - w) + (w ? _t.y / ts * w : 0), _n.z * (1 - w) + (w ? _t.z / ts * w : 0));
  if (_pd.y < 0 && _n.y > 0) _pd.y = 0;   // a pull on a web above you never pulls you DOWN (into the street)
  normalize(_pd, _pd);
  const cur = dot(rig.velocity, _pd);
  if (!web.pulling) { web.pulling = true; web.pullBase = Math.max(0, cur); web.pullTarget = 0; }
  if (extra > 0) web.pullTarget = Math.max(web.pullTarget,
    Math.min(Math.max(web.pullBase, cfg.webPullSpeedCap), web.pullBase + Math.min(cfg.webPullMaxSpeed, extra * cfg.webPullMultiplier)));
  const tgt = web.zip ? Math.min(web.pullTarget, zipArriveSpeed(d, cfg)) : web.pullTarget;
  // One web, one pull: the rope's pull on you (holding you on your swing circle + your yank) is
  // at most ropeMaxTension. A yank on a fast tight swing adds only what is left, so pull + swing
  // never stack into a hard hit; when you're slow or the rope is slack, the yank gets it all.
  const hold = web.taut ? ts * ts / Math.max(0.5, d) + Math.max(0, -cfg.gravity * cfg.swingGravityScale * _n.y) : 0;
  const acc = cfg.ropeMaxTension > 0 ? Math.max(0.25 * cfg.webPullAccel, Math.min(cfg.webPullAccel, cfg.ropeMaxTension - hold)) : cfg.webPullAccel;
  if (cur < tgt) addScaled(rig.velocity, rig.velocity, _pd, Math.min(tgt - cur, acc * dt));
  else if (extra <= 0) web.pulling = false;   // reached the speed and the arm has stopped: pull done
  // (the rope follows you in, but never shorter than holds you on a gentle-enough circle)
  addScaled(_t, rig.velocity, _n, -dot(rig.velocity, _n));
  // (gravity along the rope counts too: the rope holds your weight AND turns you)
  const turnMin = cfg.ropeTurnMaxDecel > 0 ? dot(_t, _t) / Math.max(10, cfg.ropeTurnMaxDecel - Math.max(0, -cfg.gravity * cfg.swingGravityScale * _n.y)) : 0;
  web.length = Math.max(cfg.minRopeLength, Math.min(web.length, Math.max(d, turnMin)));
  web.targetLength = Math.min(web.targetLength, web.length);
  return extra > 0 ? back : 0;
}

/**
 * Find where a web fired from `origin` along unit `dir` would stick.
 * raycastFn(origin, dir, maxDist, outHit) → outHit | null  (outHit.point, outHit.t).
 * Tries the exact ray, then two rings of rays inside the aim-assist cone; picks the hit closest
 * to the center of the cone. Returns outHit or null.
 */
const _u = v3(), _w = v3(), _rd = v3(), _probe = { point: v3(), normal: v3(), t: 0, boxIndex: -1 };
export function findWebTarget(raycastFn, origin, dir, maxDist, assistDeg, outHit) {
  if (raycastFn(origin, dir, maxDist, outHit)) return outHit;
  if (assistDeg <= 0) return null;
  // Basis perpendicular to dir.
  if (Math.abs(dir.y) < 0.9) set(_u, 0, 1, 0); else set(_u, 1, 0, 0);
  // _w = dir × _u ; _u = _w × dir
  set(_w, dir.y * _u.z - dir.z * _u.y, dir.z * _u.x - dir.x * _u.z, dir.x * _u.y - dir.y * _u.x);
  normalize(_w, _w);
  set(_u, _w.y * dir.z - _w.z * dir.y, _w.z * dir.x - _w.x * dir.z, _w.x * dir.y - _w.y * dir.x);
  for (const frac of [0.5, 1]) {
    const tanA = Math.tan(assistDeg * frac * Math.PI / 180);
    let bestT = Infinity;
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4;
      set(_rd,
        dir.x + (_u.x * Math.cos(a) + _w.x * Math.sin(a)) * tanA,
        dir.y + (_u.y * Math.cos(a) + _w.y * Math.sin(a)) * tanA,
        dir.z + (_u.z * Math.cos(a) + _w.z * Math.sin(a)) * tanA);
      normalize(_rd, _rd);
      if (raycastFn(origin, _rd, maxDist, _probe) && _probe.t < bestT) {
        bestT = _probe.t;
        if (!outHit.point) outHit.point = v3();
        if (!outHit.normal) outHit.normal = v3();
        copy(outHit.point, _probe.point); copy(outHit.normal, _probe.normal);
        outHit.t = _probe.t; outHit.boxIndex = _probe.boxIndex;
      }
    }
    if (bestT < Infinity) return outHit;
  }
  return null;
}
