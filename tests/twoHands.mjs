// Shared by slingshot.test.js and nunchucks.test.js: two hands, the carry rules and the combat rules, frame by frame like inGame.js.
import fs from 'node:fs';
import { CONFIG } from '../src/config.js';
import { createCombat, qRot } from '../src/weapons/combat.js';
import { createCarry } from '../src/weapons/carry.js';

export const sizes = Object.fromEntries(JSON.parse(fs.readFileSync(new URL('../assets/weapons/weapons.json', import.meta.url))).map((i) => [i.name, i]));
export const dt = 1 / 72, Q = () => ({ x: 0, y: 0, z: 0, w: 1 }), len = (a) => Math.hypot(a.x, a.y, a.z), sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
export function setup({ on = true, boxes = [], y = 1.3 } = {}) {
  const V = CONFIG.featureValues, log = [], W = V.weaponHold, origin = { x: 0, y: 0, z: 0 }, vel = { x: 0, y: 0, z: 0 };
  const combat = createCombat({ boxes, sizes, drop: CONFIG.weapons.drop, pan: W, on: (e) => log.push(e), chuck: on ? V.chuckSwing : null });
  const c = createCarry(combat, CONFIG.weapons, W, on ? V.slingPull : null), q = [Q(), Q()], at = [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }], move = { x: 0, y: 0, z: 0 };
  const h = [-0.3, 0.3].map((x) => ({ connected: true, gripDown: false, triggerDown: false, contact: false, gripPos: { x, y, z: -0.4 }, aimOrigin: { x: 0, y: 0, z: 0 }, aimDir: { x: 0, y: 1, z: 0 } }));
  const frame = (n = 1, each = null) => { for (let k = 0; k < n; k++) {
    if (each) each(k);
    for (const i of [0, 1]) c.input(i, h[i], { busy: false, taken: false, board: false, origin, vel });
    move.x = vel.x * dt; move.y = vel.y * dt; move.z = vel.z * dt; origin.x += move.x; origin.y += move.y; origin.z += move.z;
    for (const i of [0, 1]) { at[i].x = origin.x + h[i].gripPos.x; at[i].y = origin.y + h[i].gripPos.y; at[i].z = origin.z + h[i].gripPos.z; }
    for (const i of [0, 1]) c.hold(i, h[i], dt, at[i], c.stand(i, { ...q[i] }, at), h[i].triggerDown, move);
    c.draw?.(dt, at); combat.step(dt / 2); combat.step(dt / 2);
  } };
  const give = (i, name) => { frame(2); c.spawn(name, { ...h[i].gripPos }); h[i].gripDown = true; frame(2); };
  return { combat, c, h, q, at, frame, give, log, origin, vel, count: (t) => log.filter((e) => e.type === t).length, last: (t) => log.filter((e) => e.type === t).pop(), up: (i) => qRot(c.hands[i].q, { x: 0, y: 1, z: 0 }) };
}
