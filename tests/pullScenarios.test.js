// Web rebuild (v16) acceptance tests: shooting/attaching, and PULLING in every situation.
// Pull input = Grip held on the web hand, through the real per-frame physics (runFrame).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { v3, len, dist } from '../src/physics/vec.js';
import { createGrid, makeBox, raycast } from '../src/physics/collision.js';
import { createWeb, attachWeb, findWebTarget } from '../src/physics/web.js';
import { runFrame } from '../src/physics/step.js';
import { PULLS, distancesAndAngles, fmtPull, grip, track, dWeb } from './pullScenarios.mjs';
import { makeSim, run, web } from './scenarios.mjs';

const PULL_G = 6.5 + Math.max(0, (-CONFIG.gravity - 13.73) / 9.81);   // + gravity's extra share at stronger gravity   // most a pull may make you feel (g); the rope's own strength is ropeTurnMaxDecel (6.1 g)

// ---- Shooting / attaching ----
const grid = createGrid([makeBox(-5, 0, -40, 5, 30, -30), makeBox(-5, 0, -80, 5, 60, -70)], 8);
const rc = (o, d, m, out) => raycast(grid, o, d, m, null, out);

test('web sticks exactly where you aim, on the NEAREST building (never through one)', () => {
  const hit = findWebTarget(rc, v3(0, 10, 0), v3(0, 0, -1), 70, CONFIG.aimAssistAngle, {});
  assert.ok(hit, 'hit');
  assert.ok(Math.abs(hit.point.z + 30) < 1e-6 && Math.abs(hit.point.y - 10) < 1e-6, `stuck at ${JSON.stringify(hit.point)}`);
  assert.equal(hit.normal.z, 1, 'on the near face');
});
test('aiming at the sky / out of range = no web (no random attachment)', () => {
  assert.equal(findWebTarget(rc, v3(0, 10, 0), v3(0, 1, 0), 70, CONFIG.aimAssistAngle, {}), null);
  assert.equal(findWebTarget(rc, v3(0, 10, 0), v3(0, 0, -1), 20, CONFIG.aimAssistAngle, {}), null, 'building at 30 m, range 20');
});
test('attached web spot never moves (hanging, swinging, pulling)', () => {
  const m = makeSim(CONFIG, [makeBox(-30, 0, -50, 30, 60, -20)], { x: 0, y: 10, z: 0 }, { x: 3, y: 0, z: -6 });
  web(m, 1, v3(0, 30, -20), v3(0, 0, 1));
  const spot = { ...m.s.webs[1].visualAnchor };
  run(m, 1); grip(m, 1, 1); run(m, 2);
  assert.deepEqual({ ...m.s.webs[1].visualAnchor }, spot);
});

