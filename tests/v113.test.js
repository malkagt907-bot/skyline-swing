// v113: the lakes are not covered, your height comes back after a wrong measurement, bent down your eyes stay over the ground.
import test from 'node:test'; import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js'; import { featureOn } from '../src/physics/features.js';
import { makeBodyFit, stepBodyFit } from '../src/physics/bodyFit.js';
import { CityWorld } from '../src/city/world.js'; import { build } from '../src/city/roads.js'; import * as P from '../src/city/parkPlan.js';
const V = CONFIG.featureValues.bodyFit.bodyFit, low = (y) => Math.max(0, Math.min(y * (1 - CONFIG.bodyHeightRatio), y - CONFIG.minEyeHeight));
const go = (s, y, sec, each) => { for (let k = 0; k < sec * 72; k++) { const was = s.lower, l = stepBodyFit(s, typeof y === 'function' ? y(k / 72) : y, 1 / 72, low, V); each?.(l, was, k); } return s.lower; };
test('switch: on, off in the old game', () => { assert.equal(featureOn(CONFIG, 'bodyFit'), true); assert.equal(featureOn({ ...CONFIG, v27Mode: true }, 'bodyFit'), false); });
test('standing straight: the same height as before, at once', () => { const s = makeBodyFit(); go(s, 1.6, 0.02); assert.ok(Math.abs(s.lower - low(1.6)) < 1e-9); });
test('a jump or a lifted headset does not make you taller', () => { const s = makeBodyFit(); go(s, 1.6, 3); go(s, 2.1, 0.4); go(s, 1.6, 0.1); assert.ok(Math.abs(s.stand - 1.6) < 0.01); });
test('measured too high: comes back softly within half a minute; measured while bent: grows at once', () => {
  const s = makeBodyFit(); go(s, 2.1, 1); go(s, 1.6, 30, (l, was, k) => { if (k) assert.ok(Math.abs(l - was) < 0.01, 'jump of ' + (l - was)); }); assert.ok(Math.abs(s.lower - low(1.6)) < 0.02);
  const b = makeBodyFit(); go(b, 1.1, 1); go(b, 1.6, 2); assert.ok(Math.abs(b.stand - 1.6) < 0.02);
});
test('playing bent, straight again every few seconds: your height stays', () => { const s = makeBodyFit(); go(s, 1.6, 2); go(s, (t) => (t % 8 < 1 ? 1.59 : 1.25), 60); assert.ok(s.stand > 1.58); });
test('bending down to the floor: the eyes stay over the ground and never jump', () => {
  const s = makeBodyFit(); go(s, 1.6, 1); let eye = 9; go(s, (t) => Math.max(0.35, 1.6 - t * 1.2), 2, (l, was, k) => { const y = Math.max(0.35, 1.6 - k / 72 * 1.2); assert.ok(y - l >= V.least - 1e-9 && y - l <= eye + 1e-9); eye = y - l; }); assert.ok(eye < 0.3);
});
test('nothing of the streets lies over the lakes', () => {
  const w = new CityWorld(); build(w); w.join(); const lakes = P.LAKES.map((l) => [(l.x0 + l.x1) / 2, (l.z0 + l.z1) / 2]).filter(([x, z]) => P.water(x, z).d < -3); assert.ok(lakes.length >= 3);
  for (const c of w.cells.values()) { const { pos: p, idx: I } = c.b; for (let t = 0; t < I.length; t += 3) { const q = [0, 1, 2].map((k) => I[t + k] * 3); if (p[q[0] + 1] < P.LAKE - 1.2) continue; const s = (a, b, x, z) => (p[b] - p[a]) * (z - p[a + 2]) - (p[b + 2] - p[a + 2]) * (x - p[a]); for (const [x, z] of lakes) { const d = [s(q[0], q[1], x, z), s(q[1], q[2], x, z), s(q[2], q[0], x, z)]; assert.ok(!(d.every((v) => v > 0) || d.every((v) => v < 0)), `covered at ${x} ${z}`); } } }
});
