// v86: weapons held in different ways (carry.js, switch weaponHold), the web that lifts a weapon (fetch.js), blades in a pan, webs on the floor.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CONFIG } from '../src/config.js';
import { WEAPONS } from '../src/weapons/specs.js';
import { createCombat, qRot, qAxis } from '../src/weapons/combat.js';
import { createCarry } from '../src/weapons/carry.js';
import { createFetch } from '../src/weapons/fetch.js';
import { ground } from './v86ground.mjs';

const sizes = Object.fromEntries(JSON.parse(fs.readFileSync(new URL('../assets/weapons/weapons.json', import.meta.url))).map((i) => [i.name, i])), W = CONFIG.featureValues.weaponHold, dt = 1 / 72, Q = () => ({ x: 0, y: 0, z: 0, w: 1 }), O = { x: 0, y: 0, z: 0 };
function setup(ways = W) {
  const log = [], combat = createCombat({ sizes, drop: CONFIG.weapons.drop, pan: ways, on: (e) => log.push(e.type) }), c = createCarry(combat, CONFIG.weapons, ways), q = [Q(), Q()];
  const h = [-0.3, 0.3].map((x) => ({ connected: true, gripDown: false, triggerDown: false, contact: false, gripPos: { x, y: 1.2, z: -0.4 }, aimOrigin: O, aimDir: { x: 0, y: 1, z: 0 } })), at = [0, 1].map((i) => h[i].gripPos);
  // the weapon's middle as the game draws it: held at slide
  const frame = (n = 1, each) => { for (let k = 0; k < n; k++) { if (each) each(k); for (const i of [0, 1]) c.input(i, h[i], { busy: false, taken: false, origin: O, vel: O }); for (const i of [0, 1]) { const s = c.stand(i, { ...q[i] }, at), a = qRot(s, { x: 0, y: c.slots[i].slide, z: 0 }), g = at[i]; c.hold(i, h[i], dt, { x: g.x - a.x, y: g.y - a.y, z: g.z - a.z }, s, h[i].triggerDown, O); } combat.step(dt); } };
  const lay = (name, p, turn) => { const H = combat.createHand(); H.take(name); H.update(dt, p, turn, false); const i = H.toss({ ...O }); Object.assign(i, { how: 'bounce', dart: false, rest: true, calm: 1, t: 1, p: { x: p.x + qRot(turn, i.c).x, y: p.y + qRot(turn, i.c).y, z: p.z + qRot(turn, i.c).z } }); return i; };
  const blade = (i) => qRot(c.hands[i].q, { x: 0, y: 1, z: 0 });
  return { combat, c, h, q, at, frame, lay, blade, log };
}
const grab = (s, name, turn, i = 1) => { s.frame(2); s.lay(name, { ...s.at[i] }, turn); s.h[i].gripDown = true; s.frame(3); assert.equal(s.c.hands[i].name, name); };

