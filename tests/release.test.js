import './v27mode.mjs';   // v30: this file tests v27 movement (see v27mode.mjs)
// v25 (reference videos swing 1–3: swing → let go → fly on → new web): letting go keeps all your
// momentum; the small release boost (webReleaseBoost) arrives spread over webReleaseBoostTime, never
// as a one-frame jump.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { v3, len } from '../src/physics/vec.js';
import { releaseWeb } from '../src/physics/web.js';
import { makeSim, run, web, FRAME } from './scenarios.mjs';

function swingThenRelease(useRig) {
  const m = makeSim(CONFIG, [], { x: 0, y: 30, z: 0 }, { x: 0, y: 0, z: -14 });
  web(m, 1, v3(0, 50, -12));
  run(m, 0.6);
  assert.equal(m.s.webs[1].taut, true, 'rope tight before letting go');
  const before = len(m.s.rig.velocity);
  releaseWeb(m.s.webs[1], m.s.rig.velocity, CONFIG, useRig ? m.s.rig : null);
  const jump = len(m.s.rig.velocity) - before;
  let maxStep = 0, prev = len(m.s.rig.velocity), gain = 0;
  run(m, 0.3, (mm) => { const s = len(mm.s.rig.velocity); maxStep = Math.max(maxStep, Math.abs(s - prev) - 13.5 * FRAME); prev = s; });
  return { jump, maxStep, m };
}

test('release: the boost is spread out (no one-frame pop) and the full boost still arrives', () => {
  const r = swingThenRelease(true);
  assert.ok(Math.abs(r.jump) < 1e-9, `no instant change at the release: ${r.jump.toFixed(2)} m/s`);
  assert.ok(r.maxStep < 0.6, `largest change in one frame ${r.maxStep.toFixed(2)} m/s (old: ${CONFIG.webReleaseBoost} at once)`);
  assert.ok(r.m.s.rig.boostLeft < 1e-6, 'whole boost delivered within the boost time');
  assert.equal(r.m.s.webs[1].active, false);
});

test('release without the rig (old callers) still adds the boost at once, unchanged', () => {
  const r = swingThenRelease(false);
  assert.ok(Math.abs(r.jump - CONFIG.webReleaseBoost) < 1e-6, `jump ${r.jump.toFixed(2)}`);
});
