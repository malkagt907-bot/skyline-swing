// v88: the monkeys behave like people: one speaks, nobody repeats, who is hit is not friendly (src/weapons/mind.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createCombat } from '../src/weapons/combat.js';
import { createMeet } from '../src/weapons/meet.js';
import { createMind } from '../src/weapons/mind.js';

const T = CONFIG.featureValues.folkTalk, H = CONFIG.featureValues.folkHuman, dt = 1 / 72, HELLO = ['hi', 'hey1', 'hey2', 'again'];
const dice = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
/** Monkeys at [name, x, z]; every line takes 1.5 s. said = [{ t, n, line }], waves = [{ t, n }]. */
function crowd(who, seed = 1) {
  const said = [], waves = [], cut = [], random = dice(seed), combat = createCombat({ drop: CONFIG.weapons.drop, random }), all = who.map(([name, x, z]) => combat.addNpc({ name, x, z, h: 0.72, speed: 0.5 })); let t = 0;
  const lines = { speak: (n, line) => { said.push({ t, n, line, state: n.state }); n.mouth = 0.5; n.end = t + 1.5; return true; }, hush: (n) => { if (n.mouth !== undefined) cut.push({ t, n }); delete n.mouth; } };
  const mind = createMind(() => combat.npcs, H, lines, random), meet = createMeet(combat, T, { mind });
  const eye = { x: 0, y: 0.6, z: 0 }, vel = { x: 0, y: 0, z: 0 }, hands = [null, null];
  const run = (s, each) => { for (let i = 0; i < Math.round(s * 72); i++) { t += dt; if (each) each(); eye.x += vel.x * dt; eye.z += vel.z * dt; meet.update(dt, eye, vel, hands); for (const n of all) { if (n.wave) { waves.push({ t, n, state: n.state }); n.wave = false; } if (n.mouth !== undefined && t > n.end) delete n.mouth; } combat.step(dt / 2); combat.step(dt / 2); } };
  const hit = (n, dmg = 20, push = 6) => combat.hurt(n, { dmg, push: { x: 0, y: 1, z: -push }, at: { x: n.p.x, y: n.p.y + 0.2, z: n.p.z + 0.1 } });
  return { said, waves, cut, all, eye, vel, run, hit, now: () => t };
}
const FIVE = [['dad_green', -1.2, -2.2], ['mom_red', -0.5, -2.5], ['baller', 0.2, -2.6], ['builder', 0.9, -2.4], ['grandpa', 1.5, -2]];

