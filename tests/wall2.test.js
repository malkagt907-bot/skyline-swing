// v28 rope2 walls: stick like SpidyVR (user's choice), climb with Gorilla hands, run, corners,
// push off, over the top, web off into a swing.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { v3, set } from '../src/physics/vec.js';
import { makeBox } from '../src/physics/collision.js';
import { makeSim, run, web } from './scenarios.mjs';

const EYE = CONFIG.playerEyeHeight;
const away = (m) => { for (const h of m.s.hands) set(h.gripPos, -0.35, EYE - 0.3, 0.1); };   // hands off the wall (+x side)
const WALL = (top = 30) => [makeBox(2, 0, -50, 10, top, 50)];
const stuck = () => { const m = makeSim(CONFIG, WALL(), { x: 0, y: 20, z: 0 }, { x: 3, y: 0, z: 0 }); away(m); run(m, 1.5); return m; };

test('flying slowly into a wall: you stick to it and stay (no sliding down), head off the wall', () => {
  const m = stuck();
  assert.ok(m.s.r2.wall.on);
  const y0 = m.s.rig.position.y; run(m, 3);
  assert.ok(Math.abs(m.s.rig.position.y - y0) < 0.01, `slid ${(m.s.rig.position.y - y0).toFixed(3)} m`);
  assert.ok(2 - (m.s.rig.position.x + m.s.headLocal.x) > 0.5, 'head kept off the wall');
  assert.equal(m.pen, 0); assert.ok(m.maxG < 3.5, `max ${m.maxG.toFixed(2)} g`);
});

test('falling down a wall fast: you grab it and stop within ~1.5 s (no long slide)', () => {
  const m = makeSim(CONFIG, WALL(), { x: 0, y: 25, z: 0 }, { x: 2, y: 0, z: 0 }); away(m); run(m, 3);
  assert.ok(m.s.r2.wall.on); assert.ok(m.s.rig.position.y > 13, `y ${m.s.rig.position.y.toFixed(1)}`);
  assert.ok(Math.abs(m.s.rig.velocity.y) < 0.01);
});

test('wall run: coming in at an angle you run along the wall, then come to rest on it', () => {
  const m = makeSim(CONFIG, WALL(), { x: 0, y: 25, z: 0 }, { x: 6, y: 0, z: -14 }); away(m); run(m, 4);
  assert.ok(m.s.r2.wall.on); assert.ok(m.s.rig.position.z < -20, `ran ${m.s.rig.position.z.toFixed(1)} m`);
  assert.ok(Math.hypot(m.s.rig.velocity.x, m.s.rig.velocity.z) < 0.5, 'came to rest');
  assert.ok(m.maxG < 3.5, `max ${m.maxG.toFixed(2)} g`);
});

test('carry never makes you faster than you came in', () => {
  const m = makeSim(CONFIG, WALL(), { x: 0, y: 25, z: 0 }, { x: 10, y: 0, z: -10 }); away(m);
  const sp0 = Math.hypot(10, 10); let maxSp = 0; run(m, 1, (mm) => { maxSp = Math.max(maxSp, Math.hypot(mm.s.rig.velocity.x, mm.s.rig.velocity.z)); });
  assert.ok(maxSp <= sp0 + 0.05, `${maxSp.toFixed(2)} > ${sp0.toFixed(2)}`);
});

test('Gorilla hands on the wall: pushing off jumps you away from it', () => {
  const m = stuck(); const h = m.s.hands[1]; set(h.gripPos, 0.2, EYE - 0.2, 0);
  run(m, 0.6, () => { if (!h.contact) h.gripPos.x += 1 / 72; }); assert.ok(h.contact, 'hand reached the wall');
  run(m, 0.15, () => { h.gripPos.x += 3 / 72; }); run(m, 0.4);
  assert.equal(m.s.r2.wall.lastLeft, 'push'); assert.ok(!m.s.r2.wall.on); assert.ok(m.s.rig.velocity.x < -2, `vx ${m.s.rig.velocity.x.toFixed(2)}`);
});

