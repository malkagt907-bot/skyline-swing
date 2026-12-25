// v65 pullAim360: in the air the pull goes where your hand hauls (user's BattleGlide video 2026-12-23, docs/VIDEO_ANALYSIS_v65.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { CONFIG as AT74 } from './pre75.mjs';   // v75 changed these on purpose (v63's whole swing, sharper pulls to the side / down): its own limits are in v75.test.js
import { CONFIG as V67 } from './pre68.mjs';
import { CONFIG as V64 } from './pre65.mjs';
import { CONFIG as V66 } from './pre67.mjs';
import { haulTest, overRoofs, HANDS, WEBS } from './v65cases.mjs';
import { play } from './playFuzz.mjs';
import { haulSpeed } from '../src/physics/handAim.js';
const J = JSON.stringify;

test('your hand decides, wherever the web sits: down = up, up = down, left = right, right = left, back = on ahead', () => {
  for (const [w, o] of Object.entries(WEBS)) {
    const r = Object.fromEntries(Object.entries(HANDS).map(([k, hand]) => [k, haulTest(AT74, { hand, ...o })])), m = w + J(r);
    for (const k in r) assert.equal(r[k].pulls, 1, m);
    assert.ok(r.down.up > 6 && r.up.up < -4 && r.left.right > 3.5 && r.right.right < -3 && r.back.ahead > 0.8 && r['down back'].up > 6, m);
  }
});
test('soft, and hardly any speed for free: no kick over 4.5 g, a felt push but no rocket (v66: up to about 6 m/s)', () => {
  for (const o of Object.values(WEBS)) for (const hand of Object.values(HANDS)) { const r = haulTest(V66, { hand, ...o }); assert.ok(r.g < 4.5 && r.now - r.was < 6.5, J(r)); }   // (v67 is stronger on purpose: v67.test.js)
  const a = haulTest(V66, { hand: HANDS.back }), b = haulTest(V64, { hand: HANDS.back }); assert.ok(a.g < b.g * 0.6, J({ a, b }));
});
test('a slow hand does nothing, and reaching out to shoot is never a haul', () => {
  for (const hand of Object.values(HANDS)) assert.equal(haulTest(CONFIG, { hand, speed: 1, N: 40 }).pulls, 0);
  assert.equal(haulSpeed({ aimPullSide: 0.3 }, { x: 0, y: 0, z: -6 }, { x: 0, y: 0, z: -1 }), 0);
});
test('over the roofs: a haul down and back about every 2 s keeps you up there (v64: down on the street)', async () => {
  for (const every of [1.2, 1.6, 2]) { const r = await overRoofs(CONFIG, { every }), o = await overRoofs(V64, { every }); assert.ok(r.low > 25 && r.sp > 14, J({ every, r })); if (every > 1.5) assert.ok(o.low < 15, J({ every, o })); }
});
test('turning your body at a human speed does not make more accidental pulls than before', () => {
  // v68: counted per web shot (the web comes off in a pull, so the hand shoots nearly twice as many in the same time)
  let a = 0, b = 0, wa = 0, wb = 0; for (let i = 0; i < 24; i++) { const o = { slew: 450, map: i % 2 ? 'city' : 'arena' }, p = play(CONFIG, i, o).n, q = play(V64, i, o).n; a += p.accident; b += q.accident; wa += p.webs; wb += q.webs; }
  assert.ok(a / wa <= b / wb + 0.02, J({ a, wa, b, wb }));
});
