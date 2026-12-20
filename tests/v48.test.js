// 360° swing guard (user 2026-12-17: "make the swing work 360 — read where you look"). City grid, 4 travel directions,
// looking 90° left … 90° right, web shot where you look. v47 numbers: kept so a later change can't quietly break them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { cases, swing, summary } from './v48cases.mjs';

test('360 swing: looking 60° to a side near a crossing turns you into that street (left and right, 4 directions)', () => {
  for (const c of cases()) { if (c.before !== 4 || Math.abs(c.look) !== 60) continue;
    const r = swing(CONFIG, c); assert.ok(r, JSON.stringify(c));
    assert.ok(Math.sign(r.turned) === Math.sign(c.look) && Math.abs(r.turned) >= 60 && r.walls <= 3, `${JSON.stringify(c)} turned ${r.turned}° walls ${r.walls}`); }
});

test('360 swing: never on the street, no jolt over 6 g, ropes 7–25 m', () => {
  const s = summary(CONFIG);
  assert.equal(s.streetRuns, 0); assert.equal(s.g6, 0);
  assert.ok(s.rope.p10 >= 7 && s.rope.p90 <= 25, JSON.stringify(s.rope));
});

// v48 swingAim (Quest 2026-12-20: "360, left, right: the rope was there but did not work, it just pulled me down"; "too
// long for a cut / drift, it gets me down"). Probe: tests/v48ropes.mjs.
import { cases as ropeCases, shoot, cuts } from './v48ropes.mjs';
import { chain } from './chainSim.mjs';
const OFF = { ...CONFIG, features: { ...CONFIG.features, swingAim: false, swingClose: false, swingHold: false } };

test('swingAim: a web shot beside-and-behind you holds you (v47: dead at once, ~17 m drop), left and right', () => {
  const run = (cfg, sign) => { let n = 0, dead = 0, drop = 0;
    for (const c of ropeCases()) { if (c.yaw * sign < 120 || c.lk !== 0.5) continue; const r = shoot(cfg, c); if (!r) continue; n++; if (r.dead) dead++; drop += r.drop; }
    return { n, dead, drop: drop / n }; };
  for (const sign of [1, -1]) {
    const now = run(CONFIG, sign), before = run(OFF, sign);
    assert.ok(before.dead > before.n * 0.9 && before.drop > 10, JSON.stringify(before));
    assert.ok(now.dead <= now.n * 0.05 && now.drop < 4, JSON.stringify(now));
  }
});

test('swingAim: a stray web behind you while you look ahead never goes dead at once and never drops you', () => {
  for (const c of ropeCases()) { if (Math.abs(c.yaw) < 120 || c.lk !== 0) continue; const r = shoot(CONFIG, c); if (!r) continue;
    assert.ok(!r.dead || r.dead.t > 0.4, `${JSON.stringify(c)} dead at ${r.dead?.t}`); }
});

test('swingAim: cuts turn you round the corner more often, left = right, fewer walls', () => {
  const now = cuts(CONFIG), before = cuts(OFF);
  assert.equal(now.left, now.right);
  assert.ok(now.ok >= before.ok * 1.25 && now.wall < before.wall, JSON.stringify({ now, before }));
});

test('swingAim: the normal swing down the street is exactly the same', () => {
  const OFF = { ...CONFIG, features: { ...CONFIG.features, swingAim: false, swingClose: false } };
  for (const startY of [15, 20, 35]) assert.equal(chain(CONFIG, { yank: 0, startY }).dist, chain(OFF, { yank: 0, startY }).dist);
});
