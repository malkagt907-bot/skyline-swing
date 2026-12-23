// v59: the user's Quest video 2026-12-22 15:12 (docs/VIDEO_ANALYSIS_v59.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { CONFIG as V60 } from './pre61.mjs';   // v61 circleWeb changed these rules on purpose (tests/v61.test.js); v60's web stays as the way back
import { held } from './v59cases.mjs';
import { flyLike } from './v56cases.mjs';
import { cuts } from './v48ropes.mjs';
import { open } from './v57cases.mjs';
import { runFrame } from '../src/physics/step.js';

test('v59: looking back at your web swings you round to it, speed kept (it flew on to 120 m before) [v60 web]', () => {
  for (const dist of [12, 18, 25, 35]) for (const yaw of [15, 30, 45]) for (const back of [1.5, 2, 3]) {   // (v60: every one; v59 managed 50 of 80 such cases)
    const r = held(V60, { dist, yaw, back, T: 7 });
    assert.ok(r.home > 0 && r.home < 3, `${dist} m at ${yaw}: round after ${r.home} s`);
    assert.ok(r.end < 60 && r.slow > 9, JSON.stringify(r));
  }
});
test('v59: looking on ahead the web never turns you back [v60 web]', () => {
  for (const dist of [25, 45]) { const r = held(V60, { dist, yaw: 15, T: 3 }); assert.ok(r.turn < 40 && r.slow > 14, JSON.stringify(r)); }
});
test('v59: the force of a cut never jumps [v60 web]', () => {
  for (const dist of [6, 12, 25, 45]) for (const yaw of [60, 90, 120, 150]) { const r = held(V60, { dist, yaw, T: 1.2, sp: 18 }); assert.ok(r.kick < 0.9 && r.slow > 11, `${dist} m at ${yaw} ${JSON.stringify(r)}`); }
});
test('v59: a web level with you or below does not yank you down [v60 web]', () => {
  for (const [pitch, most] of [[-25, 13], [-10, 9], [0, 9]]) for (const yaw of [10, 40, 80]) {
    const { s } = open(V60, { yaw, pitch, dist: 30, sp: 16, vy: -2, y: 60 }); for (let k = 0; k < 86; k++) runFrame(s, 1 / 72);
    assert.ok(60 - s.rig.position.y < most, `web ${pitch} at ${yaw}: dropped ${(60 - s.rig.position.y).toFixed(1)} m`);
  }
});
test('v59: faster through the city, no more bumps, cuts kept [v60 web]', () => {
  const f = flyLike(V60, 50), c = cuts(V60);
  assert.ok(f.fwd > 20 && f.hits <= 8 && f.street <= 8, JSON.stringify(f));
  assert.ok(c.ok >= 148, JSON.stringify(c));
});
