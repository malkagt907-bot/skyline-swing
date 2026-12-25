// v69 (user: "still delayed … it's too hard, but not … when I get a rope behind me and switch back it's not good … get the motion better"):
// pullFlow = the push starts with the hand and grows with it, softer at the top; turnBack = eyes and web behind you = you really go back.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { CONFIG as AT73 } from './pre74.mjs';   // v74 changed these on purpose (weaker pull, sharper cuts, quicker first web): its own limits are in v74.test.js
import { CONFIG as AT72 } from './pre73.mjs';   // v73 changed these on purpose (softer pull, quicker start): its own limits are in v73.test.js
import { CONFIG as V68 } from './pre69.mjs';
import { CONFIG as V69 } from './pre70.mjs';
import { switchBack, otherHand, CASES } from './v69cases.mjs';
import { lag } from './v68cases.mjs';
import { flyLike } from './v56cases.mjs';
import { haulShare } from '../src/physics/handAim.js';
import { open } from './v57cases.mjs';
import { runFrame } from '../src/physics/step.js';
const J = JSON.stringify, F = 1 / 72;

test('switching back: a web behind you and any haul takes you back, soon and with most of your speed (v68: one hand 8.7 of 18 m/s, hauling down: never)', () => {
  for (const [k, o] of Object.entries(CASES)) { if (o.wait === null || o.turn === 90) continue; const r = switchBack(AT72, o); assert.ok(r.stop !== null && r.stop <= 300 && r.back8 !== null && r.back8 <= 400 && r.sp07 > 12, k + J(r)); }
  assert.equal(switchBack(V68, CASES['haul down']).stop, null);
});
test('only holding a web you look back at turns you round sooner, still soft', () => {
  for (const k of ['only hold', 'only hold, high']) { const a = switchBack(CONFIG, CASES[k]), b = switchBack(V68, CASES[k]); assert.ok(a.stop < b.stop * 0.75 && a.g < 5, k + J({ a, b })); }
});
test('looking ahead, a web behind you does not get the harder hold or the turn', () => {
  const fly = (cfg) => { const { s } = open(cfg, { yaw: 180, pitch: 10, dist: 30, sp: 18, y: 60, hands: [1] }); for (let k = 0; k < 40; k++) runFrame(s, F); return s.rig.velocity.z; };
  assert.ok(Math.abs(fly(CONFIG) - fly({ ...CONFIG, features: { ...CONFIG.features, turnBack: false } })) < 0.01);   // (v71: only this switch off, so later changes do not count)
});
// (v70 made pulls softer and small arms count later on purpose: this guards the v69 values, tests/v70.test.js the new ones)
test('a normal pull is not later than in v68 and presses less', () => {
  for (const o of [{}, { hands: [1] }, { hands: [1], len: 0.25, dur: 0.25 }, { len: 0.6, dur: 0.2 }]) { const a = lag(V69, o), b = lag(V68, o); assert.ok(a.start <= b.start + 0 && a.t50 <= b.t50 + 15 && a.g < b.g - 0.3, J({ o, a, b })); }
});
test('the push grows with the hand: nothing for a slow hand, little for a few cm, all of it after aimPullFull', () => {
  assert.equal(haulShare(CONFIG.featureValues.pullFlow, 0.3, 0.9), 0); let p = 0;
  for (let w = 0.03; w <= 0.15; w += 0.02) { const q = haulShare(CONFIG.featureValues.pullFlow, w, 2); assert.ok(q > p); p = q; }
  assert.equal(haulShare(CONFIG.featureValues.pullFlow, 0.15, 2), 1); assert.ok(haulShare(CONFIG.featureValues.pullFlow, 0.05, 2) < 0.2);
});
test('swinging with relaxed arms stays swinging: hardly any pulls you did not ask for, speed kept', () => {
  const o = { hold: [0.8, 1.6], gap: [0.1, 0.6] }, a = flyLike(CONFIG, 40, o), b = flyLike(V68, 40, o); assert.ok(a.pulls <= 5 && a.fwd > b.fwd - 0.6, J({ a, b }));
});
test('the other hand need not wait for the first haul to end, and nothing of the first is lost', () => {
  const base = otherHand(AT73, 0.4).felt; for (const gap of [0.15, 0.2, 0.25, 0.3]) { const r = otherHand(AT73, gap); assert.ok(r.felt <= base + 45 && r.side > 12 && r.up > 9, gap + J(r)); }
});
test('right after the shot: the arm still swinging out is no pull, a clear haul back is one at once', () => {
  const go = (d) => { const { s } = open(CONFIG, { pitch: -25, dist: 45, sp: 18, y: 60, hands: [1] }); let ev = 0, n = 0; for (let k = 0; k < 30; k++) { if (k < 8) { const h = s.hands[1].gripPos, m = 4 * Math.min(1, (k + 1) / 3) * F; h.x += d[0] * m; h.y += d[1] * m; h.z += d[2] * m; } runFrame(s, F); if (s.zipEvent >= 0) { n++; ev = ev || k; } } return { n, ev }; };
  const out = go([0, 0.75, -0.66]), back = go([0, -0.3, 0.95]); assert.ok(out.n === 0 && back.n === 1 && back.ev <= 8, J({ out, back }));
});
