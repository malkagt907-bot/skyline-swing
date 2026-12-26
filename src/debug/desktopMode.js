// Desktop debug mode: mouse/keyboard fake two hands so the game runs in a normal browser.
//   Click canvas → capture mouse. Mouse = look (aim = screen center).
//   Left/Right mouse = left/right trigger (web). Q/E = left/right grip. Shift+G = pull hands back = web throw (v21).
//   F / V = hands down / up, T / G = hands forward / back (hold Shift = fast, like a hard push).
//   J = scripted JUMP stroke (both hands push the floor), K = scripted RUN stroke (hold to repeat).
//   WASD = walk like you would in your real room. N = noclip fly (Space / C up/down).
//   X = swing jump (A/X on the controllers, in the air with a web on). R = respawn, H = toggle perf HUD.
//   P = pull the slingshot with the empty hand while held, let go = shoot. O = whirl the nunchucks while held. (Hold Q / E to keep the weapon.)
//   Y = menu board (Y / B on the controllers). Point at it + mouse button = press; aim at its handle + hold Q / E = take it, let go while turning = throw it.

import { CONFIG } from '../config.js';
import { setHandButtons } from '../rig.js';

// Hand height that just touches the floor when standing: eye - 0.4 + reach = handRadius
const TOUCH = () => CONFIG.handRadius + 0.4 - CONFIG.desktopEyeHeight + 0.02;
const STROKES = {
  // keyframes [time, reach, fwd]
  jump: () => [[0, null, 0.35], [0.25, TOUCH(), 0.35], [0.37, TOUCH() - 0.5, 0.35], [0.65, -0.1, 0.35]],
  run: () => [[0, null, 0.35], [0.2, TOUCH(), 0.5], [0.38, TOUCH() - 0.06, -0.2], [0.55, -0.1, 0.35]],
};

