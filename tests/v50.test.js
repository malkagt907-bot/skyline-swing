// v50 (user, Quest videos 2026-12-20): a web you keep holding holds YOU (it went dead and dropped you to the street); the
// pull goes to the web you look at, 360, without a jolt; the rope passes through buildings; a bit shorter, a little stretch.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { runFrame } from '../src/physics/step.js';
import { holdStats, pullTable, start, shootWeb } from './v50cases.mjs';
import { cases as starts } from './v41cases.mjs';
import { chain } from './chainSim.mjs';

const OFF = { ...CONFIG, features: { ...CONFIG.features, swingHold: false, pull360: false, swingCarry: false } };

test('swingHold: holding one web for 5 s never drops you to the street or drags you back (before: 359 of 828)', () => {
  const now = holdStats(CONFIG), before = holdStats(OFF), t = JSON.stringify({ now, before });
  assert.ok(before.street > 300, t);
  assert.equal(now.street, 0, t); assert.equal(now.back5, 0, t); assert.equal(now.jump, 0, t);
  assert.ok(now.far > before.far && now.g8 <= before.g8, t);
});

test('the normal swing down the street stays as smooth, fast and high as v49 (49 runs)', () => {
  const runs = (c) => { const g = [], sp = [], h = []; for (let y = 14; y <= 38; y += 4) for (let v = 6; v <= 12; v++) { const r = chain(c, { yank: 0, startY: y, startV: v }); g.push(r.maxG); sp.push(r.avgSp); h.push(r.avgY - y); } return { g: g.sort((a, b) => a - b)[g.length >> 1], sp: Math.min(...sp), h: h.reduce((a, b) => a + b, 0) / h.length }; };
  const now = runs(CONFIG), before = runs(OFF), t = JSON.stringify({ now, before });
  assert.ok(now.g < 4.6 && now.g <= before.g + 0.2 && now.sp >= 16 && now.h >= before.h - 0.5, t);
});

test('swingHold: 672 starts in the test map, 4 s on one web: at most a few touch the street (before: about half)', () => {
  const n = (c) => { let t = 0; for (const x of starts()) { const s = start(c, { map: 'arena', x: x.x0, y: x.y0, z: -20, sp: x.sp, vy: x.vy }), l = Math.hypot(...x.aim);
    if (!shootWeb(s, 1, Math.atan2(x.aim[0], -x.aim[2]) * 180 / Math.PI, Math.asin(x.aim[1] / l) * 180 / Math.PI)) continue;
    let hit = false; for (let k = 0; k < 288 && !hit; k++) { runFrame(s, 1 / 72); hit = s.rig.position.y < 0.5; } if (hit) t++; } return t; };
  const now = n(CONFIG), before = n(OFF);
  assert.ok(now <= 6 && before > 250, `now ${now}, before ${before}`);
});

test('swingHold: a web high on a wall, held 20 s: never falls, never cranks you up the wall', () => {
  const s = start(CONFIG, { map: 'arena', x: 0, y: 18, z: -20, sp: 12 });
  assert.ok(shootWeb(s, 1, 40, 35));
  let min = 99, late = 0; for (let k = 0; k < 20 * 72; k++) { runFrame(s, 1 / 72); min = Math.min(min, s.rig.position.y); if (k > 12 * 72) late = Math.max(late, s.rig.position.y); }
  assert.ok(min > 1 && late < 30, `lowest ${min.toFixed(1)}, late highest ${late.toFixed(1)}`);
});

test('pull360: you look toward your web and pull = you fly to it, any side and back, left = right, no snap', () => {
  const now = pullTable(CONFIG), before = pullTable(OFF);
  for (let k = 0; k < now.length; k++) {
    assert.ok(now[k].err <= 20, `${now[k].yaw}°: ${now[k].err}° off the web (before ${before[k].err}°)`);
    assert.ok(now[k].g < 22 && now[k].g < before[k].g / 2, `${now[k].yaw}°: peak ${now[k].g} g (before ${before[k].g})`);
  }
  assert.ok(before[5].err > 30 && before[6].err > 60, 'before: pulls behind you went the wrong way');
});

test('pull360: looking ahead, a pull at a web beside you still carries you forward (the good part)', () => {
  for (const r of pullTable(CONFIG, { lk: 0 })) if (r.yaw >= 150) assert.ok(r.level > 45, `${r.yaw}°: not thrown back (${r.level}° off)`);
});
