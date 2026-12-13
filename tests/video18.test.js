import './v27mode.mjs';   // v30: this file tests v27 movement (see v27mode.mjs)
// v18: the bugs seen in the Quest video of v17 (2026-12-12), each rebuilt in the real per-frame physics.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LEGACY as CONFIG } from './legacyPull.mjs';   // old hold-to-pull mode (see legacyPull.mjs)
import { v3, len, dist } from '../src/physics/vec.js';
import { makeBox } from '../src/physics/collision.js';
import { attachWeb } from '../src/physics/web.js';
import { arenaBoxes } from '../src/world/arenaLayout.js';
import { makeSim, run, web, chest, FRAME } from './scenarios.mjs';
import { grip } from './pullScenarios.mjs';

/** Standing on the floor at (x, z) in the test street, hands resting on the floor. */
function standing(x, z) {
  const m = makeSim(CONFIG, arenaBoxes(), { x, y: 0, z });
  m.s.hands.forEach((h) => { h.gripPos.y = 0.03; });
  run(m, 0.4);
  return m;
}
/** Run `secs`, recording the fastest speed and the most corners wrapped. */
function watch(m, i, secs) {
  let maxSp = 0, maxWraps = 0;
  run(m, secs, () => { maxSp = Math.max(maxSp, len(m.s.rig.velocity)); maxWraps = Math.max(maxWraps, m.s.webs[i].nWraps); });
  return { maxSp, maxWraps };
}

test('video 0–6 s: pull to a web on the END face of a building: you arrive and are held there (no whirl, no speed blow-up)', () => {
  // v17: overshot beside the face, whirled round the spot on a 2 m rope, wrapped its edges, 9 → 81 m/s, 1777 g.
  const m = standing(-6, 14);
  web(m, 0, v3(-12, 12, 5), v3(0, 0, 1));
  grip(m, 0, 1);
  const r = watch(m, 0, 3);
  assert.ok(r.maxSp < CONFIG.webPullMaxSpeed + 3, `fastest ${r.maxSp.toFixed(1)} m/s`);
  assert.equal(r.maxWraps, 0, 'the rope never wraps the edges next to its own web spot');
  assert.ok(m.maxG < 7.5 && m.impact < 5 && m.pen < 0.05 && !m.nan, `maxG ${m.maxG.toFixed(1)} impact ${m.impact.toFixed(1)}`);
  assert.ok(dist(chest(m), m.s.webs[0].visualAnchor) < 1, 'held at the web spot');
  assert.ok(len(m.s.rig.velocity) < 0.5, 'held still');
});

test('video 0–6 s: two webs on the same corner, both pulling: arrive and hold, no blow-up', () => {
  const m = standing(0, 3);
  web(m, 0, v3(-11, 12, 4.5), v3(1, 0, 0));
  web(m, 1, v3(-11, 12.5, 4.6), v3(1, 0, 0));
  grip(m, 0, 1); grip(m, 1, 1);
  const r = watch(m, 0, 3);
  assert.ok(r.maxSp < CONFIG.webPullMaxSpeed + 3, `fastest ${r.maxSp.toFixed(1)}`);
  assert.ok(m.impact < 5 && m.pen < 0.05 && !m.nan);
  assert.ok(dist(chest(m), m.s.webs[0].visualAnchor) < 1, 'held at the spot');
});

test('video 1–2 s: a web shot while STANDING does nothing by itself (no lift into the air, no tug along the floor)', () => {
  // v17: lifted you ~8 m under a hidden pivot in mid-air above the street.
  const m = standing(0, 3);
  const p0 = { ...m.s.rig.position };
  web(m, 0, v3(-11, 12, 4.5), v3(1, 0, 0));
  run(m, 2.5);
  assert.ok(m.s.rig.position.y < 0.2, `lifted to y ${m.s.rig.position.y.toFixed(2)}`);
  assert.ok(Math.hypot(m.s.rig.position.x - p0.x, m.s.rig.position.z - p0.z) < 0.2, 'not dragged along the floor');
  assert.ok(dist(m.s.webs[0].anchor, m.s.webs[0].visualAnchor) < 1e-9, 'the rope goes to where the web really sticks');
});