test('Gorilla hands on the wall: pulling down climbs it (no gravity fighting you), you stay on it', () => {
  const m = stuck(); const h = m.s.hands[1]; const y0 = m.s.rig.position.y;
  for (let k = 0; k < 4; k++) {
    set(h.gripPos, 0.2, EYE + 0.1, 0); run(m, 0.5, () => { if (!h.contact) h.gripPos.x += 1 / 72; });
    run(m, 0.4, () => { if (h.contact) h.gripPos.y -= 1.2 / 72; });
    set(h.gripPos, -0.35, EYE - 0.3, 0.1); run(m, 0.2);
  }
  assert.ok(m.s.rig.position.y - y0 > 2, `climbed ${(m.s.rig.position.y - y0).toFixed(2)} m`); assert.ok(m.s.r2.wall.on);
});

test('over the top: going up past the wall top hops you onto the roof', () => {
  const m = makeSim(CONFIG, WALL(22), { x: 0, y: 17, z: 0 }, { x: 4, y: 10, z: 0 }); away(m); run(m, 2.5);
  assert.equal(m.s.r2.wall.lastLeft, 'crest'); assert.ok(m.s.rig.grounded); assert.ok(m.s.rig.position.x > 2.5 && m.s.rig.position.y >= 21.99);
});

test('corners: slow = round the corner onto the next face; fast = fly on past it (no 10 g turn)', () => {
  const slow = makeSim(CONFIG, [makeBox(2, 0, -10, 10, 30, 10)], { x: 1.4, y: 20, z: -7 }, { x: 0, y: 0, z: 0 }); away(slow);
  slow.s.r2.wall.on = true; slow.s.rig.onWall = true; set(slow.s.r2.wall.n, -1, 0, 0);
  // walk along the wall at 2 m/s (like Gorilla hands would), keeping the wall on your right
  run(slow, 2.5, (mm) => { if (mm.s.r2.wall.on && mm.t < 2.2) { const n = mm.s.r2.wall.n; mm.s.rig.velocity.x = -n.z * 2; mm.s.rig.velocity.z = n.x * 2; } });
  assert.ok(slow.s.rig.position.z < -10.3 && slow.s.rig.position.x > 2.3, `slow ended at x ${slow.s.rig.position.x.toFixed(1)} z ${slow.s.rig.position.z.toFixed(1)}`);
  assert.ok(slow.s.r2.wall.on, 'still on the wall round the corner');
  const fast = makeSim(CONFIG, [makeBox(2, 0, -10, 10, 30, 10)], { x: 0, y: 20, z: 0 }, { x: 3, y: 0, z: -12 }); away(fast); run(fast, 2.5);
  assert.equal(fast.s.r2.wall.lastLeft, 'corner'); assert.ok(fast.s.rig.position.z < -15); assert.ok(fast.maxG < 3.5, `max ${fast.maxG.toFixed(2)} g`);
});

test('a web to another building pulls you off the wall straight into a swing', () => {
  const m = stuck(); web(m, 0, v3(-25, 35, -10)); run(m, 2);
  assert.equal(m.s.r2.wall.lastLeft, 'web'); assert.ok(m.s.rig.position.x < -5); assert.ok(m.maxG < 3.5, `max ${m.maxG.toFixed(2)} g`);
});

test('standing on the street next to a wall: no wall stick (Gorilla walking as before)', () => {
  const m = makeSim(CONFIG, WALL(), { x: 1.4, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }); away(m); run(m, 1);
  assert.ok(!m.s.r2.wall.on); assert.ok(m.s.rig.grounded);
});

test('a wall you just left does not catch you again at once', () => {
  const m = stuck(); m.s.rig.velocity.x = -2; run(m, 1 / 72);
  assert.ok(!m.s.r2.wall.on); m.s.rig.velocity.x = 1; run(m, 0.15);
  assert.ok(!m.s.r2.wall.on, 'caught again within wallRecatchTime');
});
