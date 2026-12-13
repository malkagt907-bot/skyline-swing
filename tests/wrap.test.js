import './v27mode.mjs';   // v30: this file tests v27 movement (see v27mode.mjs)
// Rope wrapping around building corners (v17). Real per-frame physics (runFrame).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { v3, len, dist, sub } from '../src/physics/vec.js';
import { makeBox, raycast } from '../src/physics/collision.js';
import { ropePivot } from '../src/physics/ropeWrap.js';
import { makeSim, run, chest, FRAME } from './scenarios.mjs';
import { attachWeb } from '../src/physics/web.js';
/** Attach web i exactly at `anchor` (no swing-pivot assist: these tests are about the rope itself). */
const web = (m, i, anchor, normal) => attachWeb(m.s.webs[i], anchor, chest(m), m.cfg, null, 0.22, normal, null);

const TOWER = () => [makeBox(-5, 0, -5, 5, 60, 5)];
// No gravity / drag: you fly round the tower like a tetherball, so every corner gets wrapped.
const ROPE = { ...CONFIG, wallPivotAssist: 0 };
const SPACE = { ...ROPE, gravity: 0, airDrag: 0, maxSpeed: 99, terminalVelocity: 0, swingMinHeight: 0 };

/** Does any straight piece of the rope (anchor → wraps → chest) go through a building? */
function ropeBlocked(m, i) {
  const w = m.s.webs[i], pts = [w.anchor];
  for (let k = 0; k < w.nWraps; k++) pts.push(w.wraps[k].p);
  pts.push(chest(m));
  for (let k = 0; k + 1 < pts.length; k++) {
    const a = pts[k], b = pts[k + 1], d = sub(v3(), b, a), L = len(d);
    if (L < 0.6) continue;
    d.x /= L; d.y /= L; d.z /= L;
    const o = v3(a.x + d.x * 0.06, a.y + d.y * 0.06, a.z + d.z * 0.06);
    if (raycast(m.s.world.grid, o, d, L - 0.5, null, {})) return true;
  }
  return false;
}
/** Rope length along its whole path (still part + free part). */
const pathLen = (m, i) => m.s.webs[i].wrapLen + dist(ropePivot(m.s.webs[i]), chest(m));

function orbit() {
  const m = makeSim(SPACE, TOWER(), { x: 21, y: 25, z: 4 }, { x: 0, y: 0, z: 25 });
  web(m, 1, v3(5, 25.22, 4), v3(1, 0, 0));          // web on the east face near its corner, 16 m rope
  return m;
}

test('wrap: flying round a tower, the rope winds round its corners and never passes through it', () => {
  const m = orbit();
  let maxWraps = 0, blocked = 0, worstDv = 0, pv = { ...m.s.rig.velocity };
  run(m, 3, () => {
    maxWraps = Math.max(maxWraps, m.s.webs[1].nWraps);
    if (ropeBlocked(m, 1)) blocked++;
    const v = m.s.rig.velocity; worstDv = Math.max(worstDv, Math.hypot(v.x - pv.x, v.y - pv.y, v.z - pv.z)); pv = { ...v };
  });
  assert.ok(maxWraps >= 2, `wrapped ${maxWraps} corners`);
  assert.equal(blocked, 0, `rope went through the tower in ${blocked} frames`);
  assert.ok(m.pen < 0.05 && !m.nan, `pen ${m.pen}`);
  assert.ok(m.maxG < 6.5, `rope g ${m.maxG.toFixed(1)} (wall impacts counted apart: ${m.impact.toFixed(1)} m/s)`);
});

test('wrap: the rope gets shorter as it winds on (tetherball), and you speed up, nothing jumps', () => {
  const m = orbit();
  const free0 = m.s.webs[1].length, sp0 = len(m.s.rig.velocity);
  let worstJump = 0, prevPath = pathLen(m, 1);
  run(m, 1.5, () => { const p = pathLen(m, 1); worstJump = Math.max(worstJump, Math.abs(p - prevPath)); prevPath = p; });
  assert.ok(m.s.webs[1].length < free0 - 1 && m.s.webs[1].wrapLen > 1, `free rope ${free0.toFixed(1)} → ${m.s.webs[1].length.toFixed(1)}`);
  assert.ok(len(m.s.rig.velocity) >= sp0 - 0.5, `speed ${sp0.toFixed(1)} → ${len(m.s.rig.velocity).toFixed(1)}`);
  assert.ok(worstJump < 0.6, `rope path jumped ${worstJump.toFixed(2)} m in one frame`);
});

