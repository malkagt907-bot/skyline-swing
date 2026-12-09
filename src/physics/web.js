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
  return { side, active: false, anchor: v3(), visualAnchor: v3(), length: 0, targetLength: 0, taut: false };
}

/**
 * Attach at `anchor`; rope length = current distance from `point` (the body's rope point).
 * Swing-height assist: if the bottom of the swing arc would be lower than swingMinHeight above
 * the ground, the rope auto-shortens (at autoShortenSpeed) to a targetLength that keeps the arc
 * off the floor. `ropeToFeet` = distance from the rope point down to the feet.
 * `surfaceNormal` (optional) enables the wall pivot assist (see cfg.wallPivotAssist).
 */
export function attachWeb(web, anchor, point, cfg, groundY = null, ropeToFeet = 1.2, surfaceNormal = null) {
  web.active = true;
  copy(web.visualAnchor, anchor);
  copy(web.anchor, anchor);
  // Wall pivot assist: on a vertical wall, move the pivot out from the wall toward the player,
  // so the swing's low point is in the street instead of inside the building.
  if (surfaceNormal && Math.abs(surfaceNormal.y) < 0.5 && cfg.wallPivotAssist > 0) {
    const perp = (point.x - anchor.x) * surfaceNormal.x + (point.z - anchor.z) * surfaceNormal.z;
    if (perp > 0) addScaled(web.anchor, anchor, surfaceNormal, perp * cfg.wallPivotAssist);
  }
  anchor = web.anchor;
  web.length = Math.max(cfg.minRopeLength, dist(point, anchor));
  web.targetLength = web.length;
  if (groundY !== null && cfg.swingMinHeight > 0) {
    const maxLen = anchor.y - groundY - cfg.swingMinHeight - ropeToFeet;
    web.targetLength = Math.max(cfg.minRopeLength, Math.min(web.length, maxLen));
  }
  web.taut = false;
}

export function detachWeb(web) { web.active = false; web.taut = false; }

const _d = v3(), _n = v3(), _t = v3();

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

  web.taut = d >= web.length;
  if (!web.taut) return;                      // slack rope: no force

  // Pull back onto the rope sphere.
  addScaled(rig.position, rig.position, _n, d - web.length);
  // Remove velocity going away from the anchor (outward), keep the rest.
  const vToward = dot(rig.velocity, _n);
  if (vToward < 0) addScaled(rig.velocity, rig.velocity, _n, -vToward);

  // Swing assist along the tangential velocity.
  addScaled(_t, rig.velocity, _n, -dot(rig.velocity, _n));
  const ts = len(_t);
  if (ts > 0.5 && cfg.swingAssist > 0) addScaled(rig.velocity, rig.velocity, _t, cfg.swingAssist * dt / ts);
}

/**
 * Hand-pull: `handVel` = the web hand's velocity relative to the body (rig-local = world axes).
 * If the hand moves away from the anchor faster than webPullMinSpeed, the body's speed toward the
 * anchor is raised to (yank speed × webPullMultiplier), capped at webPullMaxSpeed. Raising (not
 * adding) means holding a yank never stacks up into a runaway. Returns the yank speed (0 = none).
 */
export function applyWebPull(web, rig, point, handVel, cfg) {
  if (!web.active || !cfg.webPull) return 0;
  sub(_d, web.anchor, point);
  const d = len(_d);
  if (d < 1e-6) return 0;
  scale(_n, _d, 1 / d);
  const yank = -dot(handVel, _n);
  if (yank < cfg.webPullMinSpeed) return 0;
  const target = Math.min(cfg.webPullMaxSpeed, yank * cfg.webPullMultiplier);
  const cur = dot(rig.velocity, _n);
  if (cur < target) addScaled(rig.velocity, rig.velocity, _n, target - cur);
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
