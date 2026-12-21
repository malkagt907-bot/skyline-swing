// v56 webGrab (user 2026-12-21 on v55: "you did not change nothing"): a fresh web did nothing for ~1.1 s, then whipped you.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { CONFIG as V55 } from './pre56.mjs';
import { flyLike } from './v56cases.mjs';
import { start, shootWeb } from './v50cases.mjs';
import { runFrame } from '../src/physics/step.js';
import { drifts } from './v54cases.mjs';
import { cuts } from './v48ropes.mjs';

test('flown like the user (moving arms, real map): a web takes you at once and carries you, no whip', () => {
  const a = flyLike(CONFIG), b = flyLike(V55), m = JSON.stringify({ a, b });
  assert.ok(b.waitMs > 800 && a.waitMs < 130, m); assert.ok(b.deadPct > 60 && a.deadPct < 20, m);
  assert.ok(a.whipPct < 2.5 && a.jolt < b.jolt * 0.25, m); assert.ok(a.fwd >= 17 && a.hits <= 5 && a.street <= 6, m);
});
test('long holds (2–5 s) keep you flying', () => {
  const a = flyLike(CONFIG, 60, { hold: [2, 5] }), b = flyLike(V55, 60, { hold: [2, 5] }), m = JSON.stringify({ a, b }); assert.ok(a.fwd >= b.fwd + 1.5 && a.slowPct <= 3 && a.hits <= 5, m);
});
test('the pull never pumps you: it adds no speed above grabSpeed', () => {
  const s = start(CONFIG, { map: 'arena', x: 0, y: 26, z: -10, sp: 27 }); shootWeb(s, 1, 25, 20); const E = () => { const v = s.rig.velocity; return (v.x * v.x + v.y * v.y + v.z * v.z) / 2 + 9.81 * s.rig.position.y; };
  const e0 = E(); for (let k = 0; k < 60; k++) { runFrame(s, 1 / 72); if (Math.hypot(s.rig.velocity.x, s.rig.velocity.y, s.rig.velocity.z) < 23) break; assert.ok(E() < e0 + 12, `${k} ${E() - e0}`); }
});
test('standing on the street a web still does nothing by itself', () => {
  const s = start(CONFIG, { map: 'arena', x: 0, y: 0, z: -20, sp: 0 }); for (let k = 0; k < 40; k++) runFrame(s, 1 / 72); const z = s.rig.position.z, x = s.rig.position.x; shootWeb(s, 1, 35, 40);
  for (let k = 0; k < 150; k++) runFrame(s, 1 / 72); assert.ok(Math.hypot(s.rig.position.x - x, s.rig.position.z - z) < 0.02 && s.rig.position.y < 0.05);
});
test('drifts and cuts at least as good as v55, left = right', () => {
  const a = drifts(CONFIG), b = drifts(V55), c = cuts(CONFIG), d = cuts(V55), m = JSON.stringify({ a, b, c, d }); assert.ok(a.ok >= b.ok && c.ok >= d.ok && c.left === c.right && Math.abs(a.left - a.right) <= 6, m);
});
