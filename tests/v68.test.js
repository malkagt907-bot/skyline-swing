// v68 pullSharp (user: "the pull is in hard delay … lazy … when you're pulling the web needs to fade away"):
// the whole push comes while your arm still moves, and the web comes off your hand in the pull.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { CONFIG as V67 } from './pre68.mjs';
import { CONFIG as V69 } from './pre70.mjs';   // (v70 made pulls softer and small arms count later on purpose: two tests guard the values before it)
import { lag } from './v68cases.mjs';
import { pull67 } from './v67cases.mjs';
import { open } from './v57cases.mjs';
import { runFrame } from '../src/physics/step.js';
const F = 1 / 72;

test('the push is there while the arm still moves: half of it within 0.23 s, nearly all within 0.34 s (v67: about 0.4 and 0.6)', () => {
  for (const o of [{}, { hands: [1] }, { hands: [1], dir: [0, -1, 0.2] }, { hands: [1], dir: [0, 1, 0.2] }, { hands: [1], dir: [-1, 0, 0.2] }, { hands: [1], len: 0.25, dur: 0.25 }, { len: 0.6, dur: 0.2 }, { wait: 0.05 }, { wait: 0.15 }]) {
    const r = lag(V69, o), was = lag(V67, o);
    assert.ok(r.t50 <= 230 && r.t90 <= 340, `${JSON.stringify(o)}: half after ${r.t50} ms, 90 % after ${r.t90} ms`);
    assert.ok(r.start <= 125 && r.start <= was.start && r.t50 < was.t50 * 0.65, `${JSON.stringify(o)}: ${was.t50} → ${r.t50} ms`);
  }
});

test('the web comes off the hand in the pull, and the hand can shoot again; a pull is still as strong as in v67', () => {
  for (const hands of [[1], [0, 1]]) {
    const r = lag(V69, { hands });
    assert.ok(r.off !== null && r.off <= 160, `web off after ${r.off} ms`);
    assert.equal(lag(V67, { hands }).off, null);
    const a = pull67(V69, { len: 0.4, dur: 0.28, hands }), b = pull67(V67, { len: 0.4, dur: 0.28, hands });
    assert.ok(a.up > b.up - 1.5 && a.up < b.up + 3 && a.top >= b.top, `climb ${b.up} → ${a.up}`);
  }
});

test('hard, but not a one-frame kick: never more than 16 g; a twitch or a held swing keeps its web', () => {
  assert.ok(lag(CONFIG, { len: 0.7, dur: 0.18 }).g < 16);
  for (const move of [0, 0.03]) {
    const { s } = open(CONFIG, { pitch: 25, dist: 45, sp: 18, y: 60, hands: [1] });
    for (let k = 0; k < 40; k++) { if (move && k >= 20 && k < 23) s.hands[1].gripPos.z += move / 3; runFrame(s, F); }
    assert.ok(s.webs[1].active, `web lost after a move of ${move} m`);
  }
});

test('the drop is told once per hand, as a pull (so the web fades instead of falling)', () => {
  const { s } = open(CONFIG, { pitch: -25, dist: 45, sp: 18, y: 60, hands: [0, 1] }); let n = 0;
  for (let k = 0; k < 72; k++) {
    if (k >= 20 && k < 40) for (const h of s.hands) { h.gripPos.z += 0.022; h.gripPos.y -= 0.012; }
    runFrame(s, F); if (s.dropEvent >= 0) { n += s.dropEvent === 2 ? 2 : 1; assert.ok(s.dropPull); }
  }
  assert.equal(n, 2); assert.ok(!s.webs[0].active && !s.webs[1].active);
});
