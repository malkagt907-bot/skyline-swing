// The whole player simulation for one frame (PURE). Used by main.js AND the Node tests, so the
// tests exercise exactly what runs on the headset.
//
// state = { rig, hands:[left,right], webs:[left,right], world, cfg, headLocal:{x,y,z}, accumulator }
// Order per fixed step: gravity/drag/integrate → webs (rope + reel) → hands (push) → body collision.

import { v3, set } from './vec.js';
import { updateHandTracker } from './handTracker.js';
import { integrateBody, collideBody } from './locomotion.js';
import { createGorillaState, gorillaHands } from './gorilla.js';
import { applyWeb, pullInput, yankBack, zipThrowSpeed, zipPlanTime, zipSolve, zipPush, detachWeb } from './web.js';
import { updateWrap } from './ropeWrap.js';
import { raycast } from './collision.js';

export function createSimState(rig, hands, webs, world, cfg) {
  return { rig, hands, webs, world, cfg, headLocal: v3(0, 1.6, 0), accumulator: 0, planted: 0, pulls: [0, 0],
    renderPos: v3(rig.position.x, rig.position.y, rig.position.z),   // where to DRAW the rig this frame (see runFrame)
    gorilla: createGorillaState(cfg.handVelocitySmoothingFrames),
    zipPending: -1, zipPendingT: 0, zipPendingBack: 0,    // a pull-back waiting a moment for the other hand (two-web throw)
    zip: null,         // a throw in progress: { target, tLeft, push (s left), dvLeft, accel }
    zipArrive: null,   // after a throw at the middle of a wall: { wx, wz, t } soft arrival at that wall
    zipGhostT: 0,      // s: hands slide (don't stop you) right after a throw
    zipEvent: -1 };    // set for one frame when a throw happens: 0/1 = that hand, 2 = both (sounds/haptics)
}

const _chest = v3(), _rel = v3();
const _wd = v3(), _wh = { point: v3(), normal: v3(), t: 0, boxIndex: -1 };

/**
 * WALL ASSIST while swinging on a web stuck to a wall (v18, the brief's "optional collision
 * assistance"). A pendulum on a wall point carries you INTO that wall when you swing at it at an
 * angle (the Quest video: a slow drift, then face-first into the wall). If that same wall is really
 * in front of you (raycast), only your speed INTO it is limited to what you could stop in the gap
 * left (≤ swingWallBrake m/s²), so you reach it at swingWallTouchSpeed (a soft touch, then gravity
 * holds you against it — v19: it used to stop you swingWallMargin 1.2 m off it). Speed along the wall and up/down
 * is untouched, so you curve along the wall instead of crashing. Not while zipping to the web spot
 * (that has its own arrival). swingWallBrake 0 = off (pure physics).
 */
function wallAssist(web, rig, chest, grid, cfg, dt) {
  if (!web.active || web.zip || !(cfg.swingWallBrake > 0) || Math.abs(web.normal.y) > 0.5) return;
  const nh = Math.hypot(web.normal.x, web.normal.z);
  if (nh < 1e-6) return;
  const wx = web.normal.x / nh, wz = web.normal.z / nh, v = rig.velocity;
  const vInto = -(v.x * wx + v.z * wz);
  if (vInto <= 0) return;
  // Hanging / slow: a soft touch, gravity then holds you on the wall. Swinging fast along it: you
  // keep swingWallFastMargin off it (no grazing the wall at swing speed). Blended in between.
  const along = Math.hypot(v.x + wx * vInto, v.z + wz * vInto);
  const f = Math.min(1, Math.max(0, (along - 3) / 5));
  const vTouch = (cfg.swingWallTouchSpeed || 0) * (1 - f);
  const margin = cfg.swingWallMargin + ((cfg.swingWallFastMargin ?? cfg.swingWallMargin) - cfg.swingWallMargin) * f;
  brakeIntoWall(rig, chest, wx, wz, vTouch, margin, cfg.swingWallBrake, grid, dt);
}

