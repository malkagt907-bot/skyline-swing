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
  return { side, active: false, anchor: v3(), visualAnchor: v3(), length: 0, targetLength: 0, taut: false, pulling: false, pullBase: 0, pullCooldown: 0 };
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
  copy(web.visualAnchor, anchor);
  copy(web.anchor, anchor);
  // Wall pivot assist: on a vertical wall, move the pivot out from the wall toward the player,
  // so the swing's low point is in the street instead of inside the building.
  const hs = vel ? Math.hypot(vel.x, vel.z) : 0;
  if (hs > cfg.pivotTravelMinSpeed && cfg.wallPivotAssist > 0 && (!surfaceNormal || surfaceNormal.y < 0.5)) {
    // Travel-line pivot: remove the forward part of (you − anchor), move the pivot by the sideways rest.
    const fx = vel.x / hs, fz = vel.z / hs;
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
}

export function detachWeb(web) { web.active = false; web.taut = false; web.pulling = false; web.pullCooldown = 0; }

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

/**
 * Apply one web for one physics step. `point` = world position of the rope point on the body
 * (rig.position + chest offset); the correction is applied to rig.position.
 */
export function applyWeb(web, rig, point, reeling, cfg, dt) {
  if (!web.active) return;
  sub(_d, web.anchor, point);                 // toward the anchor
  const d = len(_d);
  if (d < 1e-6) return;
  scale(_n, _d, 1 / d);                       // unit, body → anchor

  if (reeling) {
    web.length = Math.max(cfg.minRopeLength, Math.min(web.length, d) - cfg.reelSpeed * dt);
    web.targetLength = Math.min(web.targetLength, web.length);
    addScaled(rig.velocity, rig.velocity, _n, cfg.reelAcceleration * dt);
  } else if (web.length > web.targetLength) {
    web.length = Math.max(web.targetLength, web.length - cfg.autoShortenSpeed * dt); // swing-height assist
  }

  // BattleGlide-style "pull-swing": while you hold a web it keeps pulling you toward the anchor
  // (up to webTensionMaxSpeed toward it), and the rope takes up any slack, so instead of a long
  // low pendulum you arc forward AND up the building, then let go near the top.
  if (cfg.webTension > 0 && d > cfg.webTensionStopDist) {
    const vIn = dot(rig.velocity, _n);
    if (vIn < cfg.webTensionMaxSpeed) addScaled(rig.velocity, rig.velocity, _n, Math.min(cfg.webTension * dt, cfg.webTensionMaxSpeed - vIn));
  }
  // Holding the web slowly reels it in (rope shortens), until webHoldReelStop from the anchor.
  // Only for webs well above you: a low web must never drag you along the floor into a wall.
  if (cfg.webHoldReel > 0 && web.length > cfg.webHoldReelStop && web.anchor.y - point.y > cfg.webHoldReelMinAbove) {
    web.length = Math.max(cfg.webHoldReelStop, Math.min(web.length, d) - cfg.webHoldReel * dt);
    web.targetLength = Math.min(web.targetLength, web.length);
  }
  if (cfg.webTakeUpSlack && d < web.length) {
    web.length = Math.max(cfg.minRopeLength, d);
    web.targetLength = Math.min(web.targetLength, web.length);
  }

  web.taut = d >= web.length - 1e-6;
  if (!web.taut) return;                      // slack rope: no force

  // Swing gravity: heavier while hanging on a taut web → quicker, weightier swings (game trick).
  rig.velocity.y += cfg.gravity * (cfg.swingGravityScale - 1) * dt;
  // Pull back onto the rope sphere.
  addScaled(rig.position, rig.position, _n, d - web.length);
  // Remove velocity going away from the anchor (outward)...
  const vToward = dot(rig.velocity, _n);
  if (vToward < 0) {
    addScaled(rig.velocity, rig.velocity, _n, -vToward);
    // ...but when the rope snaps tight, turn (part of) that speed into swing speed instead of
    // losing it: tangential speed → sqrt(ts² + (keep·lost)²). Tiny per-step losses add ~nothing,
    // so this never pumps energy into a normal swing; it only saves the speed of a hard catch.
    addScaled(_t, rig.velocity, _n, -dot(rig.velocity, _n));
    const ts = len(_t), lost = -vToward * cfg.ropeCatchKeep;
    if (ts > 0.3 && lost > 0) addScaled(rig.velocity, rig.velocity, _t, (Math.sqrt(ts * ts + lost * lost) - ts) / ts);
  }

  // Swing assist along the tangential velocity.
  addScaled(_t, rig.velocity, _n, -dot(rig.velocity, _n));
  const ts = len(_t);
  if (ts > 0.5 && cfg.swingAssist > 0) addScaled(rig.velocity, rig.velocity, _t, cfg.swingAssist * dt / ts);
}

/**
 * Hand-pull: `handVel` = the web hand's velocity relative to the body (rig-local = world axes).
 * If the hand moves away from the anchor faster than webPullMinSpeed, a "pull" starts: your speed
 * in the pull direction is raised to (speed when the pull started + yank × webPullMultiplier).
 * So a yank ADDS speed on top of your swing, but holding one yank never stacks up into a runaway.
 * The added part is capped at webPullMaxSpeed. Returns the yank speed (0 = none).
 */
export function applyWebPull(web, rig, point, handVel, cfg, dt = 0) {
  web.pullCooldown = Math.max(0, web.pullCooldown - dt);
  if (!web.active || !cfg.webPull) { web.pulling = false; return 0; }
  sub(_d, web.anchor, point);
  const d = len(_d);
  if (d < 1e-6) return 0;
  scale(_n, _d, 1 / d);
  const yank = -dot(handVel, _n);
  if (yank < cfg.webPullMinSpeed) {
    if (web.pulling) web.pullCooldown = cfg.webPullCooldown;   // one yank done → short rest before the next
    web.pulling = false;
    return 0;
  }
  if (!web.pulling && web.pullCooldown > 0) return 0;
  // Pull direction: toward the anchor, bent toward the way you're already swinging, so a yank
  // mid-swing throws you along the swing (not straight into the wall).
  addScaled(_t, rig.velocity, _n, -dot(rig.velocity, _n));
  const ts = len(_t);
  const w = ts > 2 ? cfg.webPullSwingBlend : 0;
  set(_pd, _n.x * (1 - w) + (w ? _t.x / ts * w : 0), _n.y * (1 - w) + (w ? _t.y / ts * w : 0), _n.z * (1 - w) + (w ? _t.z / ts * w : 0));
  normalize(_pd, _pd);
  const cur = dot(rig.velocity, _pd);
  if (!web.pulling) { web.pulling = true; web.pullBase = Math.max(0, cur); }
  // Adds on top of your speed, but a pull never takes you past webPullSpeedCap (no runaway speed).
  const target = Math.min(Math.max(web.pullBase, cfg.webPullSpeedCap), web.pullBase + Math.min(cfg.webPullMaxSpeed, yank * cfg.webPullMultiplier));
  if (cur < target) addScaled(rig.velocity, rig.velocity, _pd, target - cur);
  web.length = Math.max(cfg.minRopeLength, Math.min(web.length, d));
  web.targetLength = Math.min(web.targetLength, web.length);
  return yank;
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
