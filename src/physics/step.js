// The whole player simulation for one frame (PURE). Used by main.js AND the Node tests, so the
// tests exercise exactly what runs on the headset.
//
// state = { rig, hands:[left,right], webs:[left,right], world, cfg, headLocal:{x,y,z}, accumulator }
// Order per fixed step: gravity/drag/integrate → webs (rope + reel) → hands (push) → body collision.

import { v3, set } from './vec.js';
import { updateHandTracker } from './handTracker.js';
import { integrateBody, collideBody } from './locomotion.js';
import { createGorillaState, gorillaHands } from './gorilla.js';
import { applyWeb, pullInput } from './web.js';
import { updateWrap } from './ropeWrap.js';
import { raycast } from './collision.js';

export function createSimState(rig, hands, webs, world, cfg) {
  return { rig, hands, webs, world, cfg, headLocal: v3(0, 1.6, 0), accumulator: 0, planted: 0, pulls: [0, 0],
    renderPos: v3(rig.position.x, rig.position.y, rig.position.z),   // where to DRAW the rig this frame (see runFrame)
    gorilla: createGorillaState(cfg.handVelocitySmoothingFrames) };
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
  if (vInto <= vTouch) return;
  const range = vInto * vInto / (2 * cfg.swingWallBrake) + margin + 1;
  set(_wd, -wx, 0, -wz);
  if (!raycast(grid, chest, _wd, range, null, _wh)) return;
  if (_wh.normal.x * wx + _wh.normal.z * wz < 0.9) return;   // a different wall: not the web's
  const vMax = Math.sqrt(vTouch * vTouch + 2 * cfg.swingWallBrake * Math.max(0, _wh.t - margin));
  if (vInto > vMax) { const cut = Math.min(vInto - vMax, 2 * cfg.swingWallBrake * dt); v.x += wx * cut; v.z += wz * cut; }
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
  // While a web pulls you, your hands slide over floors and walls instead of stopping you (a
  // touching Gorilla hand sets your speed — it used to cancel the pull every frame).
  s.rig.webPulling = pulling > 0;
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
