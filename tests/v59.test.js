// v59: the user's Quest video 2026-12-22 15:12 (docs/VIDEO_ANALYSIS_v59.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { held } from './v59cases.mjs';
import { flyLike } from './v56cases.mjs';
import { cuts } from './v48ropes.mjs';
import { open } from './v57cases.mjs';
import { runFrame } from '../src/physics/step.js';

test('v59: looking back at your web swings you round to it, speed kept (it flew on to 120 m before)', () => {
  for (const [dist, yaw] of [[12, 15], [12, 45], [25, 15], [25, 45]]) {
    const r = held(CONFIG, { dist, yaw, back: 3, T: 7 });
    assert.ok(r.home > 0 && r.home < 3, `${dist} m at ${yaw}: round after ${r.home} s`);
    assert.ok(r.end < 45 && r.slow > 9, JSON.stringify(r));
  }
});
test('v59: looking on ahead the web never turns you back', () => {
  for (const dist of [25, 45]) { const r = held(CONFIG, { dist, yaw: 15, T: 3 }); assert.ok(r.turn < 40 && r.slow > 14, JSON.stringify(r)); }
});
test('v59: the force of a cut never jumps', () => {
  for (const dist of [6, 12, 25, 45]) for (const yaw of [60, 90, 120, 150]) { const r = held(CONFIG, { dist, yaw, T: 1.2, sp: 18 }); assert.ok(r.kick < 0.9 && r.slow > 13, `${dist} m at ${yaw} ${JSON.stringify(r)}`); }
});
test('v59: a web level with you or below does not yank you down', () => {
  for (const [pitch, most] of [[-25, 12.5], [-10, 9], [0, 8]]) for (const yaw of [10, 40, 80]) {
    const { s } = open(CONFIG, { yaw, pitch, dist: 30, sp: 16, vy: -2, y: 60 }); for (let k = 0; k < 86; k++) runFrame(s, 1 / 72);
    assert.ok(60 - s.rig.position.y < most, `web ${pitch} at ${yaw}: dropped ${(60 - s.rig.position.y).toFixed(1)} m`);
  }
});
test('v59: faster through the city, no more bumps, cuts kept', () => {
  const f = flyLike(CONFIG, 50), c = cuts(CONFIG);
  assert.ok(f.fwd > 20.8 && f.hits <= 8 && f.street <= 8, JSON.stringify(f));
  assert.ok(c.ok >= 155, JSON.stringify(c));
});