test('video 1–2 s: ...and Grip on that web still pulls you up to it', () => {
  const m = standing(0, 3);
  web(m, 0, v3(-11, 12, 4.5), v3(1, 0, 0));
  grip(m, 0, 1);
  run(m, 2.5);
  assert.ok(dist(chest(m), m.s.webs[0].visualAnchor) < 1, 'pulled to the web spot');
});

// One web on the right wall, swinging down the street at an angle toward that wall.
function angledSwing(cfg, deg, x0) {
  const STREET = [makeBox(-40, 0, -600, -11, 45, 20), makeBox(11, 0, -600, 40, 45, 20)];
  const a = deg * Math.PI / 180, sp = 18;
  const m = makeSim(cfg, STREET, { x: x0, y: 22, z: 0 }, { x: sp * Math.sin(a), y: -2, z: -sp * Math.cos(a) });
  const c = chest(m);
  attachWeb(m.s.webs[1], v3(11, 40, c.z - 22), c, cfg, 0, 1.2, v3(-1, 0, 0), m.s.rig.velocity);
  let wallT = 0, closest = 99;
  run(m, 2, () => { if (m.s.wallTouch) wallT += FRAME; closest = Math.min(closest, 11 - m.s.rig.position.x); });
  return { m, wallT, closest };
}

test('video 13–15 s: swinging at an angle toward the wall your web is on curves you along it, never into it', () => {
  for (const [deg, x0] of [[15, 5], [25, 5], [25, 0], [35, 3]]) {
    const { m, wallT, closest } = angledSwing(CONFIG, deg, x0);
    assert.equal(wallT, 0, `${deg}° from x ${x0}: touched the wall ${wallT.toFixed(2)} s`);
    assert.ok(closest > 0.6 && m.impact < 1 && m.maxG < 4, `${deg}° x ${x0}: closest ${closest.toFixed(1)} m impact ${m.impact.toFixed(1)} g ${m.maxG.toFixed(1)}`);
    assert.ok(len(m.s.rig.velocity) > 12, `${deg}° x ${x0}: kept your speed (${len(m.s.rig.velocity).toFixed(1)} m/s)`);
  }
});

test('the wall assist is what does it (swingWallBrake 0 = pure physics: you hit the wall)', () => {
  const { wallT, m } = angledSwing({ ...CONFIG, swingWallBrake: 0 }, 35, 3);
  assert.ok(wallT > 0 || m.impact > 1, 'with the assist off the swing reaches the wall');
});

test('the rope can never create energy: a long soft catch adds at most what the rope took out', () => {
  // Hanging on a web and pulled sideways in circles (rope catching every step), with Grip off.
  const m = makeSim(CONFIG, [], { x: 0, y: 20, z: 0 }, { x: 12, y: 0, z: 0 });
  web(m, 0, v3(0, 30, 0));
  const E = () => 0.5 * len(m.s.rig.velocity) ** 2 + -CONFIG.gravity * m.s.rig.position.y;
  const e0 = E(); let maxE = e0;
  run(m, 6, () => { maxE = Math.max(maxE, E()); });
  assert.ok(maxE < e0 + 2, `energy ${e0.toFixed(0)} → max ${maxE.toFixed(0)}`);
});

test('v19 video: hanging (slow) on a web up a wall, gravity swings you in to the wall and holds you there — not hanging far off it', () => {
  for (const [gap0, vx] of [[3, 0], [5, 0], [5, 2]]) {
    const m = makeSim(CONFIG, arenaBoxes(), { x: -11 + gap0, y: 6, z: 3 }, { x: vx, y: 0, z: 0 });
    web(m, 0, v3(-11, 16, 3), v3(1, 0, 0));
    run(m, 4);
    const gap = chest(m).x + 11;
    assert.ok(gap < 0.6, `from ${gap0} m off: ended ${gap.toFixed(2)} m from the wall`);
    assert.ok(m.impact < 2 && m.pen < 0.05 && !m.nan, `soft touch (impact ${m.impact.toFixed(1)})`);
    assert.ok(len(m.s.rig.velocity) < 0.5, 'resting against the wall');
  }
});