/** Limit your speed into the wall with outward normal (wx, 0, wz) — if that wall is really ahead
 *  (raycast) — to what brake m/s² can stop in the gap left minus margin, arriving at vTouch. */
function brakeIntoWall(rig, chest, wx, wz, vTouch, margin, brake, grid, dt) {
  const v = rig.velocity, vInto = -(v.x * wx + v.z * wz);
  if (vInto <= vTouch) return;
  const range = vInto * vInto / (2 * brake) + margin + 1;
  set(_wd, -wx, 0, -wz);
  if (!raycast(grid, chest, _wd, range, null, _wh)) return;
  if (_wh.normal.x * wx + _wh.normal.z * wz < 0.9) return;   // a different wall
  const vMax = Math.sqrt(vTouch * vTouch + 2 * brake * Math.max(0, _wh.t - margin));
  if (vInto > vMax) { const cut = Math.min(vInto - vMax, 2 * brake * dt); v.x += wx * cut; v.z += wz * cut; }
}

/**
 * Where a throw toward this web should take you (v21, the user's rule "depends on the spot"):
 *  • a roof, or a wall spot with the roof edge within zipEdgeHeight above it → OVER: aim
 *    zipOverClear above the edge, you keep flying up and over onto the roof (clip 3, 14 s);
 *  • the middle of a wall → WALL: aim just off the spot (zipWallStandoff) and arrive softly.
 * Writes the target into out; returns 'over' or 'wall'.
 */
const _o = v3();
export function zipTarget(web, grid, cfg, out) {
  const p = web.visualAnchor, nm = web.normal, nh = Math.hypot(nm.x, nm.z);
  if (nm.y > 0.5 || nh < 1e-6) { set(out, p.x, p.y + cfg.zipOverClear, p.z); return nm.y > 0.5 ? 'over' : 'wall'; }
  const wx = nm.x / nh, wz = nm.z / nh;
  set(_wd, -wx, 0, -wz);
  for (let h = 0.5; h <= cfg.zipEdgeHeight + 1e-6; h += 0.5) {
    set(_o, p.x + wx * 0.6, p.y + h, p.z + wz * 0.6);
    if (!raycast(grid, _o, _wd, 1.2, null, _wh)) {          // the wall ends below this height: an edge
      set(out, p.x + wx * 0.3, p.y + h - 0.25 + cfg.zipOverClear, p.z + wz * 0.3);
      return 'over';
    }
  }
  set(out, p.x + wx * cfg.zipWallStandoff, p.y, p.z + wz * cfg.zipWallStandoff);
  return 'wall';
}

const _tA = v3(), _tB = v3();
/** Throw toward web i (or both webs: the middle of their two targets, zipTwoWebScale faster),
 *  then let go of the web(s). */
function doZip(s, i, back, both) {
  const { rig, webs, world, cfg } = s;
  const kindA = zipTarget(webs[i], world.grid, cfg, _tA);
  let kind = kindA, speed = zipThrowSpeed(back, cfg);
  if (both) {
    const kindB = zipTarget(webs[1 - i], world.grid, cfg, _tB);
    set(_tA, (_tA.x + _tB.x) / 2, (_tA.y + _tB.y) / 2, (_tA.z + _tB.z) / 2);
    kind = kindA === 'over' && kindB === 'over' ? 'over' : 'wall';
    speed = Math.min(cfg.zipSpeedMax * cfg.zipTwoWebScale, speed * cfg.zipTwoWebScale);
  }
  const wall = kind === 'wall' ? (kindA === 'wall' ? webs[i] : webs[1 - i]) : null;
  const t = zipPlanTime(_chest, _tA, speed, cfg, kind === 'over');
  s.zip = { vReq: zipSolve(_chest, rig.velocity, _tA, t, cfg, v3()), push: cfg.zipPushTime, dvLeft: cfg.zipMaxDeltaV };
  const nh = wall ? Math.hypot(wall.normal.x, wall.normal.z) : 0;
  s.zipArrive = wall && nh > 1e-6 && Math.abs(wall.normal.y) < 0.5 ? { wx: wall.normal.x / nh, wz: wall.normal.z / nh, t: t + cfg.zipArriveExtra } : null;
  s.zipGhostT = Math.min(t, cfg.zipHandGhostTime);
  detachWeb(webs[i]); if (both) detachWeb(webs[1 - i]);
  s.zipEvent = both ? 2 : i;
}

