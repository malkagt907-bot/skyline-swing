// v40 (Quest video 2026-12-15 21:18 + user): the swing never pulls you back or vanishes; the pull goes forward + up
// and your arm steers it in any direction.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
const CFG = CONFIG;
import { hug, steer } from './v40cases.mjs';

const V38 = { ...CONFIG, features: { ...CONFIG.features, swingTakeUp: false, swingThrough: false, swingNoBackCatch: false, swingHold: false, swingCarry: false } };

test('v40: swinging along the wall your web is on (video 7–9 s) never pulls you back, the web never vanishes', () => {
  let back38 = 0, back = 0, gone = 0, rise38 = 0, rise = 0, n = 0;
  for (const gap of [1, 2, 4, 7]) for (const sp of [8, 12, 15, 20]) for (const y0 of [5, 8, 14]) for (const [wy, wz] of [[22, -18], [30, -25], [16, -10], [40, -30]]) {
    const a = hug(V38, { gap, sp, y0, wy, wz }), b = hug(CONFIG, { gap, sp, y0, wy, wz });
    n++; if (a.back > 2) back38++; if (b.back > 2) back++; if (b.gone >= 0) gone++; rise38 += a.maxY - y0; rise += b.maxY - y0;
  }
  assert.ok(back38 > 15, `v38: ${back38}/${n} pulled you back > 2 m`);
  assert.equal(back, 0, `now: ${back}/${n} pulled back`);
  assert.equal(gone, 0, `the web vanished by itself in ${gone}/${n}`);
  assert.ok(rise > rise38 * 1.2, // v50: no throw-up while you still hold the web; v53 (was 1.3): swingCarry trades 0.6 m of climb (5.5 → 4.9 m) for speed
    `swings carry you higher: ${(rise / n).toFixed(1)} vs ${(rise38 / n).toFixed(1)} m`);
});

test('v40 pullSteer: in the air a pull goes forward + up, and the arm steers it any way (opposite the hand)', () => {
  const CONFIG = { ...CFG, features: { ...CFG.features, pullToWeb: false, pullAim: false, pullSoft: false } };   // the v40 switch on its own (v41 pullToWeb, v43 pullAim off)
  const back = steer(CONFIG, [0, 0, 1]), down = steer(CONFIG, [0, -1, 1]), left = steer(CONFIG, [-1, 0, 1]), right = steer(CONFIG, [1, 0, 1]), up = steer(CONFIG, [0, 1, 1]);
  for (const r of [back, down, left, right, up]) assert.ok(r.fired, 'every direction fires a pull');
  assert.ok(back.fwd > 8 && back.up > 2, `straight back: forward ${back.fwd} and up ${back.up} m/s`);
  assert.ok(down.up > back.up + 2, `hand down → more up (${down.up} vs ${back.up})`);
  assert.ok(up.up < back.up - 2, `hand up → less up (${up.up})`);
  assert.ok(left.side > 3 && right.side < -3, `hand left → right (${left.side}), hand right → left (${right.side})`);
  const OFF = { ...CONFIG, features: { ...CONFIG.features, pullSteer: false } };
  assert.ok(!steer(OFF, [0, 1, 1]).fired && !steer(OFF, [1, 0, 1]).fired, 'v39: pulling up / toward the web side did nothing');
});
