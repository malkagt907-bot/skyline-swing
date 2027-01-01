import test from 'node:test'; import assert from 'node:assert/strict';
import { makePace, PACE } from '../src/city/pace.js'; import { CONFIG } from '../src/config.js';
const run = (p, fps, s) => { for (let k = 0; k < fps * s; k++) p.step(1 / fps); return p.scale; }, last = PACE.levels.at(-1), first = PACE.levels[0];
test('city pace: fluid = nothing gets worse, also with single hiccups', () => { const p = makePace(); for (let k = 0; k < 72 * 60; k++) p.step(k % 90 === 0 ? 0.05 : 1 / 72); assert.equal(p.scale, 1); assert.equal(run(makePace(), 90, 30), 1); });
test('city pace: 60 to 68 pictures per second (one in six late) never costs sharpness', () => { const p = makePace(); for (let k = 0; k < 72 * 120; k++) p.step(k % 6 === 0 ? 2 / 72 : 1 / 72); assert.ok(p.sharp >= PACE.levels[PACE.begin][1]); assert.equal(p.scale, 1); });
test('city pace: too slow = fewer details first, then a little less sharp, and NEVER less sharp than the headset itself', () => {
  const p = makePace(); run(p, 45, 9); assert.ok(p.scale < 1); assert.equal(p.sharp, PACE.levels[PACE.begin][1]); run(p, 45, 120); assert.equal(p.scale, last[0]); assert.equal(p.sharp, last[1]);
  for (const [, s] of PACE.levels) assert.ok(s * CONFIG.framebufferCity >= 1, `${s} of the picture is blurry`);
});
test('city pace: long stops and loading do not count', () => { const p = makePace(); for (let k = 0; k < 500; k++) p.step(0.4); for (let k = 0; k < 45 * 60; k++) p.step(1 / 45, true); assert.equal(p.level, PACE.begin); });
test('city pace: comes back step by step once it is fluid, and a step that does not hold is tried later and later', () => {
  const p = makePace(); run(p, 45, 120); run(p, 72, 400); assert.equal(p.scale, first[0]); assert.equal(p.sharp, first[1]);
  const q = makePace(); let ups = 0, was = q.level; for (let s = 0; s < 600; s++) { run(q, q.level === 0 ? 45 : 72, 1); if (q.level < was) ups++; was = q.level; } assert.ok(ups <= 8, ups + ' tries in 10 minutes');
});