test('a knife taken the other way round stays the other way round, the usual way stays usual', () => {
  let s = setup(); grab(s, 'combat_knife', qAxis(1, 0, 0, Math.PI)); assert.ok(s.blade(1).y < -0.95, 'blade down'); s = setup(); grab(s, 'combat_knife', Q()); assert.ok(s.blade(1).y > 0.95);
});
test('Trigger turns a blade round and back, a gun and the brass knuckles never', () => {
  const s = setup(); grab(s, 'combat_knife', Q()); s.h[1].triggerDown = true; s.frame(20); assert.ok(s.blade(1).y < -0.95); s.frame(30); assert.ok(s.blade(1).y < -0.95, 'once per press'); s.h[1].triggerDown = false; s.frame(2); s.h[1].triggerDown = true; s.frame(20); assert.ok(s.blade(1).y > 0.95);
  for (const n of ['glock', 'brass_knuckles', 'grenade']) { const g = setup(); grab(g, n, Q()); g.h[1].triggerDown = true; g.frame(20); assert.equal(g.c.slots[1].flip, false, n); }
});
test('it is held where you grab it, and never at the blade', () => {
  let s = setup(); s.frame(2); s.lay('baseball_bat', { x: 0.3, y: 1.02, z: -0.4 }, Q()); s.h[1].gripDown = true; s.frame(3); assert.ok(Math.abs(s.c.slots[1].slide - 0.18) < 0.03, `${s.c.slots[1].slide}`);
  s = setup(); s.frame(2); s.lay('katana', { x: 0.3, y: 0.9, z: -0.4 }, Q()); s.h[1].gripDown = true; s.frame(3); assert.ok(s.c.slots[1].slide <= WEAPONS.katana.from);
});
test('two hands: every long weapon and gun follows the line between the hands; letting go of the second goes back', () => {
  for (const name of ['baseball_bat', 'katana', 'sledgehammer', 'ak47', 'sniper']) {
    const s = setup(); grab(s, name, Q()); const gun = WEAPONS[name].use === 'gun', f = s.at[1]; s.at[0].x = f.x; s.at[0].y = f.y + (gun ? 0.03 : -0.1); s.at[0].z = f.z + (gun ? -0.28 : 0); s.frame(2); s.h[0].gripDown = true; s.frame(2); assert.equal(s.c.slots[0].help, s.c.slots[1], name); assert.equal(s.c.use[0], true);
    const spot = s.c.slots[0].spot, l = { x: spot.x, y: spot.y - s.c.slots[1].slide, z: spot.z }, L = Math.hypot(l.x, l.y, l.z); s.at[0].x = f.x + 0.2; s.at[0].y = f.y + 0.05; s.at[0].z = f.z - 0.1; s.frame(3);
    const a = qRot(s.c.hands[1].q, { x: l.x / L, y: l.y / L, z: l.z / L }), d = Math.hypot(0.2, 0.05, 0.1); assert.ok((a.x * 0.2 + a.y * 0.05 - a.z * 0.1) / d > 0.999, name);
    s.h[0].gripDown = false; s.frame(3); assert.equal(s.c.use[0], false); assert.ok(Math.abs(s.c.hands[1].q.w) > 0.999, 'back in one hand');
  }
});
test('from hand to hand: the first lets go, the second keeps it, with its shots left', () => {
  const s = setup(); grab(s, 'ak47', Q()); s.h[1].triggerDown = false; s.frame(2); s.h[1].triggerDown = true; s.frame(30); const left = s.c.hands[1].ammo; assert.ok(left < 30); s.h[1].triggerDown = false; Object.assign(s.at[0], { x: 0.3, y: 1.2, z: -0.6 }); s.frame(2); s.h[0].gripDown = true; s.frame(2); s.h[1].gripDown = false; s.frame(3);
  assert.equal(s.c.hands[0].name, 'ak47'); assert.equal(s.c.hands[1].name, null); assert.equal(s.c.hands[0].ammo, left); assert.equal(s.combat.items.length, 0); s.h[0].gripDown = false; s.frame(2); assert.equal(s.combat.items.length, 1);
});
test('switched off: one grip, one hand, Trigger does nothing to a blade', () => {
  const s = setup(null); grab(s, 'katana', qAxis(1, 0, 0, Math.PI)); assert.ok(s.blade(1).y > 0.95); Object.assign(s.at[0], { x: 0.3, y: 1.1, z: -0.4 }); s.h[0].gripDown = true; s.h[1].triggerDown = true; s.frame(10); assert.equal(s.c.use[0], false); assert.ok(s.blade(1).y > 0.95);
});
test('a thrown knife sticks in a held pan, goes along with it, and comes off when the pan is let go', () => {
  const s = setup(); grab(s, 'frying_pan', Q()); const pan = WEAPONS.frying_pan, y = 1.2 + (pan.from + pan.to) / 2, H = s.combat.createHand(); H.take('combat_knife'); H.update(dt, { x: 0.3, y: y - 0.05, z: -3 }, Q(), false); const n = H.toss({ x: 0, y: 1.2, z: 11 }); s.frame(30); assert.ok(n.inPan && n.stuck, 'sticks');
  const x = n.p.x; s.frame(20, () => { s.at[1].x += 0.02; }); assert.ok(n.p.x - x > 0.35, 'goes along'); s.h[1].gripDown = false; s.frame(5); assert.ok(!n.inPan && !n.stuck);
});
test('the web lifts a weapon and holds it; its end is always on the weapon; let go = it falls again', () => {
  const s = setup(), f = createFetch(s.combat, s.c, CONFIG.featureValues.webFetch), h = s.h[1], n = s.lay('sword', { x: 0, y: 0.05, z: -5 }, qAxis(1, 0, 0, Math.PI / 2)); for (let k = 0; k < 60; k++) s.combat.step(dt); const low = n.p.y, l = Math.hypot(n.p.x - 0.3, n.p.y - 1.2, n.p.z + 0.4);
  h.aimOrigin = { ...s.at[1] }; h.aimDir = { x: (n.p.x - 0.3) / l, y: (n.p.y - 1.2) / l, z: (n.p.z + 0.4) / l }; h.triggerPressed = h.triggerDown = true; const go = (c) => { for (let k = 0; k < c; k++) { f.input(1, h, true); h.triggerPressed = false; f.hold(1, h, dt, s.at[1], Q(), O); s.combat.step(dt); f.follow(s.at); const w = f.hands[1].web; if (w.active && f.hands[1].item) assert.deepEqual({ ...w.visualAnchor }, { ...n.p }); } };
  assert.equal(f.marked(1), null); go(1); assert.equal(f.marked(1), n); go(80); assert.ok(n.p.y - low > 0.18, `${n.p.y - low}`); h.triggerDown = false; go(80); assert.ok(n.p.y - low < 0.05); assert.equal(n.hover, null);
});
test('the mark stays on a weapon while the hand shakes, but a fast flyer must point well', () => {
  const s = setup(), f = createFetch(s.combat, s.c, CONFIG.featureValues.webFetch), h = s.h[1], n = s.lay('sword', { x: 0, y: 0.05, z: -20 }, Q()), aim = (deg) => { const l = Math.hypot(n.p.y, n.p.z), a = Math.asin(n.p.y / l), r = deg / 57.3; h.aimOrigin = { ...O }; h.aimDir = { x: Math.sin(r) * Math.cos(a), y: Math.sin(a), z: -Math.cos(r) * Math.cos(a) }; };
  aim(6); f.input(1, h, true); assert.equal(f.marked(1), null); aim(2); f.input(1, h, true); assert.equal(f.marked(1), n); aim(6); f.input(1, h, true); assert.equal(f.marked(1), n); aim(12); f.input(1, h, true); assert.equal(f.marked(1), null); aim(3.5); f.input(1, h, true, 18); assert.equal(f.marked(1), null);
});
test('a web on the floor you stand on + haul: low and quick to the spot, on the street as on a roof, any side, again and again', () => {
  for (const roof of [0, 20]) for (const o of [{}, { hands: [0, 1] }, { ahead: 1, side: 10 }]) { const r = ground(CONFIG, { roof, ...o }); assert.ok(+r.way > 9 && r.speed > 9 && r.top < 1.4 && r.start < 200, JSON.stringify(r)); }
  const near = ground(CONFIG, { ahead: 4 }); assert.ok(+near.way > 3 && +near.way < 8, JSON.stringify(near)); const five = ground(CONFIG, { repeat: 5, hands: [0, 1] }); assert.ok(five.top < 1.6 && five.speed > 13 && five.speed < 19, JSON.stringify(five));
  const still = ground(CONFIG, { pull: false, keep: true }); assert.equal(+still.way, 0); const off = { ...CONFIG, features: { ...CONFIG.features, groundPull: false } }; assert.ok(ground(off, {}).top > 2, 'as before when switched off');
});
