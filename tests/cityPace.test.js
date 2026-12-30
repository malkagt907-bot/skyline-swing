import test from 'node:test'; import assert from 'node:assert/strict';
import { makePace, PACE } from '../src/city/pace.js';
const run = (p, fps, s) => { for (let k = 0; k < fps * s; k++) p.step(1 / fps); return p.scale; };
test('city pace: fluid = nothing changes, also with single hiccups', () => { const p = makePace(); for (let k = 0; k < 72 * 60; k++) p.step(k % 90 === 0 ? 0.05 : 1 / 72); assert.equal(p.scale, 1); assert.equal(run(makePace(), 90, 30), 1); });
test('city pace: too slow = less detail step by step, never under the least, and not back up', () => { const p = makePace(); assert.ok(run(p, 45, 12) < 1); assert.equal(run(p, 45, 120), PACE.least); assert.equal(run(p, 72, 60), PACE.least); });
test('city pace: long stops do not count', () => { const p = makePace(); for (let k = 0; k < 500; k++) p.step(0.4); assert.equal(p.scale, 1); });