test('five monkeys: at most two speak, one after the other, at most one name, the others wave or look', () => {
  let answered = 0, waved = 0; for (let seed = 1; seed <= 60; seed++) {
    const c = crowd(FIVE, seed); c.run(6.5); assert.ok(c.said.length >= 1 && c.said.length <= 2, `${seed}: ${c.said.map((s) => s.line)}`); assert.ok(c.said.filter((s) => s.line === 'hi').length <= 1);
    if (c.said[1]) { answered++; assert.ok(c.said[1].t - c.said[0].t >= 1.5); assert.notEqual(c.said[1].line, c.said[0].line === 'hi' ? 'hi' : ''); } if (c.waves.length) waved++; assert.ok(c.waves.length <= 3);
  }
  assert.ok(answered > 5 && answered < 45, `${answered}`); assert.ok(waved > 30, `${waved}`);
});
test('two monkeys that are the same person: the name is said once, and they never say the same sentence', () => {
  for (let seed = 1; seed <= 40; seed++) { const c = crowd([['builder', -0.6, -2], ['builder', 0.6, -2]], seed); c.run(80); assert.equal(c.said.filter((s) => s.line === 'hi').length, 1); const last = new Map(); for (const s of c.said) { assert.ok(!last.has(s.line) || s.t - last.get(s.line) >= H.lineGap, s.line); last.set(s.line, s.t); } }
});
test('standing with them for five minutes: names once each, no chatter', () => {
  for (let seed = 1; seed <= 12; seed++) { const c = crowd(FIVE, seed); c.run(300); const hi = c.said.filter((s) => s.line === 'hi').map((s) => s.n.name); assert.equal(new Set(hi).size, hi.length); assert.ok(c.said.length < 30, `${c.said.length}`); assert.ok(c.said.length > 3); }
});
test('hit while it says hello: the voice stops, "ow", nothing on the ground, then it complains, and no hello for a long time', () => {
  for (let seed = 1; seed <= 40; seed++) {
    const c = crowd([['mom_red', 0, -2]], seed), n = c.all[0]; for (let i = 0; i < 40 && !c.said.length; i++) c.run(0.1); assert.equal(c.said[0].line, 'hi'); c.run(0.3); const at = c.now(); c.hit(n, 20, 9); c.run(0.1);
    assert.equal(n.state, 'air'); assert.equal(c.cut.length, 1); assert.match(c.said[1].line, /^ouch/); c.run(24);
    const after = c.said.slice(2); assert.match(after[0].line, /^up/); assert.ok(after.every((s) => s.state === 'stand' && !HELLO.includes(s.line)), after.map((s) => s.line).join()); assert.ok(c.waves.every((w) => w.t <= at));
  }
});
test('a small hit that does not throw it over: "ow", a complaint, no smile', () => {
  const c = crowd([['baller', 0, -2]], 3); c.run(0.2); c.hit(c.all[0], 8, 1); c.run(20); assert.match(c.said[0].line, /^ouch/); assert.match(c.said[1].line, /^up/); assert.ok(!c.said.some((s) => HELLO.includes(s.line)));
});
test('it keeps away from you while it is cross, and later it is friendly again', () => {
  const c = crowd([['baller', 0, -1.6]], 5), n = c.all[0]; c.hit(n, 8, 1); c.run(12, () => {}); assert.ok(Math.hypot(n.p.x - c.eye.x, n.p.z - c.eye.z) > 1.9); c.eye.z = 40; c.run(60); c.eye.z = n.p.z + 2; c.eye.x = n.p.x; c.run(60); assert.ok(c.said.some((s) => HELLO.includes(s.line)));
});
test('the others see it: they stop greeting, look at it, and sometimes one says something', () => {
  let friends = 0; for (let seed = 1; seed <= 60; seed++) { const c = crowd(FIVE, seed); c.run(0.1); c.hit(c.all[2], 10, 9); c.run(0.1); assert.equal(c.all[1].gaze, c.all[2].p); c.run(6); const f = c.said.filter((s) => s.line === 'friend'); assert.ok(f.length <= 1); friends += f.length; assert.ok(f.every((s) => s.n !== c.all[2])); assert.ok(!c.said.some((s) => HELLO.includes(s.line)), c.said.map((s) => s.line).join()); }
  assert.ok(friends > 20 && friends < 50, `${friends}`);
});
test('bumped three times in a row it gets cross, with other words each time', () => {
  const c = crowd([['mom_red', 0, -2]], 2), n = c.all[0], push = () => { c.eye.x = n.p.x; c.eye.z = n.p.z + 0.7; c.vel.z = -1.5; c.run(0.4); c.vel.z = 0; c.eye.z = n.p.z + 1.2; c.run(2.6); }; c.run(3); const k = c.said.length;
  push(); push(); push(); const s = c.said.slice(k).map((q) => q.line); assert.deepEqual([...s.slice(0, 2)].sort(), ['bump', 'bump2']); assert.equal(s[2], 'back');
});
test('swinging past fast: no speech', () => { const c = crowd(FIVE, 4); c.eye.x = -9; c.vel.x = 15; c.run(1.2); assert.equal(c.said.length, 0); });
test('knocked out and back again: it does not greet you as if nothing had happened', () => { const c = crowd([['mom_red', 0, -2]], 6); c.run(0.1); c.hit(c.all[0], 500, 9); c.run(18); assert.ok(!c.said.some((s) => HELLO.includes(s.line)), c.said.map((s) => s.line).join()); });
