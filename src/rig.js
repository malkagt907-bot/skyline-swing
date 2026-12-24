// Player rig state (PURE). The rig is the physics body: position = your real-world floor origin
// in the game world. Headset and controllers are tracked relative to it.

import { v3, set } from './physics/vec.js';
import { createHandTracker, resetHandTracker } from './physics/handTracker.js';
import { createHandContact } from './physics/locomotion.js';

export function createHand(side, smoothingFrames) {
  return {
    side,                  // 'left' | 'right'
    connected: false,
    gripPos: v3(),         // rig-local grip position (physical hand)
    aimOrigin: v3(),       // world-space target-ray origin (for webs)
    aimDir: v3(0, 0, -1),  // world-space target-ray direction (unit)
    trigger: 0, grip: 0,   // analog 0..1
    thumb: 0, indexTouch: 0,   // for the drawn fingers only: thumb on A/B (X/Y) 0 / touching / pressed 1; finger resting on Trigger
    triggerDown: false, gripDown: false,
    triggerPressed: false, triggerReleased: false, // one-frame edges
    primaryPressed: false,   // A / X (one-frame edge)
    secondaryPressed: false, // B / Y (one-frame edge)
    tracker: createHandTracker(smoothingFrames),
    ...createHandContact(), // contact, anchor, normal, justHit, hitSpeed (physics)
  };
}

/** Update analog + edge state from raw values. Call once per rendered frame. */
export function setHandButtons(h, trigger, grip, primary, secondary) {
  const tDown = trigger > 0.5, gDown = grip > 0.5;
  h.triggerPressed = tDown && !h.triggerDown;
  h.triggerReleased = !tDown && h.triggerDown;
  h.primaryPressed = primary && !h._primary;
  h.secondaryPressed = secondary && !h._secondary;
  h.trigger = trigger; h.grip = grip;
  h.triggerDown = tDown; h.gripDown = gDown;
  h._primary = primary; h._secondary = secondary;
}

export function createRig(spawn) {
  return { position: v3(spawn.x, spawn.y, spawn.z), velocity: v3(), grounded: false };
}

export function respawnRig(rig, spawn, hands) {
  set(rig.position, spawn.x, spawn.y, spawn.z);
  set(rig.velocity, 0, 0, 0);
  for (const h of hands) { resetHandTracker(h.tracker); h.contact = false; h.fresh = true; h.grabbing = false; }
}
