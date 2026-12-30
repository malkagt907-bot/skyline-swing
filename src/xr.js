// WebXR controllers: grip pose (physical hand), target-ray pose (aiming), buttons, haptics.
// Writes into the shared hand objects from rig.js so the game never cares if input is VR or desktop.

import * as THREE from 'three';
import { XRControllerModelFactory } from 'three/addons/webxr/XRControllerModelFactory.js';
import { setHandButtons } from './rig.js';
import { CONFIG } from './config.js';

// Quest Touch (xr-standard mapping): 0 trigger, 1 squeeze, 3 stick press, 4 A/X, 5 B/Y
const BTN_TRIGGER = 0, BTN_GRIP = 1, BTN_PRIMARY = 4, BTN_SECONDARY = 5;

const _q = new THREE.Quaternion();
const _p = new THREE.Vector3();
const _d = new THREE.Vector3();

export function setupXR(renderer, rigGroup, hands, { onGripConnected } = {}) {
  const factory = new XRControllerModelFactory();
  const slots = [0, 1].map((i) => {
    const ray = renderer.xr.getController(i);
    const grip = renderer.xr.getControllerGrip(i);
    grip.add(factory.createControllerModel(grip));
    rigGroup.add(ray, grip);
    const slot = { ray, grip, source: null, hand: null };
    ray.addEventListener('connected', (e) => {
      slot.source = e.data;
      slot.hand = hands[e.data.handedness] || null;
      if (slot.hand) slot.hand.connected = true; slot.lost = null;
      onGripConnected?.(e.data.handedness, grip);
    });
    ray.addEventListener('disconnected', () => {
      if (slot.hand) { slot.hand.connected = false; slot.hand.gripTurn = null; slot.lost = slot.hand; }
      slot.source = null; slot.hand = null;
    });
    return slot;
  });

  // yOffset: how far the body is lowered (gorilla height). Grip positions are made relative to the
  // physics rig, which stands on the virtual floor; the tracking space itself sits yOffset below it.
  function update(yOffset = 0) {
    for (const s of slots) {
      const h = s.hand, gp = s.source?.gamepad;
      if (s.lost && !s.lost.connected) setHandButtons(s.lost, 0, 0, false, false);   // a controller that went away holds no button any more
      if (!h || !gp) continue;
      h.gripPos.x = s.grip.position.x; h.gripPos.y = s.grip.position.y - yOffset; h.gripPos.z = s.grip.position.z;
      s.ray.getWorldPosition(_p);
      s.ray.getWorldQuaternion(_q);
      _d.set(0, 0, -1).applyQuaternion(_q);
      h.aimOrigin.x = _p.x; h.aimOrigin.y = _p.y; h.aimOrigin.z = _p.z;
      h.aimDir.x = _d.x; h.aimDir.y = _d.y; h.aimDir.z = _d.z;
      if (h.turn) h.turn.copy(_q); else h.turn = _q.clone();   // how the hand is turned (the menu board follows it while you hold it)
      s.grip.getWorldQuaternion(_q); if (h.gripTurn) h.gripTurn.copy(_q); else h.gripTurn = _q.clone();   // how your fist is turned (what you hold stands in it)
      const b = gp.buttons;
      setHandButtons(h,
        b[BTN_TRIGGER]?.value ?? 0,
        b[BTN_GRIP]?.value ?? 0,
        !!b[BTN_PRIMARY]?.pressed,
        !!b[BTN_SECONDARY]?.pressed);
      // finger controls (render only): the buttons feel a finger that only rests on them
      const p1 = b[BTN_PRIMARY], p2 = b[BTN_SECONDARY];
      h.thumb = p1?.pressed || p2?.pressed ? 1 : p1?.touched || p2?.touched ? CONFIG.handAnim.thumbRest : 0;
      h.indexTouch = b[BTN_TRIGGER]?.touched ? 1 : 0;
    }
  }

  /** Haptic pulse on one hand. intensity 0..1, duration ms. Scaled by CONFIG.hapticsStrength. */
  function pulse(side, intensity, ms) {
    const k = intensity * CONFIG.hapticsStrength;
    if (k <= 0) return;
    for (const s of slots) {
      if (s.source?.handedness !== side) continue;
      s.source.gamepad?.hapticActuators?.[0]?.pulse?.(Math.min(1, k), ms);
    }
  }

  return { update, pulse };
}
