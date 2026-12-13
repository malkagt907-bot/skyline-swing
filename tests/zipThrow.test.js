// v21 ZIP THROW (user's reference videos "copy movement 1-3" + answers, docs/VIDEO_ANALYSIS_copy_movement.md):
// a small pull-back of the web hand throws you toward the web spot and the web lets go.
// Harder = faster. Roof edge near → up and over onto the roof. Middle of a wall → arrive softly.
// Both hands → one stronger throw to the middle. Grip does nothing on webs. Holding = the normal swing.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { v3, dist, len } from '../src/physics/vec.js';
import { makeBox } from '../src/physics/collision.js';
import { makeSim, run, web, chest } from './scenarios.mjs';

const TALL = () => [makeBox(-15, 0, -40, 15, 40, -20)];   // face at z = -20, 40 m high
const LOW = () => [makeBox(-15, 0, -40, 15, 14, -20)];    // roof at 14 m
const WALL_N = v3(0, 0, 1);

function lookAt(m, p) {
  const c = chest(m), dx = p.x - c.x, dy = p.y - (c.y + CONFIG.chestOffset), dz = p.z - c.z, l = Math.hypot(dx, dy, dz);
  m.s.headFwd.x = dx / l; m.s.headFwd.y = dy / l; m.s.headFwd.z = dz / l;
}

/** Stand, shoot web(s), then pull the hand(s) back at `sp` m/s for 0.12 s; watch `secs`. */
function throwTrial({ boxes, spawn, spot, normal = WALL_N, sp, both = null, secs = 2.5, grip = 0, look = true }) {
  const m = makeSim(CONFIG, boxes, spawn);
  run(m, 0.3);
  web(m, 1, spot, normal); if (both) web(m, 0, both, normal);
  run(m, 0.2);
  if (look) lookAt(m, both ? v3((spot.x + both.x) / 2, spot.y, spot.z) : spot);   // v23: looking at the web = throw
  const t0 = m.t; const r = { closest: 1e9, detachT: null, m };
  run(m, secs, (mm, t) => {
    if (t - t0 < 0.12) { mm.s.hands[1].gripPos.z += sp / 72; if (both) mm.s.hands[0].gripPos.z += sp / 72; }
    mm.s.hands[1].grip = grip; mm.s.hands[1].gripDown = grip > 0.5;
    r.closest = Math.min(r.closest, dist(chest(mm), both ? v3((spot.x + both.x) / 2, spot.y, spot.z) : spot));
    if (r.detachT === null && !mm.s.webs[1].active) r.detachT = t - t0;
    if (r.roofT === undefined && mm.s.rig.position.y > 13.9) r.roofT = t - t0;
  });
  return r;
}

test('throw: a small pull-back from the street throws you to a wall spot 12 m up; the web lets go; soft arrival', () => {
  const r = throwTrial({ boxes: TALL(), spawn: { x: 0, y: 0, z: -8 }, spot: v3(0, 12, -20), sp: 2.5 });
  const { m } = r;
  assert.ok(r.detachT !== null && r.detachT < 0.25, `web let go at ${r.detachT}`);
  assert.equal(m.s.webs[1].active, false, 'no web after the throw (you fly free)');
  assert.ok(r.closest < 1.0, `got to the spot: closest ${r.closest.toFixed(2)} m`);
  assert.ok(m.impact < 3, `soft arrival: impact ${m.impact.toFixed(1)} m/s`);
  assert.ok(m.maxG < 12 && !m.nan && m.pen < 0.05, `push ${m.maxG.toFixed(1)} g (spread, no one-frame kick), pen ${m.pen.toFixed(3)}`);
});

test('throw: harder pull-back = faster throw', () => {
  const a = throwTrial({ boxes: LOW(), spawn: { x: 0, y: 0, z: -8 }, spot: v3(0, 12.5, -20), sp: 2.5 });
  const b = throwTrial({ boxes: LOW(), spawn: { x: 0, y: 0, z: -8 }, spot: v3(0, 12.5, -20), sp: 5 });
  // (v23: measured as time to the roof + top speed; both are squeezed by the air resistance above 16 m/s,
  //  so a 2× harder pull-back gets there ~0.13 s sooner on this 15 m throw)
  assert.ok(b.roofT < a.roofT - 0.1 && b.m.maxSp > a.m.maxSp + 3, `to the roof in ${b.roofT?.toFixed(2)} s (5 m/s pull-back) vs ${a.roofT?.toFixed(2)} s (2.5 m/s)`);
});