export function createDesktopMode(canvas, camera, rig, hands) {
  const keys = new Set();
  const pressed = new Set(); // one-frame key edges
  let yaw = 0, pitch = 0, reach = 0, fwd = 0.35, noclip = false;
  let mouseL = false, mouseR = false;
  const forced = { trigger: [false, false], thumb: [false, false], grip: [false, false] }; // debug API (console / scripts)
  let pullAt = null, tools = null, pullT = 0, whirlT = 0;   // tools() = what the hands hold (weapons/inGame.js toTry), for the keys P and O
  let stroke = null, strokeT = 0, strokeFrom = 0;

  canvas.addEventListener('click', () => { if (document.pointerLockElement !== canvas) canvas.requestPointerLock?.(); });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener('mousemove', (e) => {
    if (document.pointerLockElement !== canvas) return;
    yaw -= e.movementX * CONFIG.desktopMouseSensitivity;
    pitch -= e.movementY * CONFIG.desktopMouseSensitivity;
    pitch = Math.max(-1.5, Math.min(1.5, pitch));
  });
  document.addEventListener('mousedown', (e) => {
    if (document.pointerLockElement !== canvas) return;
    if (e.button === 0) mouseL = true;
    if (e.button === 2) mouseR = true;
  });
  document.addEventListener('mouseup', (e) => {
    if (e.button === 0) mouseL = false;
    if (e.button === 2) mouseR = false;
  });
  addEventListener('keydown', (e) => { if (!keys.has(e.code)) pressed.add(e.code); keys.add(e.code); });
  addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('blur', () => { keys.clear(); mouseL = mouseR = false; });

  function resetCamera() {
    camera.position.set(0, CONFIG.desktopEyeHeight, 0);
    camera.rotation.set(pitch, yaw, 0, 'YXZ');
  }
  resetCamera();

  function runStroke(dt) {
    strokeT += dt;
    const kf = stroke;
    let i = 0;
    while (i < kf.length - 2 && strokeT > kf[i + 1][0]) i++;
    const a = kf[i], b = kf[i + 1];
    const t = Math.min(1, Math.max(0, (strokeT - a[0]) / (b[0] - a[0])));
    const ra = a[1] ?? strokeFrom;
    reach = ra + (b[1] - ra) * t;
    fwd = a[2] + (b[2] - a[2]) * t;
    if (strokeT >= kf[kf.length - 1][0]) stroke = null;
  }

  /** Returns one-frame actions { respawn, toggleHud }. */
  function update(dt) {
    camera.position.set(0, CONFIG.desktopEyeHeight, 0);
    camera.rotation.set(pitch, yaw, 0, 'YXZ');
    if (pressed.has('KeyN')) { noclip = !noclip; rig.velocity.x = rig.velocity.y = rig.velocity.z = 0; }

    // Walk (or fly in noclip)
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
    let mx = 0, mz = 0, my = 0;
    if (keys.has('KeyW')) { mx += fx; mz += fz; }
    if (keys.has('KeyS')) { mx -= fx; mz -= fz; }
    if (keys.has('KeyD')) { mx += rx; mz += rz; }
    if (keys.has('KeyA')) { mx -= rx; mz -= rz; }
    const s = (noclip ? CONFIG.desktopMoveSpeed * 2 : 1.4) * dt;
    rig.position.x += mx * s; rig.position.z += mz * s;
    if (noclip) {
      if (keys.has('Space')) my += 1;
      if (keys.has('KeyC')) my -= 1;
      rig.position.y = Math.max(0, rig.position.y + my * s);
    }

    // Hands: manual keys or a scripted stroke
    if (!stroke && (pressed.has('KeyJ'))) { stroke = STROKES.jump(); strokeT = 0; strokeFrom = reach; }
    if (!stroke && keys.has('KeyK')) { stroke = STROKES.run(); strokeT = 0; strokeFrom = reach; }
    if (stroke) runStroke(dt);
    else {
      const rs = CONFIG.desktopHandReachSpeed * (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 3 : 1) * dt;
      if (keys.has('KeyF')) reach = Math.max(-1.7, reach - rs);
      if (keys.has('KeyV')) reach = Math.min(0.6, reach + rs);
      if (keys.has('KeyT')) fwd = Math.min(0.8, fwd + rs);
      if (keys.has('KeyG')) fwd = Math.max(-0.4, fwd - rs);
    }

    const cp = Math.cos(pitch);
    const ax = -Math.sin(yaw) * cp, ay = Math.sin(pitch), az = -Math.cos(yaw) * cp;
    for (const h of hands) {
      const lx = (h.side === 'left' ? -1 : 1) * 0.22;
      // rig-local = camera pos + right*lx + up*(-0.4 + reach) + forward*fwd
      h.gripPos.x = rx * lx + fx * fwd;
      h.gripPos.y = CONFIG.desktopEyeHeight - 0.4 + reach;
      h.gripPos.z = rz * lx + fz * fwd;
      // Aim from the eye (screen center) so the crosshair is exact.
      h.aimOrigin.x = rig.position.x; h.aimOrigin.y = rig.position.y + CONFIG.desktopEyeHeight; h.aimOrigin.z = rig.position.z;
      h.aimDir.x = ax; h.aimDir.y = ay; h.aimDir.z = az;
      h.connected = true;
    }
    // P: the empty hand goes to the pouch, takes it and pulls back. O: small quick circles with the nunchucks
    let grab = -1; const T = tools && (keys.has('KeyP') || keys.has('KeyO')) ? tools() : null;
    if (T && T.sling >= 0 && keys.has('KeyP')) {
      pullT += Math.min(dt, 0.045); const i = 1 - T.sling, g = hands[i].gripPos; if (pullT < 0.2) { g.x = T.pouch.x; g.y = T.pouch.y; g.z = T.pouch.z; pullAt = { ...T.pouch }; } else { const b = Math.min(1, (pullT - 0.2) / 0.6) * 0.16, o = hands[T.sling].gripPos; o.x += ax * b * 1.9; o.y += ay * b * 1.9; o.z += az * b * 1.9; g.x = pullAt.x - ax * b; g.y = pullAt.y - ay * b; g.z = pullAt.z - az * b; } if (pullT > 0.1) grab = i;
    } else pullT = 0;
    if (T && T.chuck >= 0 && keys.has('KeyO')) { whirlT += dt; const g = hands[T.chuck].gripPos, a = whirlT * 16.5, r = 0.09 * Math.min(1, whirlT * 3); g.x += fx * Math.cos(a) * r; g.z += fz * Math.cos(a) * r; g.y += Math.sin(a) * r; } else whirlT = 0;
    setHandButtons(hands[0], mouseL || forced.trigger[0] ? 1 : 0, keys.has('KeyQ') || grab === 0 || forced.grip[0] ? 1 : 0, keys.has('KeyX'), false);
    for (let i = 0; i < 2; i++) hands[i].thumb = keys.has('KeyX') || keys.has('KeyB') || forced.thumb[i] ? 1 : 0;   // B = thumb (drawn fingers only)
    setHandButtons(hands[1], mouseR || forced.trigger[1] ? 1 : 0, keys.has('KeyE') || grab === 1 || forced.grip[1] ? 1 : 0, keys.has('KeyX'), false);

    for (const h of hands) { if (h.turn) h.turn.copy(camera.quaternion); else h.turn = camera.quaternion.clone(); }
    const actions = { respawn: pressed.has('KeyR'), toggleHud: pressed.has('KeyH'), menu: pressed.has('KeyY') };
    pressed.clear();
    return actions;
  }

  // Debug API, e.g. game.desktop.look(-60, 30); game.desktop.trigger(1, true)
  const debug = {
    tools(f) { tools = f; },
    key(code, on) { if (on) { if (!keys.has(code)) pressed.add(code); keys.add(code); } else keys.delete(code); },
    look(yawDeg, pitchDeg) { yaw = yawDeg * Math.PI / 180; pitch = pitchDeg * Math.PI / 180; },
    trigger(i, on) { forced.trigger[i] = on; },
    thumb(i, on) { forced.thumb[i] = on; },
    grip(i, on) { forced.grip[i] = on; },
  };
  return { update, resetCamera, ...debug, get noclip() { return noclip; } };
}
