import test from 'node:test'; import assert from 'node:assert/strict';
import { makePace, PACE } from '../src/city/pace.js';
const run = (p, fps, s) => { for (let k = 0; k < fps * s; k++) p.step(1 / fps); return p.scale; };
test('city pace: fluid = nothing changes, also with single hiccups', () => { const p = makePace(); for (let k = 0; k < 72 * 60; k++) p.step(k % 90 === 0 ? 0.05 : 1 / 72); assert.equal(p.scale, 1); assert.equal(run(makePace(), 90, 30), 1); });
test('city pace: too slow = less detail step by step, never under the least', () => { const p = makePace(); assert.ok(run(p, 45, 60) < 1); assert.equal(run(p, 45, 120), PACE.least); });
test('city pace: comes back step by step once it is fluid, and a step that does not hold is tried later and later', () => {
  const p = makePace(); run(p, 45, 120); run(p, 72, 300); assert.equal(p.scale, 1); assert.equal(p.sharp, PACE.sharp[0]);
  const q = makePace(); let ups = 0, was = q.sharp; for (let s = 0; s < 600; s++) { run(q, q.sharp >= 1 ? 45 : 72, 1); if (q.sharp > was) ups++; was = q.sharp; } assert.ok(ups <= 8, ups + ' tries in 10 minutes');
});
test('city pace: when less sharpness does not help, the picture stays sharp; loading does not count', () => {
  const p = makePace(); run(p, 45, 60); assert.equal(p.sharp, PACE.sharp[PACE.begin]); assert.ok(p.scale < 1);
  const q = makePace(); for (let k = 0; k < 45 * 60; k++) q.step(1 / 45, true); assert.equal(q.scale, 1); assert.equal(q.sharp, PACE.sharp[PACE.begin]);
});
test('city pace: long stops do not count', () => { const p = makePace(); for (let k = 0; k < 500; k++) p.step(0.4); assert.equal(p.scale, 1); });
