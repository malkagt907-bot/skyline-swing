// Taking, using, dropping and throwing the menu's weapons.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CONFIG } from '../src/config.js';
import { featureOn } from '../src/physics/features.js';
import { WEAPONS } from '../src/weapons/specs.js';
import { WEAPONS as LIST } from '../src/ui/weaponList.js';
import { createCombat } from '../src/weapons/combat.js';
import { createCarry } from '../src/weapons/carry.js';

const C = CONFIG.weapons, sizes = Object.fromEntries(JSON.parse(fs.readFileSync(new URL('../assets/weapons/weapons.json', import.meta.url))).map((i) => [i.name, i]));
const Q = { x: 0, y: 0, z: 0, w: 1 }, dt = 1 / 72;
function setup() {
  const log = [], origin = { x: 5, y: 0, z: 5 }, vel = { x: 0, y: 0, z: 0 }; let c; const combat = createCombat({ sizes, on: (e) => { log.push(e.type); if (e.type === 'catch') c.caught(e.at); } }); c = createCarry(combat, C);
  const hand = (x) => ({ connected: true, gripDown: false, triggerDown: false, contact: false, gripPos: { x, y: 1.2, z: -0.4 }, aimOrigin: { x: 5 + x, y: 1.2, z: 4.6 }, aimDir: { x: 0, y: 1, z: 0 } }), h = [hand(-0.25), hand(0.25)];
  const busy = [false, false], frame = (n = 1, move = { x: 0, y: 0, z: 0 }) => { for (let k = 0; k < n; k++) {
    origin.x += move.x; origin.y += move.y; origin.z += move.z;
    for (let i = 0; i < 2; i++) c.input(i, h[i], { busy: busy[i], taken: false, origin, vel });
    for (let i = 0; i < 2; i++) c.hold(i, h[i], dt, { x: origin.x + h[i].gripPos.x, y: origin.y + h[i].gripPos.y, z: origin.z + h[i].gripPos.z }, Q, h[i].triggerDown, move);
    combat.step(dt); } };
  const take = (name, i = 1) => { c.spawn(name, h[i].gripPos); h[i].gripDown = true; frame(20); }, count = (t) => log.filter((x) => x === t).length;
  const wave = (i, v, n = 8) => { for (let k = 0; k < n; k++) { h[i].gripPos.z -= v * dt; frame(); } };
  return { c, combat, h, log, busy, origin, vel, frame, take, count, wave };
}

