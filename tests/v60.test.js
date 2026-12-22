// v60: the swing has the shape of the reference videos: drop, low fast sweep, strong rise, let go (docs/VIDEO_ANALYSIS_v60_swing_shape.md)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { CONFIG as V60 } from './pre61.mjs';   // v61 circleWeb changed these rules on purpose (tests/v61.test.js); v60's web stays as the way back
import { shape } from './v60cases.mjs';
import { flyLike } from './v56cases.mjs';
import { open } from './v57cases.mjs';
import { runFrame } from '../src/physics/step.js';

test('v60: swings drop and rise (v59 rose 5 m, only 13 % of the rises were over 10 m)', () => {
  const a = shape(CONFIG, 40, { hold: [1.5, 3] }), m = JSON.stringify(a);
  assert.ok(a.rise > 10 && a.fall > 5.5 && a.up > 8 && a.bigPct > 55, m);
});
test('v60: let go while rising: fast and hardly ever on the street [v60 web]', () => {
  const r = flyLike(V60, 40, { skill: 0.6 });
  assert.ok(r.fwd > 19.5 && r.street <= 4, JSON.stringify(r));
});
test('v60: past a web it never speeds your fall up beyond gravity, and is no elevator', () => {
  for (const dist of [9, 12, 25, 40]) for (const pitch of [0, 15, 40]) {
    const { s } = open(CONFIG, { yaw: 12, pitch, dist, sp: 16, vy: 0, y: 60 }), at = Math.max(...s.webs.filter((w) => w.active).map((w) => w.visualAnchor.y));
    let py = s.rig.velocity.y, top = -1e9;
    for (let k = 0; k < 288; k++) {
      runFrame(s, 1 / 72);
      const v = s.rig.velocity.y;
      if (v < -6 && s.webs.every((w) => !w.active || w.visualAnchor.z > s.rig.position.z)) assert.ok((v - py) * 72 > -1.4 * 9.81 * 5 / 3, `${dist} m ${pitch}: ${((v - py) * 72).toFixed(1)} m/s² down at ${k}`);   // (5/3: 1 or 2 physics steps per frame)
      py = v; top = Math.max(top, s.rig.position.y);
    }
    assert.ok(top < Math.max(60, at) + 22, `${dist} m ${pitch}: went up to ${top.toFixed(1)}, web at ${at.toFixed(1)}`);
  }
});
test('v60: a long web shot while falling takes you forward out of the fall before the street', () => {
  for (const [y, vy, sp] of [[25, -8, 3], [18, -6, 0.5], [30, -12, 8]]) {
    const { s } = open(CONFIG, { yaw: 8, pitch: 25, dist: 48, sp, vy, y, floor: 0 });
    let low = 99; for (let k = 0; k < 130; k++) { runFrame(s, 1 / 72); low = Math.min(low, s.rig.position.y); }
    assert.ok(low > 1 && -s.rig.velocity.z > 10, `${y} ${vy}: low ${low.toFixed(1)}, forward ${(-s.rig.velocity.z).toFixed(1)}`);
  }
});
