// The day of the city: 2 hours long, no jumps, shadows fall the right way, lamps shine at night only.
import test from 'node:test'; import assert from 'node:assert/strict';
import { DAY, pass, lookAt, sunAt, shadowDir, clock } from '../src/city/day.js'; import { sweepShade, toHalf } from '../src/city/shadeSweep.js'; import { paintLamps } from '../src/city/lamps.js';
test('one day = 2 hours: 90 minutes of light, 30 minutes of night', () => {
  let h = DAY.start; for (let i = 0; i < 7200; i++) h = pass(h, 1); assert.ok(Math.abs(h - DAY.start) < 1e-6, String(h)); assert.ok(Math.abs(pass(5.5, 5400) - 20.5) < 1e-6); assert.ok(Math.abs(pass(20.5, 1800) - 5.5) < 1e-6); assert.ok(Math.abs(pass(9, 120, 60) - 9) < 1e-6);
});
test('light, sky and sun change softly, also where sun and moon change places', () => {
  let a = lookAt(0); for (let h = 0.01; h <= 24; h += 0.01) { const b = lookAt(h % 24); for (const k of ['light', 'sky', 'ground', 'top', 'mid', 'low', 'tone']) for (let i = 0; i < 3; i++) assert.ok(Math.abs(b[k][i] - a[k][i]) < 0.03, `${k} at ${h}`); if (a.day !== b.day) assert.ok(Math.max(...a.light, ...b.light) < 0.02, `jump at ${h}`); assert.ok(Math.abs(a.lamps - b.lamps) < 0.03 && b.rooms >= 0 && b.rooms <= 1); a = b; }
});
test('noon looks as before, the sun goes from east to west, lamps are for the night', () => {
  const n = lookAt(12); assert.deepEqual(n.tone, [1, 1, 1]); assert.equal(n.lamps, 0); assert.equal(lookAt(23).lamps, 1); assert.ok(sunAt(8)[0] > 0.3 && sunAt(17)[0] < -0.3 && sunAt(12.6)[1] > 0.85); assert.ok(lookAt(23).sky.every((v) => v > 0.1), 'you can still see at night'); assert.equal(clock(9.5), '09:30');
});
test('a wall throws its shadow away from the sun, at the right length', () => {
  const W = 60, D = 50, H = new Float32Array(W * D); for (let z = 20; z < 24; z++) for (let x = 28; x < 32; x++) H[z * W + x] = 10;
  for (const s of [[1, 1, 0], [-1, 1, 0], [0, 1, 1], [0, 1, -1], [0.7, 0.9, 0.4]]) { const l = Math.hypot(...s), S = sweepShade(H, W, D, 1, s.map((v) => v / l)), k = 6 / Math.hypot(s[0], s[2]), at = (f) => S[Math.round(22 - s[2] * k * f) * W + Math.round(30 - s[0] * k * f)]; assert.ok(at(1) > 2, `${s} shadow ${at(1)}`); assert.ok(at(-1) < 0.5, `${s} sunny side ${at(-1)}`); assert.ok(at(3) < 0.5, `${s} end`); }
  const o = toHalf(new Float32Array([1, 0.5, -4, 100]), new Uint16Array(8), 1); assert.deepEqual([...o], [0, 0x3c00, 0, 0x3800, 0, 0xc400, 0, 0x5640]); assert.ok(shadowDir([1, 0, 0])[1] > 0.1);
});
test('lamp light: bright below the lamp, nothing far away', () => { const p = paintLamps([{ x: 20, z: 20, y: 4, floor: 1, reach: 8, power: 1, color: [1, 0.6, 0.2] }], { x0: 0, z0: 0, w: 64, d: 64 }, 1); assert.ok(p.data[(20 * 64 + 20) * 4] > 180); assert.equal(p.data[(20 * 64 + 20) * 4 + 3], 9); assert.equal(p.data[(50 * 64 + 50) * 4], 0); });