test('throw: web just under a roof edge → you fly up and OVER onto the roof (video 3, 14 s)', () => {
  for (const sp of [2.5, 5]) {
    const { m } = throwTrial({ boxes: LOW(), spawn: { x: 0, y: 0, z: -8 }, spot: v3(0, 12.5, -20), sp });
    const p = m.s.rig.position;
    assert.ok(p.y > 13.9 && p.z < -20.5, `pull ${sp}: ended at y ${p.y.toFixed(1)} z ${p.z.toFixed(1)} (roof: y 14, z < -20)`);
    assert.ok(!m.nan && m.pen < 0.05, 'clean');
  }
});

test('throw: web ON a roof → you land on the roof (clears the edge)', () => {
  const { m } = throwTrial({ boxes: LOW(), spawn: { x: 0, y: 0, z: -4 }, spot: v3(0, 14, -24), normal: v3(0, 1, 0), sp: 3 });
  const p = m.s.rig.position;
  assert.ok(p.y > 13.9 && p.z < -20.5, `ended at y ${p.y.toFixed(1)} z ${p.z.toFixed(1)}`);
  assert.ok(m.impact < 9, `landing ${m.impact.toFixed(1)} m/s (no edge clip)`);
});

test('throw: both hands → one stronger throw to the middle of the two webs, both webs let go', () => {
  const two = throwTrial({ boxes: TALL(), spawn: { x: 0, y: 0, z: -8 }, spot: v3(5, 12, -20), both: v3(-5, 12, -20), sp: 3 });
  assert.equal(two.m.s.webs[0].active || two.m.s.webs[1].active, false, 'both webs let go');
  assert.ok(two.closest < 1.2, `reached the middle: closest ${two.closest.toFixed(2)} m`);
  assert.ok(Math.abs(two.m.s.rig.position.x) < 0.3, `no sideways drift: x ${two.m.s.rig.position.x.toFixed(2)}`);
});

test('throw: slow arm movement (0.8 m/s) is not a pull-back — the web stays, you just hang/swing', () => {
  const { m } = throwTrial({ boxes: TALL(), spawn: { x: 0, y: 0, z: -8 }, spot: v3(0, 12, -20), sp: 0.8, secs: 1 });
  assert.equal(m.s.webs[1].active, true, 'web still attached');
});

test('throw: Grip does nothing on a web (no pull)', () => {
  const a = throwTrial({ boxes: TALL(), spawn: { x: 0, y: 0, z: -8 }, spot: v3(0, 12, -20), sp: 0, secs: 1, grip: 1 });
  const b = throwTrial({ boxes: TALL(), spawn: { x: 0, y: 0, z: -8 }, spot: v3(0, 12, -20), sp: 0, secs: 1, grip: 0 });
  assert.ok(dist(a.m.s.rig.position, b.m.s.rig.position) < 0.01, 'same with and without Grip');
  assert.equal(a.m.s.webs[1].active, true);
});

test('throw: a far web (40 m) is safe — it falls short (game air resistance), no crash, no NaN', () => {
  const { m } = throwTrial({ boxes: TALL(), spawn: { x: 0, y: 0, z: 20 }, spot: v3(0, 15, -20), sp: 3, secs: 3 });
  assert.ok(!m.nan && m.pen < 0.05 && m.maxG < 12, `maxG ${m.maxG.toFixed(1)}`);
});

test('throw: mid-swing pull-back throws you on toward the web spot (you keep flying, no web)', () => {
  const m = makeSim(CONFIG, TALL(), { x: 0, y: 20, z: 5 }, { x: 6, y: 0, z: -8 });
  web(m, 1, v3(0, 30, -20), WALL_N);
  run(m, 0.5);
  lookAt(m, v3(0, 30, -20));
  const t0 = m.t;
  run(m, 0.6, (mm, t) => { if (t - t0 < 0.12) mm.s.hands[1].gripPos.z += 3 / 72; });
  assert.equal(m.s.webs[1].active, false, 'web let go');
  const v = m.s.rig.velocity, c = chest(m);
  const toward = ((0 - c.x) * v.x + (30 - c.y) * v.y + (-19.4 - c.z) * v.z) / dist(c, v3(0, 30, -19.4));
  assert.ok(toward > 8, `flying toward the spot at ${toward.toFixed(1)} m/s`);
  assert.ok(!m.nan && m.maxG < 12);
});

