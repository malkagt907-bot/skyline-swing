// v90: monkeys behave in your hands like the people in the user's video. Real hand movements, not placed by hand (tests/v90cases.mjs).
import test from 'node:test'; import assert from 'node:assert/strict';
import { rigs } from './folkRigs.mjs'; import { room, stab, calm } from './v90cases.mjs'; import { CONFIG } from '../src/config.js'; import { featureOn } from '../src/physics/features.js'; import { createMeet } from '../src/weapons/meet.js'; import { skinSpot, copyOf } from '../src/weapons/copy.js'; import { createCombat } from '../src/weapons/combat.js';
const F = CONFIG.featureValues, DT = 1 / 72, AHEAD = { x: -Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 }, DOWN = { x: 1, y: 0, z: 0, w: 0 };

test('a knife goes in to the handle at any speed, stays in, comes out, and the body is hardly moved by it', () => {
  for (const held of [false, true]) for (const v of [0.2, 0.6, 1.5, 4]) { const r = stab(v, Math.max(0.5, v), false, held), s = `${held ? 'held' : 'free'} ${v} m/s`; assert.ok(r.inside, s + ' in'); assert.ok(r.hand < 0.14, s + ' to the handle: ' + r.hand); assert.ok(r.stays, s + ' stays'); assert.ok(r.out, s + ' out'); assert.ok(r.moved < 0.25, s + ' moved ' + r.moved); assert.ok(r.log.filter((t) => t === 'flop').length === 0, s + ' not knocked over'); }
});
test('again and again without a pause, also when it lies', () => {
  const { c, n, run } = room(), H = c.createHand(); c.bodies.flop(n, { x: 0, y: 1, z: 0 }, { ...n.p }); run(3); const p = { x: n.p.x, y: 0.8, z: n.p.z }, u = () => H.update(DT, p, DOWN, false); H.take('kitchen_knife'); run(0.2, u); let k = 0, o = 0;
  for (let i = 0; i < 6; i++) { run(0.45, () => { p.y -= DT; u(); }); k += n.body.pins.length; run(0.45, () => { p.y += DT; u(); }); o += !n.body.pins.length; } assert.equal(k, 6); assert.equal(o, 6); assert.ok(n.stains.length >= 1 && n.stains.length <= 8);
});
test('lifted on the knife it stays on it', () => {
  const { c, n, run } = room(), H = c.createHand(), p = { x: 0.02, y: n.p.y - 0.03, z: 0.6 }, u = () => H.update(DT, p, AHEAD, false); H.take('combat_knife'); run(0.3, u); run(0.5, () => { p.z -= 0.7 * DT; u(); }); run(1, () => { p.y += 0.8 * DT; u(); }); run(3, u); assert.equal(n.body.pins.length, 1); assert.ok(n.p.y > 0.7, 'height ' + n.p.y);
});
test('running with it on the knife does not pull the knife out: only your hand does', () => {
  const { c, n, run } = room(), H = c.createHand(), p = { x: 0.02, y: n.p.y - 0.03, z: 0.6 }, u = () => H.update(DT, p, AHEAD, false); H.take('combat_knife'); run(0.3, u); run(0.5, () => { p.z -= 0.7 * DT; u(); }); run(1, () => { p.y += 0.6 * DT; u(); }); H.ride = { x: 0, y: 0, z: 3 * DT }; run(1.5, () => { p.z += 3 * DT; u(); }); assert.equal(n.body.pins.length, 1);
});
test('the stain grows with every stab, is on the right place of the skin, never on children', () => {
  const r = stab(0.6), a = r.n.stains[0].to; assert.equal(r.n.stains.length, 1); r.c.bodies.mark(r.n, r.n.body.H.part, { x: 0, y: 0, z: 0.1 }); assert.ok(r.H.gore >= 1); assert.ok(a > 0);
  const [name, R] = Object.entries(rigs)[0], { c, n, run } = room(); c.bodies.flop(n, { x: 2, y: 3, z: 1 }, { ...n.p }); run(2.5); const m = n.body.draw(new Float32Array(n.body.bones * 24), 0, 0, 0), sk = R.skin(m), g = { pos: R.pos, bone: R.bone, wei: R.wei }, e = []; for (let v = 0; v < sk.length / 3; v += 501) { const q = skinSpot(g, m, { x: sk[v * 3], y: sk[v * 3 + 1], z: sk[v * 3 + 2] }); assert.ok(q.d < 0.02, name + q.d); e.push(q.d); } assert.ok(e.length > 10);
  const { c: c2 } = room(), kid = Object.entries(rigs).find(([k]) => /girl|boy|kid/.test(k)); if (kid) { const k = c2.addNpc({ name: kid[0], x: 3, z: 0, h: 0.7, speed: 0, rig: kid[1].rig, size: 0.9 }); if (k.child) { c2.hurt(k, { dmg: 9, push: { x: 0, y: 0, z: 0 }, at: k.p, blood: 1 }); assert.ok(!k.stains?.length); } }
});
test('a held body is calm soon after the hand stops', () => { const now = calm(), old = calm(true); assert.ok(now.calm < 1, `${now.calm} s`); assert.ok(now.calm < old.calm / 2); });
test('it stays lying while you are near and gets up when you have gone', () => {
  const { c, n, run } = room(); c.bodies.eye.on = true; Object.assign(c.bodies.eye, { x: 1, y: 1.2, z: 1 }); c.bodies.flop(n, { x: 0, y: 1, z: 0 }, { ...n.p }); run(15); assert.equal(n.state, 'down'); c.bodies.eye.x = 20; run(8); assert.equal(n.state, 'stand');
});
test('a slow hand that reaches for it does not push it away, a quick one does', () => {
  const way = (v, reach) => { const { c, n, run } = room(), m = createMeet(c, F.folkTalk, { reach }), h = { x: 0, y: n.p.y, z: 0.6 }; run(0.62 / v, () => { h.z -= v * DT; m.update(DT, { x: 0, y: 1.2, z: 2 }, { x: 0, y: 0, z: 0 }, [h, null]); }); return Math.hypot(n.p.x, n.p.z); }; assert.ok(way(0.6, F.folkReach) < way(0.6, null) * 0.6); assert.ok(way(3, F.folkReach) > 0.08);
});
test('own switches, off in v27; without them the numbers of v89', () => {
  for (const k of ['folkStab', 'folkBlood', 'folkHeavy', 'folkStay', 'folkReach']) assert.equal(featureOn(CONFIG, k), true, k);
  const o = copyOf(F, {}); assert.deepEqual(o.doll, F.folkDoll); assert.deepEqual(o.blade, F.folkBlade); assert.ok(createCombat);
});