export function physicsStep(s, dt) {
  const { rig, hands, webs, world, cfg } = s;
  // Floor friction (and the heavier falling gravity) are off while a web holds or pulls you.
  rig.webPull = webs[0].taut || webs[1].taut || rig.webPulling;
  integrateBody(rig, cfg, dt);
  set(_chest, rig.position.x + s.headLocal.x, rig.position.y + s.headLocal.y - cfg.chestOffset, rig.position.z + s.headLocal.z);
  let swingG = true;   // the extra swing gravity is added once, by the first taut web
  for (let i = 0; i < webs.length; i++) {
    updateWrap(webs[i], _chest, world.grid, cfg);   // rope bends round building corners
    applyWeb(webs[i], rig, _chest, cfg, dt, swingG);
    wallAssist(webs[i], rig, _chest, world.grid, cfg, dt);
    if (webs[i].taut) swingG = false;
  }
  // the throw's push: steer onto the projectile path to the target, spread over zipPushTime
  if (s.zip) {
    const z = s.zip;
    z.push -= dt;
    if (z.push >= -1e-9 && z.dvLeft > 0) z.dvLeft -= zipPush(rig.velocity, z.vReq, Math.min(z.dvLeft, cfg.zipAccel * dt));
    if (z.push <= 0) s.zip = null;
  }
  // soft arrival at the wall a throw was aimed at (stop at the spot; the hands can then grab it)
  if (s.zipArrive) {
    s.zipArrive.t -= dt;
    if (s.zipArrive.t <= 0) s.zipArrive = null;
    else brakeIntoWall(rig, _chest, s.zipArrive.wx, s.zipArrive.wz, cfg.zipWallTouchSpeed, cfg.swingWallMargin, cfg.zipWallBrake, world.grid, dt);
  }
  collideBody(rig, s.headLocal, world, cfg);
}

/**
 * Advance one rendered frame: update hand velocity trackers (once per frame, since input is
 * sampled per frame), then run fixed physics steps. Returns the number of steps run.
 */
