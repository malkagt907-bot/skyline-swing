// v63 (user 2026-12-22, on v62: "really, really good … the cut is still lagging, a bit more sharper … I looked where the web needs to be
// and it pulled me into the wall, a bug … get more of the circle motion"). Before = v62's values (pre63.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { CONFIG as AT71 } from './pre72.mjs';   // v72 changed these on purpose (faster, sooner, firmer): its own limits are in v72.test.js
import { CONFIG as V62 } from './pre63.mjs';
import { CONFIG as V63 } from './pre64.mjs';   // v64: circles are earned; this counts them on v63's own values
import { lookCircle, lookCircles, streetCuts } from './v63cases.mjs';
import { humanCuts } from './v62cases.mjs';
import { shoot } from './v48ropes.mjs';
import { cornerSpot, sideOpen } from '../src/physics/circleWeb.js';
import { createGrid } from '../src/physics/collision.js';
import { effectiveConfig } from '../src/physics/features.js';
const J = JSON.stringify;

test('v63 bug: looking at your web while you circle does not pull you into its wall', () => {
  const a = lookCircles(AT71, 1), b = lookCircles(V62, 1), m = J({ a, b });
  assert.ok(a.wall <= 26 && a.wall < b.wall * 0.45 && a.hard <= 8, m);   // (v64: how many go all the way round now depends on your speed)
});
test('v63: a street circle closes: same speed, web up ahead on a side wall, head still or turned to the web', () => {
  let n = 0, a = 0, b = 0;
  for (const y of [14, 18, 28]) for (const yaw of [-20, 20, 35]) for (const pitch of [30, 45]) for (const sp of [10, 16, 20]) for (const look of [0, 1]) {
    const c = { y, yaw, pitch, sp, look, T: 6.5 }, p = lookCircle(CONFIG, c), o = lookCircle(V63, c), q = lookCircle(V62, c); if (!p) continue; n++; assert.ok(!p.hit && !p.street, J({ c, p }));
    if (o.round >= 330) a++; if (q.round >= 330) b++;
  }
  assert.ok(n > 80 && a >= n * 0.9 && a > b * 1.15, J({ n, a, b }));
});
test('v63 cuts: more of them work, sooner with a web beside you, more speed kept', () => {
  const a = humanCuts(CONFIG), b = humanCuts(V62), m = J({ a, b }); assert.ok(a.pct >= b.pct + 5 && a.kept >= b.kept + 6 && a.lag <= b.lag - 0.04 && a.wall <= b.wall && a.g9 < 7.2, m);
  for (const yaw of [-90, -75, 75, 90]) for (const sp of [12, 18]) for (const before of [2, 5, 8, 11]) {
    const c = { yaw, lk: 0.7, pitch: 30, sp, vy: -2, before, offX: 0 }, q = shoot(CONFIG, c, null, 75, 3.5), t = q.turned * Math.sign(yaw);
    assert.ok(t > 60 && t < 110 && q.walls <= 2, J({ c, q })); if (before <= 5) assert.ok(q.lag < shoot(V62, c, null, 75, 3.5).lag, J({ c, q }));
  }
});
test('v63 cuts in the game\'s own street: more work than in v62, much sooner', () => {
  const a = streetCuts(AT71), b = streetCuts(V62); assert.ok(a.ok >= b.ok + 12 && a.wall <= b.wall && a.lag <= b.lag - 0.1, J({ a, b }));
});
test('v63: a side web sticks at the corner; one shot ahead, or far from any corner, stays where you aimed', () => {
  const cfg = effectiveConfig(CONFIG), grid = createGrid([{ min: { x: 8, y: 0, z: -30 }, max: { x: 30, y: 60, z: 40 } }], 8), n = { x: -1, y: 0, z: 0 }, v = { x: 0, y: 0, z: -15 };
  const q = cornerSpot({ x: 8, y: 25, z: -22 }, n, { x: 0, y: 20, z: -20 }, v, grid, cfg); assert.ok(q && q.z < -29 && q.z >= -30 && q.x === 8 && q.y === 25, J(q));
  assert.equal(cornerSpot({ x: 8, y: 25, z: 5 }, n, { x: 0, y: 20, z: 6 }, v, grid, cfg), null);
  assert.equal(cornerSpot({ x: 8, y: 25, z: -22 }, n, { x: 0, y: 20, z: 5 }, v, grid, cfg), null);
  const w = { lineX: 0, lineZ: -1, offX: -8, offZ: 0, visualAnchor: { x: 8, y: 25, z: -10 } };
  assert.equal(sideOpen(w, { x: 0, y: 20, z: 0 }, v, grid, cfg), false); assert.equal(sideOpen(w, { x: 0, y: 20, z: -28 }, v, grid, cfg), true);
});
