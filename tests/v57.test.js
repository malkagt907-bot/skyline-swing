// v57 trueWeb: ONE honest web, from what the user says in the video of 2026-12-21 19:43 (docs/VIDEO_ANALYSIS_v57_narrated.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { CONFIG as V60 } from './pre61.mjs';   // v61 circleWeb changed these rules on purpose (tests/v61.test.js); v60's web stays as the way back
import { CONFIG as V64 } from './pre65.mjs';   // v65: in the air your hand decides where a pull goes, not the web (tests/v65.test.js)
import { CONFIG as V56 } from './pre57.mjs';
import { flyLike } from './v56cases.mjs';
import { spam, onePull, turn, tether, jumpOn, two } from './v57cases.mjs';
import { roofPulls } from './v54cases.mjs';
import { cuts } from './v48ropes.mjs';
import { start, shootWeb } from './v50cases.mjs';
import { runFrame } from '../src/physics/step.js';
import { hunt } from './playFuzz.mjs';
const J = JSON.stringify;

test('one press = one web: held for 6 s it never moves, never shoots on by itself, never goes loose (22:33, 22:52, 23:43)', () => {
  for (const [yaw, pitch] of [[0, 30], [20, 40], [-35, 25], [70, 20], [-90, 15]]) {
    const s = start(CONFIG, { map: 'arena', x: 0, y: 22, z: -20, sp: 14 }), i = yaw >= 0 ? 1 : 0; if (!shootWeb(s, i, yaw, pitch)) continue;
    const w = s.webs[i], at = { ...w.visualAnchor };
    for (let k = 0; k < 432; k++) { runFrame(s, 1 / 72); assert.ok(w.active && w.taut && !w.spent && !s.webs[1 - i].active && !(s.nextEvent >= 0), `${yaw} ${k}`); }
    assert.deepEqual({ ...w.visualAnchor }, at);
  }
});
test('flown like the user: takes you at once, same speed as v56, far fewer jerks, no whip [v60 web]', () => {
  const a = flyLike(V60), b = flyLike(V56), m = J({ a, b });
  assert.ok(a.waitMs < 80 && a.deadPct < 6 && a.whipPct < 0.8, m); assert.ok(a.fwd > 17 && a.fwd < 22 && a.kicks < b.kicks * 0.7, m);   // (v60: a real swing presses harder: up to 3 g at its bottom; was 0.6 / 0.5)
  assert.ok(a.hits <= 14 && a.slowPct < 3, m);
});
test('letting go in time (what you learn): fast and clean; fast tapping works too (12:58) [v60 web]', () => {
  const a = flyLike(V60, 60, { skill: 0.3 }), b = flyLike(V60, 60, { hold: [0.4, 1.2], gap: [0, 0.3] }), m = J({ a, b }); assert.ok(a.fwd > 18 && a.hits <= 8 && a.slowPct < 2, m); assert.ok(b.fwd > 18 && b.hits <= 4 && b.waitMs < 80, m);
});
test('spamming the pull is not a rocket (23:07): climbs far slower than v56, never faster than 27 m/s or so [v60 web]', () => {
  for (const hands of [[1], [0, 1]]) for (const every of [0.35, 0.5]) { const a = spam(V60, { hands, every }), b = spam(V56, { hands, every }), m = J({ a, b }); assert.ok(a.pulls >= 5 && a.up < 15 && a.up < b.up * 0.75 && a.fast < 27 && a.made === 0, m); }
});
test('a pull goes toward the web, keeps the web, medium strong, soft; a slow draw-back is no pull (7:19)', () => {
  for (const o of [{}, { pitch: 60 }, { pitch: 0 }, { pitch: -30 }, { hands: [0, 1] }, { dist: 60 }, { y: 0, floor: 0, sp: 0 }]) { const r = onePull(V64, o), m = J({ o, r }); assert.ok(r.pulls === 1 && r.on && r.off <= 28 && r.dv > 4 && r.dv < 10.5 && r.g < 8, m); }
  assert.equal(onePull(V64, { haul: 1.3, N: 30 }).pulls, 0);
  const l = onePull(V64, { yaw: -90, pitch: 15, hands: [0] }), r = onePull(V64, { yaw: 90, pitch: 15 }); assert.ok(l.to > 3.5 &&   /* (5 before v63: the web itself now turns you toward it sooner, so the arm adds less) */ Math.abs(l.to - r.to) < 0.2, J({ l, r }));
});
test('360 (17:20): the web decides where you go, not your eyes; left = right; nearer = sharper [v60 web]', () => {
  const t = (yaw, o = {}) => turn(V60, { yaw, ...o }).deg;
  assert.ok(turn(V56, { yaw: 90 }).deg < 15);
  assert.ok(Math.abs(t(30)) < 10 && t(75) > 55 && t(90) > 70 && t(120) > 85, J([t(30), t(75), t(90), t(120)]));
  for (const y of [60, 75, 90, 120, 150]) assert.equal(t(y), t(-y));
  assert.ok(Math.abs(t(-80) - t(-80, { look: 40 })) < 4); assert.ok(t(85, { dist: 9 }) > t(85, { dist: 30 }) + 30);
  const c = cuts(V60), d = cuts(V56); assert.ok(c.ok >= d.ok && c.left === c.right && c.wall === 0, J({ c, d }));
});
test('standing (13:38): the web holds you like a tether, never drags you by itself; jump and it takes you', () => {
  const a = tether(CONFIG), b = jumpOn(CONFIG); assert.ok(a.self === 0 && a.away < 0.35 && a.grounded, J(a)); assert.ok(b.v[2] < -7 && b.y > 1, J(b));
});
test('two webs: the middle; pulls at a roof edge still put you on the roof [v60 web]', () => {
  const v = two(V60); assert.ok(Math.abs(v[0]) < 0.5 && v[2] < -10, J(v)); const r = roofPulls(V60, 1); assert.ok(r.roof >= 38 && r.gMax < 9, J({ roof: r.roof, g: r.gMax }));
});
test('random two-handed play in every direction (the pull to the web; body turns in one frame): no dead webs, far fewer accidents than v56, never inside a building', () => {
  const a = hunt(V64, 40).tot, b = hunt(V56, 40).tot, m = J({ a, b }); assert.ok(a.deadEarly === 0 && a.looseFall === 0 && a.inside === 0 && a.nan === 0 && a.jumpPos === 0, m); assert.ok(a.accident < b.accident * 0.5, m);
});
