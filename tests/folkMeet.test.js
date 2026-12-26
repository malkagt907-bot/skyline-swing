// v84: the monkeys greet you, give way and never push YOU (src/weapons/meet.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createCombat } from '../src/weapons/combat.js';
import { createMeet } from '../src/weapons/meet.js';

const C = CONFIG.featureValues.folkTalk, dt = 1 / 72;
function setup(z = -3) {
  const said = [], felt = [], combat = createCombat({ drop: CONFIG.weapons.drop }), n = combat.addNpc({ name: 'mom_red', x: 0, z, h: 0.72, speed: 0.5 }), meet = createMeet(combat, C, { speak: (m, kind) => { said.push(kind); return true; }, touched: (i, v) => felt.push([i, v]) });
  const eye = { x: 0, y: 0.6, z: 0 }, vel = { x: 0, y: 0, z: 0 }, hands = [null, null], frame = (k = 1, each) => { for (let i = 0; i < k; i++) { if (each) each(i); eye.x += vel.x * dt; eye.z += vel.z * dt; meet.update(dt, eye, vel, hands); combat.step(dt / 2); combat.step(dt / 2); } };
  return { said, felt, combat, n, eye, vel, hands, frame, gap: () => Math.hypot(n.p.x - eye.x, n.p.z - eye.z) };
}
test('hello once when you come near, not again while you stay, again much later', () => {
  const s = setup(-8); s.frame(100); assert.deepEqual(s.said, []); s.vel.z = -1.4; s.frame(72 * 4); s.vel.z = 0; s.frame(72 * 10); assert.deepEqual(s.said.filter((k) => k === 'hi'), ['hi']); s.frame(72 * 20); assert.equal(s.said.filter((k) => k === 'hi').length, 2);
});
test('you walk into it: it goes with you, you never stand inside it, it says so', () => {
  const s = setup(-1.2); s.vel.z = -1.5; let least = 9; s.frame(72 * 2, () => { if (s.eye.z < -0.5) least = Math.min(least, s.gap()); }); assert.ok(least > 0.3, `${least}`); assert.ok(s.n.p.z < s.eye.z); assert.equal(s.n.state, 'stand'); assert.ok(s.said.includes('bump')); assert.equal(s.n.hp, 100);
});
test('you fly into it: it falls over, unhurt, and gets up', () => {
  const s = setup(-3); s.vel.z = -12; s.frame(18); assert.equal(s.n.state, 'air'); s.vel.z = 0; s.eye.z = 30; s.frame(72 * 9); assert.equal(s.n.state, 'stand'); assert.equal(s.n.hp, 100);
});
test('high above it nothing happens', () => { const s = setup(-3); s.eye.y = 9; s.vel.z = -12; s.frame(40); assert.equal(s.n.state, 'stand'); assert.deepEqual(s.said, []); });
test('a hand pushes it softly, a slap makes it complain, and you feel both', () => {
  const s = setup(-0.8), h = (s.hands[1] = { x: 0, y: 0.45, z: -0.2 }); s.frame(3); s.frame(60, () => { h.z = Math.max(-0.75, h.z - 0.8 * dt); }); assert.ok(s.n.p.z < -0.85, `${s.n.p.z}`); assert.ok(s.felt.length >= 1); assert.ok(!s.said.includes('bump'));
  const t = setup(-0.8), g = (t.hands[1] = { x: 0, y: 0.45, z: -0.1 }); t.frame(3); t.frame(12, () => { g.z -= 4 * dt; }); assert.ok(t.said.includes('bump')); assert.equal(t.n.hp, 100);
});
test('a hand at rest near it, or a tracking jump, does nothing', () => { const s = setup(-0.9); s.hands[0] = { x: 0.6, y: 0.4, z: -0.4 }; s.frame(30); const z = s.n.p.z; s.hands[0] = { x: 0, y: 0.4, z: -0.9 }; s.frame(1); assert.equal(s.n.state, 'stand'); assert.ok(Math.abs(s.n.p.z - z) < 0.05); });
