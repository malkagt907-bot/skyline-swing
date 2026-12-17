// 360° swing guard (user 2026-12-17: "make the swing work 360 — read where you look"). City grid, 4 travel directions,
// looking 90° left … 90° right, web shot where you look. v47 numbers: kept so a later change can't quietly break them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { cases, swing, summary } from './v48cases.mjs';

test('360 swing: looking 60° to a side near a crossing turns you into that street (left and right, 4 directions)', () => {
  for (const c of cases()) { if (c.before !== 4 || Math.abs(c.look) !== 60) continue;
    const r = swing(CONFIG, c); assert.ok(r, JSON.stringify(c));
    assert.ok(Math.sign(r.turned) === Math.sign(c.look) && Math.abs(r.turned) >= 60 && r.walls <= 3, `${JSON.stringify(c)} turned ${r.turned}° walls ${r.walls}`); }
});

test('360 swing: never on the street, no jolt over 6 g, ropes 7–25 m', () => {
  const s = summary(CONFIG);
  assert.equal(s.streetRuns, 0); assert.equal(s.g6, 0);
  assert.ok(s.rope.p10 >= 7 && s.rope.p90 <= 25, JSON.stringify(s.rope));
});
