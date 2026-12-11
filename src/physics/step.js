// The whole player simulation for one frame (PURE). Used by main.js AND the Node tests, so the
// tests exercise exactly what runs on the headset.
//
// state = { rig, hands:[left,right], webs:[left,right], world, cfg, headLocal:{x,y,z}, accumulator }
// Order per fixed step: gravity/drag/integrate → webs (rope + reel) → hands (push) → body collision.

import { v3, set } from './vec.js';
import { updateHandTracker } from './handTracker.js';
import { integrateBody, collideBody } from './locomotion.js';
import { createGorillaState, gorillaHands } from './gorilla.js';
import { applyWeb, applyWebPull } from './web.js';

export function createSimState(rig, hands, webs, world, cfg) {
  return { rig, hands, webs, world, cfg, headLocal: v3(0, 1.6, 0), accumulator: 0, planted: 0, pulls: [0, 0],
    renderPos: v3(rig.position.x, rig.position.y, rig.position.z),   // where to DRAW the rig this frame (see runFrame)
    gorilla: createGorillaState(cfg.handVelocitySmoothingFrames) };
}

const _chest = v3();

/** Newest raw hand velocity sample (the smoothed average lags ~2 frames; a yank should hit at once). */
function latestHandVel(t) {
  return t.count ? t.samples[(t.head + t.frames - 1) % t.frames] : t.velocity;
}

export function physicsStep(s, dt) {
  const { rig, hands, webs, world, cfg } = s;
  // Floor friction is off while a taut web is pulling you (you slide instead of being braked).
  rig.webPull = webs[0].taut || webs[1].taut;
  integrateBody(rig, cfg, dt);
  set(_chest, rig.position.x + s.headLocal.x, rig.position.y + s.headLocal.y - cfg.chestOffset, rig.position.z + s.headLocal.z);
  let swingG = true;   // the extra swing gravity is added once, by the first taut web
  for (let i = 0; i < webs.length; i++) {
    applyWeb(webs[i], rig, _chest, cfg.gripReel && hands[i].gripDown, cfg, dt, swingG);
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
  // Grip = hold on to walls (unless the old Grip-reel is on and this hand has a web).
  for (let i = 0; i < s.hands.length; i++) s.hands[i].holdGrip = cfg.gripHold && s.hands[i].gripDown && !(cfg.gripReel && s.webs[i].active);
  // Web hand-pull: yank a web hand back → launched toward its anchor (once per frame, like the hands).
  set(_chest, s.rig.position.x + s.headLocal.x, s.rig.position.y + s.headLocal.y - cfg.chestOffset, s.rig.position.z + s.headLocal.z);
  for (let i = 0; i < s.webs.length; i++) {
    s.pulls[i] = s.hands[i].connected ? applyWebPull(s.webs[i], s.rig, _chest, s.hands[i].tracker.velocity, cfg, frameDt) : 0;
  }
  // Gorilla hands run once per rendered frame (like the original), body physics at a fixed rate.
  s.planted = gorillaHands(s.rig, s.hands, s.headLocal, s.world, cfg, s.gorilla, frameDt);
  const fixed = 1 / cfg.physicsHz;
  s.accumulator += frameDt;
  let steps = 0;
  while (s.accumulator >= fixed && steps < cfg.maxSubstepsPerFrame) {
    physicsStep(s, fixed);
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
