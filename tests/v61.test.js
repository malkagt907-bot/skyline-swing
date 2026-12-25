// v61: in the air the web is a real rope: it only pulls along itself, enough speed takes you right round, too little and you
// come back down (docs/VIDEO_ANALYSIS_v61.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { CONFIG as V61 } from './pre62.mjs';   // v62 made the swing slower on purpose (tests/v62.test.js)
import { CONFIG as V75 } from './pre76.mjs';   // v76 carries you round more easily on purpose (a slow shot is checked in tests/v76.test.js)
import { CONFIG as V60 } from './pre61.mjs';
import { circle } from './v61cases.mjs';
import { flyLike } from './v56cases.mjs';
import { cuts } from './v48ropes.mjs';
import { start, shootWeb } from './v50cases.mjs';
import { effectiveConfig } from '../src/physics/features.js';
import { attachCircle, applyCircle } from '../src/physics/circleWeb.js';
import { runFrame } from '../src/physics/step.js';
const F = 1 / 72, J = JSON.stringify, cfg = effectiveConfig(CONFIG);

const rope = (at, point) => { const w = { visualAnchor: at, anchor: { ...at }, lineX: 0, lineZ: 0, cut: 1, floor: false, grabT: 0, lookX: 0, lookZ: 0, lowY: -200 }; attachCircle(w, point, cfg); return w; };

test('v61: one weight everywhere: on a web the same as on your hands', () => {
  assert.equal(cfg.gravity, CONFIG.featureValues.gorilla1210.gravity);
});
test('v61: the web only pulls, only along itself, never pushes', () => {
  for (const at of [{ x: 8, y: 20, z: -20 }, { x: -12, y: 3, z: 5 }, { x: 2, y: 30, z: 1 }]) for (const vel of [[0, -9, -18], [14, 6, 3], [-3, 12, 9]]) {
    const p = { x: 0, y: 0, z: 0 }, w = rope(at, p), rig = { velocity: { x: vel[0], y: vel[1], z: vel[2] }, position: p };
    for (let k = 0; k < 240; k++) {
      const b = { ...rig.velocity }; applyCircle(w, rig, p, cfg, 1 / 120); const v = rig.velocity, dx = v.x - b.x, dy = v.y - b.y, dz = v.z - b.z;
      const nx = at.x - p.x, ny = at.y - p.y, nz = at.z - p.z, l = Math.hypot(nx, ny, nz), al = (dx * nx + dy * ny + dz * nz) / l;
      if (l > 0.5) assert.ok(al >= -1e-9 && Math.hypot(dx, dy, dz) - al < 1e-9, J({ at, vel, k, al }));
      p.x += v.x / 120; p.y += v.y / 120; p.z += v.z / 120; v.y += cfg.gravity / 120;
    }
  }
});
test('v61 (6:56): with speed the circle goes on far past where v60 let go', () => {
  for (const o of [{ dist: 12, pitch: 40, sp: 16, vy: -4 }, { dist: 22, pitch: 40, sp: 20, vy: -8 }, { dist: 22, pitch: 60, sp: 24, vy: -6 }, { dist: 35, pitch: 35, sp: 26, vy: -10 }]) {
    const a = circle(CONFIG, o), b = circle(V60, o), m = J({ o, a, b }); assert.ok(a.around > 260 && a.around > b.around * 1.7 && a.g < 4.9, m);
  }
});
test('v61 (5:39): too slow = no circle, the rope brings you back down', () => {
  const p = { x: 0, y: 0, z: 0 }, w = rope({ x: 0, y: 16, z: -1 }, p), c = { ...effectiveConfig(V75), circlePull: 0, circleCutPull: 0, circleReel: 0, circleWind: 0 }, rig = { velocity: { x: 0, y: 0, z: -12 }, position: p }; let top = -99, back = false;
  for (let k = 0; k < 600; k++) { applyCircle(w, rig, p, c, 1 / 120); const v = rig.velocity; v.y += cfg.gravity / 120; p.x += v.x / 120; p.y += v.y / 120; p.z += v.z / 120; top = Math.max(top, p.y); if (v.z > 3) back = true; }
  assert.ok(top < 12 && back, J({ top, back }));
});
test('v61 (1:08): two webs, one each side: you get speed and height instead of sinking', () => {
  for (const sp of [4, 14]) for (const pitch of [20, 45]) {
    const s = start(CONFIG, { map: 'arena', x: 0, y: 14, z: -20, sp }); assert.ok(shootWeb(s, 0, -25, pitch) && shootWeb(s, 1, 25, pitch)); let fast = 0, low = 99, side = 0;
    for (let k = 0; k < 108; k++) { runFrame(s, F); fast = Math.max(fast, -s.rig.velocity.z); low = Math.min(low, s.rig.position.y); side = Math.max(side, Math.abs(s.rig.position.x)); }
    assert.ok(fast > (sp < 10 ? 8.5 : 16) && low > 11.5 && side < 1, J({ sp, pitch, fast, low, side }));   // v64, v71: from a slow start speed is earned (was 16, then 11)
  }
});
test('v61 cuts: more corners than v60, left = right, no walls', () => {
  const a = cuts(CONFIG), b = cuts(V60), m = J({ a, b }); assert.ok(a.ok >= b.ok + 10 && a.left === a.right && a.wall <= 2 && a.dead === 0, m);
});
test('v61: short swings fly fast and keep off the street; tapping fast works', () => {
  const a = flyLike(V61, 40, { hold: [0.8, 1.6], gap: [0.1, 0.6] }), b = flyLike(V61, 40, { hold: [0.4, 1.2], gap: [0, 0.3] }), m = J({ a, b });
  assert.ok(a.fwd > 21 && a.hits <= 5 && a.street <= 3 && b.fwd > 22 && b.hits <= 3 && b.street <= 4, m);
});
test('v61: letting go once the web is well behind you: fast, few bumps', () => {
  const a = flyLike(V61, 40, { hold: [1.5, 4], gap: [0.3, 0.9], skill: 0.6, sense: 0.7 }); assert.ok(a.fwd > 18 && a.hits <= 6 && a.street <= 3, J(a));
});
test('v61: a web level with you or below never makes you fall faster than your own weight', () => {
  for (const pitch of [0, -10]) { const s = start(CONFIG, { map: 'arena', x: 0, y: 30, z: -20, sp: 14 }); assert.ok(shootWeb(s, 1, 20, pitch)); const y0 = s.rig.position.y; for (let k = 0; k < 72; k++) runFrame(s, F); assert.ok(y0 - s.rig.position.y < 4.905 + 1.5, `${pitch}: ${(y0 - s.rig.position.y).toFixed(1)} m in 1 s`); }
});