test('every weapon on the menu exists, can be taken with Grip by either hand and leaves the other hand free', () => {
  for (const w of LIST) for (const i of [0, 1]) { const s = setup(); s.take(w.name, i); assert.equal(s.c.hands[i].name, w.name); assert.equal(s.c.use[i], true); assert.equal(s.c.use[1 - i], false); assert.equal(s.c.float, null); }
  assert.equal(s0().c.spawn('nothing', { x: 0, y: 0, z: 0 }), false);
});
const s0 = setup;
test('far away nothing is taken; pointing at it and Grip works; a hand with a web on keeps its web', () => {
  const s = setup(); s.c.spawn('ak47', { x: 0.25, y: 1.2, z: -1.2 }); s.h[1].gripDown = true; s.frame(); assert.equal(s.c.use[1], false);
  s.h[1].gripDown = false; s.frame(); s.h[1].aimDir = { x: 0, y: 0, z: -1 }; s.busy[1] = true; s.h[1].gripDown = true; s.frame(); assert.equal(s.c.use[1], false);
  s.h[1].gripDown = false; s.frame(); s.busy[1] = false; s.h[1].gripDown = true; s.frame(); assert.equal(s.c.hands[1].name, 'ak47');
});
test('Trigger shoots only the held gun, and not from the squeeze that was there when you took it', () => {
  const s = setup(); s.h[1].triggerDown = true; s.take('glock'); assert.equal(s.count('shoot'), 0);
  s.h[1].triggerDown = false; s.frame(); s.h[1].triggerDown = true; s.frame(5); assert.equal(s.count('shoot'), 1);
  s.h[0].triggerDown = true; s.frame(5); assert.equal(s.count('shoot'), 1);
});
test('a calm hand drops it, it lies on the ground and can be picked up again', () => {
  const s = setup(); s.take('banana'); s.h[1].gripDown = false; s.frame(120); assert.equal(s.c.use[1], false); assert.equal(s.count('catch'), 0);
  const i = s.combat.items[0]; assert.ok(i.p.y < 0.2, String(i.p.y)); assert.ok(Math.hypot(i.p.x - 5.25, i.p.z - 4.6) < 0.4);
  s.h[1].gripPos = { x: i.p.x - 5, y: i.p.y, z: i.p.z - 5 }; s.frame(); s.h[1].gripDown = true; s.frame(); assert.equal(s.c.hands[1].name, 'banana'); assert.equal(s.combat.items.length, 0);
});
test('from the ground the drawn hand counts: your real hand may be under the floor', () => {
  const s = setup(); s.take('sword'); s.h[1].gripDown = false; s.frame(150); const i = s.combat.items[0], o = { busy: false, taken: false, origin: s.origin, vel: s.vel };
  s.h[1].gripPos.y = -0.3; s.c.hold(1, s.h[1], dt, { x: i.p.x, y: 0.07, z: i.p.z }, Q, false, { x: 0, y: 0, z: 0 }); s.h[1].gripDown = true; s.c.input(1, s.h[1], o); assert.equal(s.c.hands[1].name, 'sword');
});
test('a quick hand throws it ahead, with your own speed on top, never faster than the weapon flies', () => {
  for (const [name, v] of [['kunai', 5], ['baseball_bat', 5], ['ak47', 4], ['shuriken', 30]]) {
    const s = setup(); s.take(name); s.wave(1, v); s.vel.x = 7; s.h[1].gripDown = false; for (let i = 0; i < 2; i++) s.c.input(i, s.h[i], { busy: false, taken: false, origin: s.origin, vel: s.vel });
    const i = s.combat.items[0]; assert.ok(Math.abs(i.vel.x - 7) < 0.01); assert.ok(-i.vel.z > Math.min(v, WEAPONS[name].throw.speed) * 0.99 && -i.vel.z <= WEAPONS[name].throw.speed + 0.01, name + ' ' + i.vel.z);
  }
});
test('flying fast with a bat in a calm hand is no swing; a real swing is', () => {
  const s = setup(); s.take('baseball_bat'); s.frame(60, { x: 0, y: 0, z: -20 * dt }); assert.equal(s.count('whoosh'), 0); s.wave(1, 7, 6); assert.ok(s.count('whoosh') >= 1);
});
test('after a star Grip gives the next one, but not when the hand holds a wall, and not for ever', () => {
  const go = (contact, wait) => { const s = setup(); s.take('shuriken'); s.wave(1, 6); s.h[1].gripDown = false; s.frame(wait); s.h[1].contact = contact; s.h[1].gripDown = true; s.frame(); return s.c.hands[1].name; };
  assert.equal(go(false, 10), 'shuriken'); assert.equal(go(true, 10), null); assert.equal(go(false, 72 * 4), null);
});
test('a thrown banana comes back into the hand', () => {
  const s = setup(); s.take('banana'); s.wave(1, 6); s.h[1].gripDown = false; s.frame(5); s.frame(200); assert.equal(s.count('catch'), 1); s.h[1].gripDown = true; s.frame(); assert.equal(s.c.hands[1].name, 'banana');
});
test('a lit grenade keeps burning when it is dropped and picked up', () => {
  const s = setup(); s.take('grenade'); s.h[1].triggerDown = true; s.frame(30); s.h[1].gripDown = false; s.frame(60); const i = s.combat.items[0], left = i.fuse; assert.ok(left < 2.4 && left > 0);
  s.h[1].gripPos = { x: i.p.x - 5, y: i.p.y, z: i.p.z - 5 }; s.frame(); s.h[1].gripDown = true; s.frame(); assert.ok(s.c.hands[1].armed <= left); s.frame(200); assert.equal(s.count('boom'), 1);
});
test('a lost controller lets go; a forgotten weapon goes away by itself; then nothing is left to do', () => {
  const s = setup(); s.take('sword'); s.h[1].connected = false; s.frame(); assert.equal(s.c.use[1], false); s.frame(72 * 12); assert.ok(s.c.idle());
  s.c.spawn('axe', { x: 0, y: 1, z: 0 }); assert.equal(s.c.floatFor(C.floatTime - 1), null); assert.equal(s.c.floatFor(2).name, 'axe'); assert.ok(s.c.idle());
});
test('own switch, off in the comparison mode, and no number of it reaches the movement', () => {
  assert.equal(CONFIG.features.weapons, true); assert.equal(featureOn({ ...CONFIG, v27Mode: true }, 'weapons'), false); assert.equal(CONFIG.featureValues.weapons, undefined);
});