export function runFrame(s, frameDt) {
  const { cfg } = s;
  for (const h of s.hands) {
    if (h.connected && frameDt > 0) updateHandTracker(h.tracker, h.gripPos, frameDt, cfg.handVelocityCap);
  }
  // Grip = hold on to walls — except on a hand with a web, where Grip = PULL (webGripPull).
  for (let i = 0; i < s.hands.length; i++) s.hands[i].holdGrip = cfg.gripHold && s.hands[i].gripDown && !(cfg.webGripPull && s.webs[i].active);
  // Web pull input (Grip held / arm yank), once per frame like all input. The force itself is
  // applied in every fixed physics step (applyWeb), so it is frame-rate independent.
  set(_chest, s.rig.position.x + s.headLocal.x, s.rig.position.y + s.headLocal.y - cfg.chestOffset, s.rig.position.z + s.headLocal.z);
  let pulling = 0;
  for (let i = 0; i < s.webs.length; i++) {
    const h = s.hands[i];
    set(_rel, h.gripPos.x - s.headLocal.x, h.gripPos.y - (s.headLocal.y - cfg.chestOffset), h.gripPos.z - s.headLocal.z);
    s.pulls[i] = h.connected ? pullInput(s.webs[i], _chest, h.tracker.velocity, h.grip, cfg, frameDt, _rel) : (s.webs[i].pull = 0);
    if (s.pulls[i] > 0) pulling++;
  }
  // Zip throw (v21): a quick pull-back of a web hand throws you toward its web and lets go of it.
  s.zipEvent = -1;
  if (cfg.zipThrow) {
    const backs = [0, 0];
    for (let i = 0; i < s.webs.length; i++) {
      const w = s.webs[i], h = s.hands[i];
      if (!w.active) continue;
      w.age = (w.age || 0) + frameDt;
      if (!h.connected || w.age < cfg.zipArmDelay) continue;
      set(_rel, h.gripPos.x - s.headLocal.x, h.gripPos.y - (s.headLocal.y - cfg.chestOffset), h.gripPos.z - s.headLocal.z);
      backs[i] = yankBack(w, _chest, h.tracker.velocity, _rel, cfg);
    }
    if (s.zipPending >= 0) {
      const i = s.zipPending, o = 1 - i;
      s.zipPendingBack = Math.max(s.zipPendingBack, backs[i]);
      s.zipPendingT -= frameDt;
      if (!s.webs[i].active) s.zipPending = -1;                       // let go meanwhile: no throw
      else {
        if (s.webs[o].active && backs[o] >= cfg.zipYankMin) s.zipPendingBoth = true;
        if (s.zipPendingBoth) s.zipPendingBack = Math.max(s.zipPendingBack, backs[o]);
        if (s.zipPendingT <= 0) { doZip(s, i, s.zipPendingBack, s.zipPendingBoth && s.webs[o].active); s.zipPending = -1; }
      }
    } else {
      const a = backs[0] >= cfg.zipYankMin, b = backs[1] >= cfg.zipYankMin;
      // a pull-back starts: measure it for zipPairWindow (its peak speed = the throw's strength), and
      // the other hand may join in that time (two-web throw)
      if (a || b) { const i = a && b ? (backs[0] >= backs[1] ? 0 : 1) : a ? 0 : 1; s.zipPending = i; s.zipPendingT = cfg.zipPairWindow; s.zipPendingBack = backs[i];
        if (a && b) s.zipPendingBoth = true; else s.zipPendingBoth = false; }
    }
  }
  if (s.zipGhostT > 0) s.zipGhostT -= frameDt;
  // While a web pulls you, your hands slide over floors and walls instead of stopping you (a
  // touching Gorilla hand sets your speed — it used to cancel the pull every frame). Same just after a throw.
  s.rig.webPulling = pulling > 0 || s.zipGhostT > 0;
  for (const w of s.webs) w.pullShare = pulling > 1 ? 1 / pulling : 1;   // two webs share one pull strength
  // Gorilla hands run once per rendered frame (like the original), body physics at a fixed rate.
  s.planted = gorillaHands(s.rig, s.hands, s.headLocal, s.world, cfg, s.gorilla, frameDt);
  const fixed = 1 / cfg.physicsHz;
  s.accumulator += frameDt;
  let steps = 0;
  s.wallTouch = false;   // body touched a wall in ANY step of this frame (tests / probes read it)
  while (s.accumulator >= fixed && steps < cfg.maxSubstepsPerFrame) {
    physicsStep(s, fixed);
    if (s.rig.wallHit) s.wallTouch = true;
    s.accumulator -= fixed;
    steps++;
  }
  if (steps === cfg.maxSubstepsPerFrame) s.accumulator = 0; // drop backlog, never spiral
  // Smooth drawing: 120 Hz physics in 72 Hz frames runs 1 or 2 steps per frame, so at speed the
  // body would jump 1 step, then 2, then 1… (judder). Draw it where it was `fixed - accumulator`
  // ago instead (≤ 1 step = 8 ms behind): it then moves the same distance every frame.
  const back = fixed - s.accumulator, v = s.rig.velocity, p = s.rig.position;
  set(s.renderPos, p.x - v.x * back, p.y - v.y * back, p.z - v.z * back);
  return steps;
}
