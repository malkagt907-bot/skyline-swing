// The whole player simulation for one frame (PURE). Used by main.js AND the Node tests, so the
// tests exercise exactly what runs on the headset.
//
// state = { rig, hands:[left,right], webs:[left,right], world, cfg, headLocal:{x,y,z}, accumulator }
// Order per fixed step: gravity/drag/integrate → webs (rope + reel) → hands (push) → body collision.

import { v3, set } from './vec.js';
import { updateHandTracker } from './handTracker.js';
import { integrateBody, collideBody } from './locomotion.js';
import { createGorillaState, gorillaHands } from './gorilla.js';
import { applyWeb } from './web.js';

export function createSimState(rig, hands, webs, world, cfg) {
  return { rig, hands, webs, world, cfg, headLocal: v3(0, 1.6, 0), accumulator: 0, planted: 0,
    gorilla: createGorillaState(cfg.handVelocitySmoothingFrames) };
}

const _chest = v3();

export function physicsStep(s, dt) {
  const { rig, hands, webs, world, cfg } = s;
  // Floor friction is off while a taut web is pulling you (you slide instead of being braked).
  rig.webPull = webs[0].taut || webs[1].taut;
  integrateBody(rig, cfg, dt);
  set(_chest, rig.position.x + s.headLocal.x, rig.position.y + s.headLocal.y - cfg.chestOffset, rig.position.z + s.headLocal.z);
  for (let i = 0; i < webs.length; i++) applyWeb(webs[i], rig, _chest, hands[i].gripDown, cfg, dt);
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
  // Grip on a hand with no web = hold on to walls (grip with a web = reel in).
  for (let i = 0; i < s.hands.length; i++) s.hands[i].holdGrip = cfg.gripHold && s.hands[i].gripDown && !s.webs[i].active;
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
  return steps;
}
