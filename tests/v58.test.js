// v58: the v57 web gone over again (docs/VIDEO_ANALYSIS_v57_narrated.md, "v58" section).
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { CONFIG as V67 } from './pre68.mjs';
import { CONFIG as V60 } from './pre61.mjs';   // v61 circleWeb changed these rules on purpose (tests/v61.test.js); v60's web stays as the way back
import { lean, nearer, skim, draw, fastHauls, roofSteps } from './v58cases.mjs';
import { spam, turn } from './v57cases.mjs';
import { flyLike } from './v56cases.mjs';

test('a web ahead leans you to its side a little; farther to the side = more, with no sudden step; left = right [v60 web]', () => {
  const m = [10, 20, 30, 40, 50, 60].map((yaw) => lean(V60, { yaw }));
  for (let i = 1; i < m.length; i++) assert.ok(m[i] > m[i - 1], m.join());
  assert.ok(m[2] > 0.3 && m[2] < 2, m.join());
  assert.equal(lean(V60, { yaw: -30 }), lean(V60, { yaw: 30 }));
});
test('two webs: the nearer one takes you to its side [v60 web]', () => {
  assert.ok(Math.abs(nearer(V60, 25, 25)) < 0.05);
  assert.ok(nearer(V60, 12, 35) < -0.3 && nearer(V60, 35, 12) > 0.3);
});
test('crossing open ground with pulls: you skim over it instead of dragging along the floor', () => {
  for (const y of [3, 8, 14]) for (const hands of [[0, 1], [1]]) { const r = skim(CONFIG, { y, hands }); assert.ok(r.groundPct <= 20 && r.dist > 90 /* (100 before v65: a pull adds hardly any speed now) */, JSON.stringify(r)); }
});
test('standing on a web: drawing the hand back walks you in, and it never lifts you', () => {
  const r = draw(CONFIG); assert.ok(r.moved > 0.25 && r.moved < 0.6 && r.y < 0.05, JSON.stringify(r)); assert.equal(r.idle, 0);
});
test('haul after haul: every one is a pull and the web stays on [v67 pull: since v68 the web comes off in a pull]', () => {
  const r = fastHauls(V67, 0.3); assert.ok(r.pulls >= r.made - 1 && r.on, JSON.stringify(r));
});
test('spamming webs and pulls never launches you [v60 web]', () => {
  for (const hands of [[1], [0, 1]]) for (const pitch of [30, 45, 60]) for (const every of [0.35, 0.5, 0.8, 1.3]) { const r = spam(V60, { hands, pitch, every }); assert.ok(r.up < 14, JSON.stringify(r)); }
});
test('pull after pull brings you onto a roof 14 m above', () => {
  for (const dist of [6, 12, 20]) assert.ok(roofSteps(CONFIG, { below: 14, dist }) > 0, `${dist} m away`);
});
test('flying like the user: fast, hardly any wall bumps or street touches, also when holding too long [v60 web]', () => {
  // v60: the swing goes over the top now, so holding on 2–5 s costs speed and drifts you off your line more (was: 3 bumps; 16 m/s, 8 bumps)
  const a = flyLike(V60, 30), b = flyLike(V60, 30, { hold: [2, 5] });
  assert.ok(a.fwd > 18 && a.hits <= 6 && a.street <= 4, JSON.stringify(a));
  assert.ok(b.fwd > 14 && b.hits <= 12 && b.street <= 4, JSON.stringify(b));
});
test('fast tapping keeps you flying', () => { const r = flyLike(CONFIG, 20, { hold: [0.2, 0.5] }); assert.ok(r.fwd > 12, JSON.stringify(r)); });