// --- v23: LOOK decides. Looking away from the web while pulling back = a smooth push along the swing,
// web kept ("pull me straight to keep the swing"). BattleGlide VIDEO 3 SWINGS 2–5 s / 12–18 s.
function swingTrial(pull, look = v3(0, 0, -1), secs = 0.7) {
  const m = makeSim(CONFIG, TALL(), { x: 0, y: 20, z: 15 }, { x: 0, y: 0, z: -10 });
  web(m, 1, v3(12, 32, -5), v3(-1, 0, 0));     // a web up and to the side; you swing on down the street (-z)
  run(m, 0.4);
  m.s.headFwd.x = look.x; m.s.headFwd.y = look.y; m.s.headFwd.z = look.z;
  const t0 = m.t, a = v3(12, 32, -5);
  const r = { m, d0: dist(chest(m), a), v0: len(m.s.rig.velocity), maxJerk: 0 };
  m.maxG = 0; m.maxJerkG = 0;
  r.closest = 1e9;
  run(m, secs, (mm, t) => { if (pull && t - t0 < 0.12) mm.s.hands[1].gripPos.z += 3 / 72; r.closest = Math.min(r.closest, dist(chest(mm), a)); });
  r.v1 = len(m.s.rig.velocity); r.d1 = dist(chest(m), a);
  return r;
}

test('swing pull: looking AWAY from the web, a pull-back adds speed along the swing and KEEPS the web', () => {
  const p = swingTrial(true), n = swingTrial(false);
  assert.equal(p.m.s.webs[1].active, true, 'web kept (the swing goes on)');
  assert.ok(p.v1 > n.v1 + 3, `speed ${p.v1.toFixed(1)} vs ${n.v1.toFixed(1)} m/s without the pull`);
  assert.ok(Math.abs(p.d1 - n.d1) < 1.5, `not pulled toward the web: rope distance ${p.d1.toFixed(1)} vs ${n.d1.toFixed(1)} m`);
});

test('swing pull is smooth: no kick (felt load and jerk close to the same swing without it)', () => {
  const p = swingTrial(true), n = swingTrial(false);
  assert.ok(p.m.maxG < n.m.maxG + 2.5, `peak ${p.m.maxG.toFixed(1)} g vs ${n.m.maxG.toFixed(1)} g`);
  assert.ok(p.m.maxJerkG < n.m.maxJerkG + 1, `jerk ${p.m.maxJerkG.toFixed(2)} vs ${n.m.maxJerkG.toFixed(2)}`);
});

test('LOOK decides: the same pull-back while looking AT the web throws you to it (web lets go)', () => {
  const m0 = makeSim(CONFIG, TALL(), { x: 0, y: 20, z: 15 }, { x: 0, y: 0, z: -10 });
  const c = chest(m0), a = v3(12, 32, -5), l = dist(c, a);
  const look = v3((a.x - c.x) / l, (a.y - c.y - CONFIG.chestOffset) / l, (a.z - c.z) / l);
  const p = swingTrial(true, look, 2.5);
  assert.equal(p.m.s.webs[1].active, false, 'web let go: thrown to the spot');
  // (v24: the throw's curve first carries on the way you were moving, then bends to the spot — no corner)
  assert.ok(p.closest < 2, `reached the web spot: ${p.d0.toFixed(1)} → closest ${p.closest.toFixed(1)} m`);
});

test('swing chain bot (v23 controls: swings, pulls back on each swing looking down the street): far, fast, no crashes', async () => {
  const { chain } = await import('./chainSim.mjs');
  for (const o of [{}, { startY: 30, startV: 4 }, { aimUp: 1.3 }, { startY: 8, startV: 6 }]) {
    const r = chain(CONFIG, o), plain = chain(CONFIG, { ...o, yank: 0 });
    assert.ok(r.dist > plain.dist + 15 && r.dist > 200, `went ${r.dist.toFixed(0)} m (no pulling: ${plain.dist.toFixed(0)} m)`);
    assert.ok(r.floorT === 0 && r.wallT < 0.2 && r.minY > 3, `floor ${r.floorT} wall ${r.wallT} lowest ${r.minY.toFixed(1)}`);
    assert.ok(r.maxG < 7, `peak ${r.maxG.toFixed(1)} g`);
  }
});
