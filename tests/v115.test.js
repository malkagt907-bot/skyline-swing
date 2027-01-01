// v115 (two Quest videos): a child was thrown 15 m and lay there floating, monkeys stood on the lake, one push hit again in every picture, flicker under the portal, blurry while swinging.
import test from 'node:test'; import assert from 'node:assert/strict';
import { rigs } from './folkRigs.mjs'; import { createCombat } from '../src/weapons/combat.js'; import { CONFIG } from '../src/config.js'; import { createNpcs } from '../src/island/npcSim.js';
import { CityWorld } from '../src/city/world.js'; import { flat, settle } from '../src/city/settle.js';
const F = CONFIG.featureValues, dt = 1 / 120;
function one(name) { const c = createCombat({ boxes: [], sizes: {}, on() {}, random: () => 0.5, drop: CONFIG.weapons.drop, floor: 0, doll: F.folkDoll, blade: F.folkBlade, hands: F.folkGrab }), { rig, w } = rigs[name] || rigs.dad_green, size = 0.9 * w.fit; return { c, n: c.addNpc({ name, x: 0, z: 0, h: w.height * size, yaw: 0, rig, size }) }; }
/** Your arm stays on the monkey for 0.25 s, as in a real swipe. */
const swipe = (c, n, speed) => { for (let t = 0; t < 0.25; t += 1 / 72) { c.nudge(n, { x: 1, z: 0 }, speed, 0, true); c.step(dt); c.step(dt); } for (let t = 0; t < 3; t += dt) c.step(dt); };
test('children are never knocked over, only step aside', () => { for (const k of ['kid_cap', 'girl_bow']) { const { c, n } = one(k); assert.ok(n.child); swipe(c, n, 12); assert.equal(n.state, 'stand'); assert.ok(Math.abs(n.p.x) < 1.5, `${k} went ${n.p.x} m`); c.bodies.flop(n, { x: 9, y: 3, z: 0 }, n.p); c.bodies.toss(n, { x: 9, y: 3, z: 0 }); assert.equal(n.state, 'stand'); } });
test('a grown-up: one swipe is one blow, it does not fly across the park', () => { const { c, n } = one('dad_green'); let far = 0; swipe(c, n, 12); far = Math.hypot(n.p.x, n.p.z); assert.ok(far > 0.5 && far < 6, `flew ${far.toFixed(1)} m`); });
test('nobody is pushed onto the water: it stops at the shore', () => { const { c, n } = one('dad_green'); c.bodies.wet = (x) => x > 0.6; for (let k = 0; k < 200; k++) { c.nudge(n, { x: 1, z: 0 }, 2, 0.01); c.step(dt); } assert.ok(n.p.x <= 0.6, 'at ' + n.p.x); });
test('models whose foot lies exactly in the floor are found and lifted', () => {
  const w = new CityWorld(); w.base(0, 0).box(0, 0, 0, 10, 1, 10, { t: 'plain' }); w.prefab('foot', { base: (b) => b.box(0, -0.2, 0, 2, 0.2, 2, { t: 'plain' }) }); w.put('foot', 0, 1, 0); assert.equal(flat(w).length, 1); settle(w); assert.equal(flat(w).length, 0); assert.ok([...w.items.values()][0].list[0].y < 1.1);
});
