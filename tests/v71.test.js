// v71: the arm is measured against your own body, speed is earned web by web, cuts bite softly, the head is this frame's head.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { CONFIG as AT73 } from './pre74.mjs';   // v74 changed these on purpose (weaker pull, sharper cuts, quicker first web): its own limits are in v74.test.js
import { CONFIG as AT72 } from './pre73.mjs';   // v73 changed these on purpose (softer pull, quicker start): its own limits are in v73.test.js
import { CONFIG as AT71 } from './pre72.mjs';   // v72 changed these on purpose (faster, sooner, firmer): its own limits are in v72.test.js
import { CONFIG as V70 } from './pre71.mjs';
import { lags, turning, WAYS } from './v71cases.mjs';
import { chain } from './v64cases.mjs';
import { flyLike } from './v56cases.mjs';
import { oneHaul, DIRS } from './v70cases.mjs';
import { createMomentum, momentumStep } from '../src/physics/momentum.js';
import { effectiveConfig } from '../src/physics/features.js';
import { freshHead, frameSeconds } from '../src/xrFrame.js';
const J = JSON.stringify;

test('a pull is there sooner than in v70 in every direction, not harder', () => {
  const a = lags(AT71), b = lags(V70);
  for (const k of Object.keys(WAYS)) assert.ok(a[k].start < b[k].start && a[k].t50 < b[k].t50 && a[k].t90 <= b[k].t90 && a[k].g <= b[k].g + 0.3, k + J([a[k], b[k]]));
  assert.ok(a.left.t50 === a.right.t50 && a['left up'].t50 === a['right up'].t50 && a['left down'].t50 === a['right down'].t50);
});
test('faster pulls bring no pulls you did not ask for; small hand moves still do nothing', () => {
  const r = flyLike(CONFIG, 40, { hold: [0.8, 1.6], gap: [0.1, 0.6] }); assert.ok(r.pulls <= 1 && r.hits <= 4, J(r));
  for (const [len, dur] of [[0.1, 0.15], [0.13, 0.15], [0.2, 0.35]]) assert.equal(oneHaul(CONFIG, { len, dur, dir: DIRS['back, bit down'] }).ev, 0);
});
test('from standing still every web adds some speed: the first is not full speed, then you get there', () => {
  const f = chain(AT72, { sp: 0 }).fwd, o = chain(V70, { sp: 0 }).fwd, m = J({ f, o });
  assert.ok(f[0] < 10.5 && o[0] > 14 && f[1] > f[0] + 1.5 && f[2] > f[1] + 1 && f.at(-1) > 14.5, m);
});
test('speed you already have is kept, and one pull from slow is not full speed either', () => {
  const a = chain(AT71, { sp: 12 }).fwd, b = chain(V70, { sp: 12 }).fwd; assert.ok(a.every((v, k) => v > b[k] - 1.2), J({ a, b }));
  const p = oneHaul(AT71, { sp: 2, dir: DIRS.back }), q = oneHaul(V70, { sp: 2, dir: DIRS.back }); assert.ok(p.fwd < 15 && q.fwd > 18, J({ p, q }));
  const fast = oneHaul(AT71, { sp: 18, dir: DIRS.back }), was = oneHaul(V70, { sp: 18, dir: DIRS.back }); assert.ok(Math.abs(fast.fwd - was.fwd) < 1, J({ fast, was }));
});
test('earned speed (rules): a quick tap earns less, up / down is untouched, standing makes you start again', () => {
  const cfg = effectiveConfig(CONFIG), run = (since, y = -8) => { const m = createMomentum(), v = { x: 0, y, z: -20 }; m.since = since; for (let k = 0; k < 240; k++) momentumStep(m, v, [true, false], false, false, cfg, 1 / 120); return { h: -v.z, y: v.y, m }; };
  const full = run(9), tap = run(0); assert.ok(tap.h < 21 && full.y === -8 && tap.y === -8);
  const slow = (since) => { const m = createMomentum(), v = { x: 0, y: 0, z: -4 }; m.since = since; momentumStep(m, v, [true, false], false, false, cfg, 1 / 120); return m.cap; };
  assert.ok(slow(0) < slow(9) - 1);
  const m = full.m, v = { x: 0, y: 0, z: 0 }; for (let k = 0; k < 360; k++) momentumStep(m, v, [false, false], true, false, cfg, 1 / 120); assert.ok(m.built < 0.2, 'built ' + m.built);
});
test('a cut swells softer than in v70 and turns you as far', () => {
  for (const sp of [10, 16, 21]) for (const yaw of [75, 90]) { const a = turning(AT73, { yaw, sp }), b = turning(V70, { yaw, sp }); assert.ok(a.jerk < b.jerk * 0.9 && a.at05 > b.at05 - 6 && Math.abs(a.turned - b.turned) < 8, J({ sp, yaw, a, b })); }
});
test('VR frame: the head of this very frame, time as the headset shows it', () => {
  const cam = { position: { set(...a) { this.v = a; } }, quaternion: { set(...a) { this.v = a; } } }, frame = { getViewerPose: () => ({ transform: { position: { x: 1, y: 2, z: 3 }, orientation: { x: 0, y: 1, z: 0, w: 0 } } }) };
  assert.ok(freshHead(frame, {}, cam)); assert.deepEqual([cam.position.v, cam.quaternion.v], [[1, 2, 3], [0, 1, 0, 0]]);
  assert.equal(freshHead({ getViewerPose: () => null }, {}, cam), false); assert.equal(freshHead(null, null, cam), false);
  const s = { last: 0 }; assert.equal(frameSeconds(s, { predictedDisplayTime: 1000 }, 0, 0.02), 0.02);
  assert.ok(Math.abs(frameSeconds(s, { predictedDisplayTime: 1013.9 }, 0, 0.02) - 0.0139) < 1e-9); assert.equal(frameSeconds(s, { predictedDisplayTime: 9000 }, 0, 0.03), 0.03); assert.equal(frameSeconds(s, null, 5, 0.016), 0.016);
});
