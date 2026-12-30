// Fly mode (desktop only): look at the map fast, like a free camera. No physics, no portals.
//   M = fly on/off (or open the game with ?fly in the link) · mouse = look (click to capture)
//   W/S = forward/back where you look (also up/down) · A/D = sideways · Space / C = straight up / down
//   Shift = 3× faster · mouse wheel = slower / faster
//   1–6 = jump to: arrival roof, tower, plaza, lighthouse, park, lobby · 0 = high view over the whole city
// Turning fly off drops you where you are (you fall and land; there is no fall damage).

import { CONFIG } from '../config.js';
import { setHandButtons } from '../rig.js';

export function createFlyMode(canvas, camera, rig, hands, map, desktop) {
  const F = CONFIG.city.fly;
  const keys = new Set();
  let active = false, yaw = 0, pitch = 0, speed = F.speed, toggled = false, jump = null;
  const vel = { x: 0, y: 0, z: 0 };

  // Places to jump to: [x, y, z, look yaw°, look pitch°]
  const spots = {};
  const c = map.city;
  if (c) {
    const L = c.landmarks, s = c.spawn, t = L.tower, lh = L.lighthouse;
    spots.Digit1 = [s.x, s.y + 2, s.z + 5, 0, 3];
    spots.Digit2 = [t.x + 60, 120, t.z + 60, 45, -15];
    spots.Digit3 = [L.plaza.x - 50, 8, L.plaza.z, -90, 10];
    spots.Digit4 = [lh.x + 50, 25, lh.z + 10, -100, -5];
    spots.Digit5 = [L.lagoon.x + 60, 30, L.lagoon.z + 60, 45, -18];
    const at = (cx, cy, cz, tx, ty, tz) => [cx, cy, cz, Math.atan2(cx - tx, cz - tz) * 180 / Math.PI, Math.atan2(ty - cy, Math.hypot(tx - cx, tz - cz)) * 180 / Math.PI];
    if (L.stadium) spots.Digit7 = at(L.stadium.x - 90, 55, L.stadium.z + 60, L.stadium.x, 0, L.stadium.z);
    if (L.fair) spots.Digit8 = at(L.fair.x + 60, 22, L.fair.z + 45, L.fair.x, 14, L.fair.z);
    if (L.airfield) spots.Digit9 = at(L.airfield.x + 20, 55, L.airfield.z + 120, L.airfield.x + 10, 0, L.airfield.z - 10);
    spots.Digit0 = [-80, 330, 460, 0, -40];
  }
  if (map.lobby) spots.Digit6 = [map.lobby.spawn.x, 1, map.lobby.spawn.z, 0, 5];
  else spots.Digit6 = [map.spawn.x, map.spawn.y + 1, map.spawn.z, 0, 0];

  const hint = document.createElement('div');
  hint.style.cssText = 'position:fixed;left:50%;bottom:72px;transform:translateX(-50%);padding:8px 14px;border-radius:8px;' +
    'background:rgba(17,24,32,.8);color:#f3ece4;font:13px/1.5 system-ui,sans-serif;text-align:center;display:none;pointer-events:none';
  hint.innerHTML = '<b>FLY MODE</b> · <b>WASD</b> fly · mouse look (click first) · <b>Space</b>/<b>C</b> up/down · <b>Shift</b> fast · wheel = speed<br>' +
    '<b>1</b> roof · <b>2</b> tower · <b>3</b> plaza · <b>4</b> lighthouse · <b>5</b> lagoon · <b>6</b> lobby · <b>7</b> stadium · <b>8</b> fair · <b>9</b> airfield · <b>0</b> whole city · <b>M</b> stop flying';
  document.body.appendChild(hint);

  function setActive(on) {
    if (on === active) return;
    active = on;
    hint.style.display = on ? 'block' : 'none';
    if (on) {   // start from where the normal camera looks
      yaw = camera.rotation.y; pitch = camera.rotation.x;
      vel.x = vel.y = vel.z = 0;
      rig.velocity.x = rig.velocity.y = rig.velocity.z = 0;
    } else {
      desktop.look(yaw * 180 / Math.PI, pitch * 180 / Math.PI);
      rig.velocity.x = rig.velocity.y = rig.velocity.z = 0;
    }
    toggled = true;
  }

  addEventListener('keydown', (e) => {
    if (e.code === 'KeyM' && !e.repeat) setActive(!active);
    else if (active && spots[e.code]) jump = spots[e.code];
    keys.add(e.code);
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('blur', () => keys.clear());
  document.addEventListener('mousemove', (e) => {
    if (!active || document.pointerLockElement !== canvas) return;
    yaw -= e.movementX * CONFIG.desktopMouseSensitivity;
    pitch = Math.max(-1.55, Math.min(1.55, pitch - e.movementY * CONFIG.desktopMouseSensitivity));
  });
  addEventListener('wheel', (e) => {
    if (!active) return;
    speed = Math.max(F.minSpeed, Math.min(F.maxSpeed, speed * (e.deltaY > 0 ? 0.8 : 1.25)));
  }, { passive: true });

  /** One frame of flying. Returns the same actions shape as desktop.update. */
  function update(dt) {
    camera.position.set(0, CONFIG.desktopEyeHeight, 0);
    camera.rotation.set(pitch, yaw, 0, 'YXZ');
    if (jump) {
      rig.position.x = jump[0]; rig.position.y = jump[1]; rig.position.z = jump[2];
      yaw = jump[3] * Math.PI / 180; pitch = jump[4] * Math.PI / 180;
      vel.x = vel.y = vel.z = 0; jump = null;
    }
    const cp = Math.cos(pitch);
    const fx = -Math.sin(yaw) * cp, fy = Math.sin(pitch), fz = -Math.cos(yaw) * cp;   // look direction
    const rx = Math.cos(yaw), rz = -Math.sin(yaw);
    let mx = 0, my = 0, mz = 0;
    if (keys.has('KeyW')) { mx += fx; my += fy; mz += fz; }
    if (keys.has('KeyS')) { mx -= fx; my -= fy; mz -= fz; }
    if (keys.has('KeyD')) { mx += rx; mz += rz; }
    if (keys.has('KeyA')) { mx -= rx; mz -= rz; }
    if (keys.has('Space')) my += 1;
    if (keys.has('KeyC')) my -= 1;
    const l = Math.hypot(mx, my, mz) || 1;
    const v = speed * (keys.has('ShiftLeft') || keys.has('ShiftRight') ? F.fastMultiplier : 1);
    const k = 1 - Math.exp(-dt / F.smoothing);   // ease in/out (no jerky starts)
    vel.x += (mx / l * v - vel.x) * k; vel.y += (my / l * v - vel.y) * k; vel.z += (mz / l * v - vel.z) * k;
    rig.position.x += vel.x * dt; rig.position.y = Math.max(0, rig.position.y + vel.y * dt); rig.position.z += vel.z * dt;
    rig.velocity.x = rig.velocity.y = rig.velocity.z = 0;
    for (const h of hands) setHandButtons(h, 0, 0, false, false);   // no webs while flying
    return { respawn: false, toggleHud: false };
  }

  if (typeof location !== 'undefined' && /[?&]fly(?![\w-])/.test(location.search)) { setActive(true); jump = spots.Digit0 || spots.Digit6; }

  return {
    update,
    get active() { return active; },
    get speed() { return speed; },
    /** Debug: fly to [x, y, z, yaw°, pitch°] (turns fly on). e.g. game.fly.goTo([0, 40, 0, 0, -20]) */
    goTo(spot) { setActive(true); jump = spot; },
    /** true once after fly was switched on or off */
    takeToggle() { const t = toggled; toggled = false; return t; },
  };
}
