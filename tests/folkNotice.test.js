// v99: monkeys notice you, swing loosely, and the flight to them ends on your feet.
import test from 'node:test'; import assert from 'node:assert/strict';
import { createNotice } from '../src/weapons/notice.js'; import { createMind } from '../src/weapons/mind.js'; import { CONFIG } from '../src/config.js'; import { featureOn } from '../src/physics/features.js'; import { flight, shaken, K98, K99 } from './v99cases.mjs';
const C = CONFIG.featureValues.folkNotice, DT = 1 / 72, monkey = (o = {}) => ({ p: { x: 0, y: 0.45, z: 0 }, h: 0.9, yaw: 0, state: 'stand', hp: 100, bendV: { x: 0, z: 0 }, attend: 0, meet: { hand: [false, false] }, ...o });
const go = (N, n, s, eye, vel, hands = null) => { let up = 0; for (let t = 0; t < s; t += DT) { N.update(DT, [n], eye, vel, hands); up = Math.max(up, n.act?.lift || 0); } return up; };

test('you fly at it: the hand goes up; you stand there: it comes down and it looks you in the eyes', () => {
  const N = createNotice(C, {}, () => 0.9), n = monkey(), eye = { x: 0, y: 1, z: 6 }, vel = { x: 0, y: 0, z: -14 }; for (let t = 0; t < 0.35; t += DT) { eye.z -= 14 * DT; N.update(DT, [n], eye, vel, null); }
  assert.ok(n.act?.lift > 0.7, 'hand up ' + n.act?.lift); go(N, n, 1.3, eye, { x: 0, y: 0, z: 0 }); assert.ok(!n.act || n.act.lift < 0.1, 'hand down'); assert.equal(n.gaze, eye); assert.ok(n.attend > 0);
});
test('you fly past or walk by: nothing happens', () => {
  const N = createNotice(C, {}, () => 0.9), n = monkey(); assert.equal(go(N, n, 0.4, { x: 4, y: 1, z: 5 }, { x: 0, y: 0, z: -14 }), 0); assert.equal(go(N, n, 1, { x: 0, y: 1, z: 3 }, { x: 0, y: 0, z: -1.5 }), 0);
});
test('a gentle hand: it looks at the hand, then at you, and is not cross for long', () => {
  let calm = 0; const N = createNotice(C, { soothe: () => calm++ }, () => 0.9), n = monkey({ meet: { hand: [false, true] } }), eye = { x: 0, y: 1, z: 0.7 }, hand = { x: 0.1, y: 0.5, z: 0.2 }; go(N, n, 0.2, eye, { x: 0, y: 0, z: 0 }, [null, hand]); assert.equal(n.gaze, hand); go(N, n, 1, eye, { x: 0, y: 0, z: 0 }, [null, hand]); assert.equal(n.gaze, eye); assert.ok(calm > 0);
});
test('you land 6 m away: it turns to you and looks, for a few seconds only', () => {
  const N = createNotice(C, {}, () => 0.5), n = monkey(), eye = { x: 0, y: 1, z: 6 }; go(N, n, 0.2, eye, { x: 0, y: -9, z: 0 }); assert.ok(!n.gaze); go(N, n, 0.8, eye, { x: 0, y: 0, z: 0 }); assert.equal(n.gaze, eye); assert.ok(n.attend > 0, 'the body turns too'); n.gaze = null; go(N, n, 4, eye, { x: 0, y: 0, z: 0 }); n.gaze = null; N.update(DT, [n], eye, { x: 0, y: 0, z: 0 }, null); assert.equal(n.gaze, null);
});
test('a monkey that is not calm (hurt, lying, held) makes no gestures', () => {
  const N = createNotice(C, { calm: () => false }, () => 0.9), n = monkey(); go(N, n, 0.3, { x: 0, y: 1, z: 3 }, { x: 0, y: 0, z: -14 }); assert.equal(n.act, null);
});
test('the flight ends short and on your feet, not like a rocket', () => {
  for (const far of [3, 6, 10, 20, 40]) { const a = flight(K98, far), b = flight(K99, far); assert.ok(b.brake < a.brake * 0.65, `${far} m brake ${a.brake} -> ${b.brake}`); assert.ok(b.creep < 0.26); assert.ok(b.g < 7, 'g ' + b.g); assert.ok(Math.abs(b.end - 0.98) < 0.05); }
});
test('held monkeys swing two or three times and come to rest: not stiff, not jelly', () => {
  const a = shaken(K98), b = shaken(K99); assert.ok(b.head.way > a.head.way * 2 && b.head.turns >= 3 && b.head.turns <= 5); for (const k of ['head', 'hips', 'hand']) assert.ok(b[k].calm < 1.3, k + ' ' + b[k].calm);
});
test('v27 has none of it', () => { for (const f of ['landNatural', 'folkSwing', 'folkNotice']) { assert.equal(featureOn(CONFIG, f), true); assert.equal(featureOn({ ...CONFIG, v27Mode: true }, f), false); } });
