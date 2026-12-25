// v67 pullStrong: strong pulls that take you where you haul (user on v66: "too weak", no full control back / down / up; docs/VIDEO_ANALYSIS_v67.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { CONFIG as AT73 } from './pre74.mjs';   // v74 changed these on purpose (weaker pull, sharper cuts, quicker first web): its own limits are in v74.test.js
import { CONFIG as AT72 } from './pre73.mjs';   // v73 changed these on purpose (softer pull, quicker start): its own limits are in v73.test.js
import { CONFIG as V67 } from './pre68.mjs';
import { CONFIG as V66 } from './pre67.mjs';
import { pull67, WAYS } from './v67cases.mjs';
const J = JSON.stringify, all = [[1], [0, 1]];

test('hauling down really takes you up: one hand 5 m or more, two hands 12 m or more (v66: 0 and 5 m)', () => {
  const one = pull67(AT72, { hands: [1] }), two = pull67(AT72), old = pull67(V66), oldOne = pull67(V66, { hands: [1] });
  assert.ok(one.top > 5 && two.top > 12 && two.top > old.top * 2 && oldOne.top < 3, J({ one, two, old, oldOne }));
});
test('360: up, down, left, right, on ahead and back', () => {
  for (const hands of all) {
    const r = Object.fromEntries(Object.entries(WAYS).map(([k, dir]) => [k, pull67(AT73, { dir, hands })])), b = pull67(AT73, { dir: [0, 0, -1], yaw: 180, hands }), m = J({ r, b });
    assert.ok(r.down.up > 8 && r.up.up < -17 && r.left.right > 13 && r.right.right < -13 && r.back.ahead > 21 && r.back.up > -1, m);
    assert.ok(b.ahead < -8, m);   // flying ahead at 18 m/s, web behind you, hauled forward: you fly back
  }
});
test('your arm decides how much: small < normal < hard, and two hands more than one', () => {
  for (const hands of all) { const [a, b, c] = [[0.25, 0.25], [0.45, 0.28], [0.6, 0.2]].map(([len, dur]) => pull67(AT73, { len, dur, hands }).up); assert.ok(a + 1 < b && b + 1 < c, J([a, b, c])); }
  assert.ok(pull67(AT73).up > pull67(AT73, { hands: [1] }).up + 2);
});
test('holding the web or letting go in the pull gives the same pull (v66: up to 4 m/s more or less, by chance)', () => {
  for (const hands of all) for (const dir of [WAYS['down back'], WAYS.down, WAYS.left]) { const a = pull67(CONFIG, { hands, dir }), b = pull67(CONFIG, { hands, dir, rel: null }); assert.ok(Math.abs(a.up - b.up) < 1.5, J({ a, b })); }
});
test('strong, and hardly faster along the ground; the v67 push was soft: no harder than 6 g (v68: sharp)', () => {
  for (const hands of all) for (const dir of Object.values(WAYS)) { const o = { dir, hands, len: 0.6, dur: 0.2 }, r = pull67(CONFIG, o), q = pull67(V67, o); assert.ok(r.g < 16 && r.ahead < 25 && q.g < 6, J({ r, q })); }
});
test('a web far below you: hauling straight down is a pull too (v66: nothing)', () => {
  const o = { pitch: -60, dir: [0, -1, 0.2] }, a = pull67(CONFIG, o), b = pull67(V66, o); assert.ok(a.pulls === 1 && a.up > 8 && b.pulls === 0, J({ a, b }));
});