// ---- Pulling ----
test('pull from standing, hands resting on the floor: flies to the wall and up to the web spot', () => {
  const { m, r } = PULLS.standingHandsOnFloor();
  const info = fmtPull('standing', m, r);
  assert.ok(r.minD < 1.5 && r.tNear - r.t0 < 2.5, info);
  assert.equal(r.upSteps, 0, `distance went UP while pulling · ${info}`);
  assert.ok(m.maxG < PULL_G && m.impact < 3 && m.pen < 0.05, info);
});
test('the pull builds up smoothly (no snap, no teleport): speed rises over ~0.5 s', () => {
  const { r } = PULLS.standingHandsOnFloor();
  const sp = (k) => len(r.trace[k].v);
  assert.ok(sp(3) < 4, `after 3 frames already ${sp(3).toFixed(1)} m/s`);
  assert.ok(sp(36) > 12, `after 0.5 s only ${sp(36).toFixed(1)} m/s`);
  for (let k = 1; k < r.trace.length; k++) assert.ok(dist(r.trace[k].v, r.trace[k - 1].v) < 1.2, `speed jump at frame ${k}`);
});
test('pull while falling: the pull wins over the fall and gets you close', () => {
  const { m, r } = PULLS.whileFalling();
  assert.ok(r.minD < 4 && m.maxG < PULL_G && !m.nan, fmtPull('whileFalling', m, r));
});
test('pull while swinging: gets you closer AND keeps (adds to) your swing speed', () => {
  const { m, r } = PULLS.whileSwinging();
  const info = fmtPull('whileSwinging', m, r);
  assert.ok(r.d0 - r.minD > 6, info);
  assert.ok(r.speedAfter > r.speedBefore, `momentum cancelled · ${info}`);
  assert.ok(m.maxG < PULL_G, info);
});
test('release mid-pull: velocity unchanged at release, you fly on', () => {
  const { m, r } = PULLS.releaseMidPull();
  assert.ok(r.releaseDv < 1e-9 && r.releaseSpeed > 15 && r.coast > 10, fmtPull('releaseMidPull', m, r));
});
test('two webs pulled together: one arm strength (no double force), no sideways drift', () => {
  const { m, r } = PULLS.twoWebs();
  assert.ok(r.d0 - r.minD > 10 && r.sideDrift < 0.5 && m.maxG < PULL_G, fmtPull('twoWebs', m, r));
});
test('a building in the way stops the pull (never through it), then you go over it', () => {
  const { m, r } = PULLS.blockInTheWay();
  assert.ok(m.pen < 0.05, `inside the block ${m.pen}`);
  assert.ok(r.minD < 1.5, fmtPull('blockInTheWay', m, r));
});
test('short pull (3 m): arrives gently, no overshoot', () => {
  const { m, r } = PULLS.shortDistance();
  assert.ok(r.minD < 1 && r.maxClose < 10 && r.upSteps === 0 && m.maxG < PULL_G, fmtPull('shortDistance', m, r));
  assert.ok(m.maxY < 2.5 + 2.5, `rose to ${m.maxY.toFixed(1)}`);
});
test('high-speed pull (25 m/s): closer, no jolt, nothing breaks', () => {
  const { m, r } = PULLS.highSpeed();
  assert.ok(r.d0 - r.minD > 10 && m.maxG < PULL_G && !m.nan && m.pen < 0.05, fmtPull('highSpeed', m, r));
});
test('a quick yank of the web hand pulls too', () => {
  const { m, r } = PULLS.yank();
  assert.ok(r.d0 - r.minD > 8, fmtPull('yank', m, r));
});
test('pull from 8 / 20 / 40 / 60 m, web high / level / below: always reaches the spot, never over 6.5 g', () => {
  for (const x of distancesAndAngles()) {
    const tag = `${x.D} m ${x.name}: d ${x.r.d0.toFixed(1)} → ${x.r.minD.toFixed(1)}, ${x.maxG.toFixed(1)} g`;
    assert.ok(x.r.minD < 4, tag);
    assert.ok(x.maxG < PULL_G && x.pen < 0.05 && !x.nan, tag);
    if (x.name !== 'below') assert.ok(x.r.upSteps <= 1, `distance went up ${x.r.upSteps}× · ${tag}`);
  }
});
test('keep holding at the web spot: you are held there, steady (no bobbing)', () => {
  const m = makeSim(CONFIG, [makeBox(-30, 0, -50, 30, 40, -20)], { x: 0, y: 0, z: 0 });
  run(m, 0.3); web(m, 1, v3(0, 12, -20), v3(0, 0, 1)); grip(m, 1, 1);
  run(m, 3);
  const p0 = { ...m.s.rig.position };
  const tr = track(m, 1, 2);
  const worst = Math.max(...tr.map((p) => Math.abs(p.d - tr[0].d)));
  // real movement (position over the 2 s), not the velocity state between steps (that holds one
  // step of gravity, which the hold cancels in the next step)
  const drift = dist(p0, m.s.rig.position) / 2;
  assert.ok(worst < 0.05 && drift < 0.02, `moved ${worst.toFixed(2)} m, drift ${drift.toFixed(3)} m/s`);
});
test('letting go of Grip stops the pull (the web stays, you keep your momentum)', () => {
  const m = makeSim(CONFIG, [makeBox(-30, 0, -80, 30, 60, -50)], { x: 0, y: 20, z: 0 });
  web(m, 1, v3(0, 30, -50), v3(0, 0, 1));
  grip(m, 1, 1); run(m, 0.8); grip(m, 1, 0);
  const v0 = { ...m.s.rig.velocity };
  run(m, FRAME_1);
  assert.ok(m.s.webs[1].active && m.s.webs[1].pull === 0);
  assert.ok(dist(v0, m.s.rig.velocity) < 0.5, 'no sudden stop');
});
const FRAME_1 = 1 / 72;
test('pulling is frame-rate independent: 72 / 90 / 120 fps end within 0.3 m', () => {
  const ends = [];
  for (const fps of [72, 90, 120]) {
    const m = makeSim(CONFIG, [makeBox(-30, 0, -50, 30, 60, -20)], { x: 0, y: 10, z: 0 });
    web(m, 1, v3(0, 25, -20), v3(0, 0, 1)); grip(m, 1, 1);
    for (let t = 0; t < 1.2; t += 1 / fps) runFrame(m.s, 1 / fps);
    ends.push({ ...m.s.rig.position });
  }
  let spread = 0;
  for (const a of ends) for (const b of ends) spread = Math.max(spread, dist(a, b));
  assert.ok(spread < 0.3, `spread ${spread.toFixed(3)} m`);
});
test('analog grip: a half squeeze pulls more gently than a full one', () => {
  const at = (g) => { const m = makeSim(CONFIG, [makeBox(-30, 0, -80, 30, 60, -50)], { x: 0, y: 20, z: 0 });
    web(m, 1, v3(0, 21, -50), v3(0, 0, 1)); const d0 = dWeb(m, 1); grip(m, 1, g); run(m, 0.6); return d0 - dWeb(m, 1); };
  const half = at(0.5), full = at(1);
  assert.ok(full > half * 1.4 && half > 0.5, `half ${half.toFixed(1)} m vs full ${full.toFixed(1)} m`);
});
