// v64: speed is earned web by web, a circle only goes as far as your speed carries it, cuts do not take you back, a cooler web shot.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { CONFIG as AT74 } from './pre75.mjs';   // v75 changed these on purpose (v63's whole swing, sharper pulls to the side / down): its own limits are in v75.test.js
import { CONFIG as AT71 } from './pre72.mjs';   // v72 changed these on purpose (faster, sooner, firmer): its own limits are in v72.test.js
import { CONFIG as V63 } from './pre64.mjs';
import { chain, rounds } from './v64cases.mjs';
import { streetCuts } from './v63cases.mjs';
import { flyLike } from './v56cases.mjs';
const J = JSON.stringify;

test('v64: the first web from a slow start no longer gives full speed; the next ones build it', () => {
  const a = chain(AT74, { sp: 5 }), b = chain(V63, { sp: 5 }), m = J({ a, b });
  assert.ok(a.top[0] < b.top[0] - 2 && a.top[1] > a.top[0] + 3, m);
});
test('v64: a circle goes as far as your speed carries it: slow = a part, fast = all the way (was: always all the way)', async () => {
  const [a] = await rounds(AT74), [b] = await rounds(V63), m = J({ a, b });     // shot speeds 4, 6 … 20 m/s, 18 m web
  assert.ok(a[0] < 120 && a[2] < 140 && a[6] >= 340 && b[0] > 300, m);
});
test('v64 cuts in the street: letting go late no longer takes you back', () => {
  const a = streetCuts(AT71), l = streetCuts(AT71, 0.3), p = streetCuts(V63, 0.3), m = J({ a, l, p });
  assert.ok(a.ok >= 240 && l.ok >= 235 && (l.back || 0) < (p.back || 0) / 2 && l.ok > p.ok + 80, m);
});
test('v64: normal flying keeps its speed and stays off the street', () => {
  const a = flyLike(CONFIG, 40, { hold: [0.8, 1.6], gap: [0.1, 0.6] }); assert.ok(a.fwd > 17 && a.hits <= 6 && a.street <= 4, J(a));
});