test('unwrap: swing back the other way and the rope comes off the corner again', () => {
  const m = orbit();
  let wrapped = false;
  for (let k = 0; k < 300 && !wrapped; k++) { run(m, FRAME); wrapped = m.s.webs[1].nWraps > 0; }
  assert.ok(wrapped, 'wrapped first');
  run(m, 0.2);
  const v = m.s.rig.velocity; v.x = -v.x; v.y = -v.y; v.z = -v.z;   // reverse
  let minWraps = 9, blocked = 0;
  run(m, 2.5, () => { minWraps = Math.min(minWraps, m.s.webs[1].nWraps); if (ropeBlocked(m, 1)) blocked++; });
  assert.equal(minWraps, 0, 'fully unwrapped');
  assert.equal(blocked, 0, 'never through the tower');
});

test('wrap with gravity: swinging round a building corner bends the rope, no jolt', () => {
  const m = makeSim(ROPE, TOWER(), { x: 10, y: 30, z: 0 }, { x: 0, y: 0, z: 12 });
  web(m, 1, v3(5, 45, -3), v3(1, 0, 0));
  let maxWraps = 0, blocked = 0;
  run(m, 2.5, () => { maxWraps = Math.max(maxWraps, m.s.webs[1].nWraps); if (ropeBlocked(m, 1)) blocked++; });
  assert.ok(maxWraps >= 1, 'wrapped');
  assert.equal(blocked, 0);
  assert.ok(m.maxG < 6 && m.pen < 0.05 && !m.nan, `maxG ${m.maxG.toFixed(1)} pen ${m.pen}`);
});

test('wrapping off (ropeMaxWraps 0) = old behaviour, no wraps', () => {
  const m = makeSim({ ...SPACE, ropeMaxWraps: 0 }, TOWER(), { x: 9, y: 25, z: 0 }, { x: 0, y: 0, z: 14 });
  web(m, 1, v3(5, 25.22, 0), v3(1, 0, 0));
  run(m, 2);
  assert.equal(m.s.webs[1].nWraps, 0);
});

test('releasing a wrapped web clears its wraps and keeps your velocity', () => {
  const m = orbit();
  run(m, 1.2);
  assert.ok(m.s.webs[1].nWraps > 0);
  const v0 = { ...m.s.rig.velocity };
  m.s.webs[1].active && (await_release(m));
  assert.equal(m.s.webs[1].nWraps, 0);
  assert.deepEqual({ ...m.s.rig.velocity }, v0);
});
import { releaseWeb } from '../src/physics/web.js';
function await_release(m) { releaseWeb(m.s.webs[1]); }

test('release lift (v26): letting go of a tight web while RISING adds webReleaseLift up; falling / slack / slow: none', () => {
  const c = { ...CONFIG, webReleaseBoost: 0, webReleaseLift: 4, webReleaseBoostMinSpeed: 6 };
  const up = { x: 10, y: 5, z: 0 }; releaseWeb({ active: true, taut: true }, up, c);
  assert.deepEqual(up, { x: 10, y: 9, z: 0 }, 'rising: +4 up');
  const down = { x: 10, y: -5, z: 0 }; releaseWeb({ active: true, taut: true }, down, c);
  assert.deepEqual(down, { x: 10, y: -5, z: 0 }, 'falling: nothing');
  const slack = { x: 10, y: 5, z: 0 }; releaseWeb({ active: true, taut: false }, slack, c);
  assert.deepEqual(slack, { x: 10, y: 5, z: 0 }, 'slack: nothing');
  const slow = { x: 3, y: 2, z: 0 }; releaseWeb({ active: true, taut: true }, slow, c);
  assert.deepEqual(slow, { x: 3, y: 2, z: 0 }, 'slow: nothing');
});

test('release boost: small (webReleaseBoost), only a tight web at speed, along your travel; 0 = pure momentum', () => {
  const vel = { x: 10, y: 0, z: 0 };
  releaseWeb({ active: true, taut: true }, vel, CONFIG);
  assert.ok(Math.abs(vel.x - (10 + CONFIG.webReleaseBoost)) < 1e-9 && vel.y === 0 && CONFIG.webReleaseBoost <= 2, 'default: small push along travel');
  const v0 = { x: 10, y: 0, z: 0 }; releaseWeb({ active: true, taut: true }, v0, { ...CONFIG, webReleaseBoost: 0 });
  assert.deepEqual(v0, { x: 10, y: 0, z: 0 }, '0 = no change');
  const on = { ...CONFIG, webReleaseBoost: 3, webReleaseBoostMinSpeed: 6, webReleaseLift: 0 };
  const v2 = { x: 6, y: 8, z: 0 }; releaseWeb({ active: true, taut: true }, v2, on);
  assert.ok(Math.abs(Math.hypot(v2.x, v2.y) - 13) < 1e-9 && Math.abs(v2.x / v2.y - 0.75) < 1e-9, 'adds 3 m/s, same direction');
  const v3s = { x: 3, y: 0, z: 0 }; releaseWeb({ active: true, taut: true }, v3s, on);
  assert.equal(v3s.x, 3, 'slow: no boost');
  const v4 = { x: 10, y: 0, z: 0 }; releaseWeb({ active: true, taut: false }, v4, on);
  assert.equal(v4.x, 10, 'slack web: no boost');
});
