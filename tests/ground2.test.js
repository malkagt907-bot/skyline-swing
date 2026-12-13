// v28 rope2 ground protection (skim): no rope shortening, the fall is slowed and turned along the swing.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { v3 } from '../src/physics/vec.js';
import { makeSim, run, web } from './scenarios.mjs';

const G = -CONFIG.gravity;
const E = (m) => { const v = m.s.rig.velocity; return 0.5 * (v.x * v.x + v.y * v.y + v.z * v.z) + G * m.s.rig.position.y; };
// [start height, web spot height, web spot z, start speed z]: ropes long enough to reach the street
const LOW = [[10, 10.5, -12, 0.5], [14, 14.5, -16, 0.5], [20, 16, -25, 0.5], [6, 6.5, -8, 0.5], [30, 25, -30, 4]];

for (const [y0, ay, az, vz] of LOW) test(`low swing from ${y0} m (web at ${ay} m): skims over the street, < 4 g, keeps speed`, () => {
  const m = makeSim(CONFIG, [], { x: 0, y: y0, z: 0 }, { x: 0, y: 0, z: vz }); web(m, 1, v3(0, ay, az));
  let hit = false, skim = 0, minY = 99, speedLow = 0;
  run(m, 3, (mm) => { const r = mm.s.rig; if (r.grounded) hit = true; if (r.skimming) skim++; if (r.position.y < minY) { minY = r.position.y; speedLow = Math.hypot(r.velocity.x, r.velocity.z); } });
  assert.ok(!hit, 'touched the street'); assert.ok(skim > 0, 'skim used'); assert.ok(minY > 0.2, `feet ${minY.toFixed(2)} m`);
  assert.ok(m.maxG < 4, `max ${m.maxG.toFixed(2)} g`); assert.ok(m.maxJerkG < 2, `jerk ${m.maxJerkG.toFixed(2)} g`);
  assert.ok(speedLow > 2, `speed along the street ${speedLow.toFixed(1)}`);
});

test('the skim never adds energy (it only turns the fall along the swing)', () => {
  const m = makeSim({ ...CONFIG, airDrag: 0 }, [], { x: 0, y: 14, z: 0 }, { x: 0, y: 0, z: 0.5 }); web(m, 1, v3(0, 14.5, -16));
  const e0 = E(m); let worst = -1e9;
  run(m, 3, () => { worst = Math.max(worst, E(m) - e0); });
  assert.ok(worst < 0.5, `energy rose by ${worst.toFixed(2)} J/kg`);
});

test('the rope never shortens itself near the street (no hidden reel)', () => {
  const m = makeSim(CONFIG, [], { x: 0, y: 10, z: 0 }, { x: 0, y: 0, z: 0.5 }); web(m, 1, v3(0, 10.5, -12));
  let L = m.s.webs[1].length;
  run(m, 1.5, (mm) => { const w = mm.s.webs[1]; L = w.length; });
  assert.ok(L > 10, `rope ${L.toFixed(2)} m`);   // only the hand's slack is taken in
});

test('no web: falling / jumping lands normally (no skim)', () => {
  const m = makeSim(CONFIG, [], { x: 0, y: 10, z: 0 }); let sk = false;
  run(m, 2, (mm) => { if (mm.s.rig.skimming) sk = true; });
  assert.ok(!sk); assert.ok(m.s.rig.grounded);
});

test('a web spot BELOW you does not hold you up (no skim while it is under the chest)', () => {
  const m = makeSim(CONFIG, [], { x: 0, y: 6, z: 0 }); web(m, 1, v3(0, 2, -12));
  let skBelow = false; run(m, 0.5, (mm) => { if (mm.s.rig.skimming && mm.s.rig.position.y + mm.s.headLocal.y > 2) skBelow = true; });
  assert.ok(!skBelow);
});
