// v38 (2026-12-14): bug video (no swing from the street), sharp turns, arm-following pull.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { low, turn } from './v38cases.mjs';
const off = (name) => ({ ...CONFIG, features: { ...CONFIG.features, [name]: false } });

test('v38 streetStart: low in the street moving slowly, a high web lifts you into a swing', () => {
  const OFF = off('streetStart');
  let now = 0, before = 0;
  for (const v0 of [2]) for (const hop of [0, 3]) for (const aim of [[0.5, 1.2, -1], [-0.6, 0.8, -1], [0.3, 0.6, -1]]) {
    const a = low(CONFIG, { v0, hop, aim }), b = low(OFF, { v0, hop, aim });
    if (a.maxY > 6) now++;
    if (b.maxY > 6) before++;
  }
  assert.equal(now, 6, `swung up ${now}/6`);
  assert.equal(before, 0, `before: ${before}/6 (the bug)`);
  // standing completely still: still nothing (v18 decision)
  assert.equal(low(CONFIG, { v0: 0 }).maxY, 0);
});

test('v38 swingTurn: looking into a cross street and webbing the corner turns you into it; mid-street unchanged', () => {
  const OFF = off('swingTurn');
  const corner = [{ web: [11, 34, -64], nrm: [-1, 0, 0] }, { web: [16, 30, -77], nrm: [0, 0, 1] }];
  let inNow = 0, inBefore = 0;
  for (const t of corner) for (const [sp, y0, z0] of [[12, 16, -40], [16, 22, -35]]) for (const look of [45, 70]) {
    if (turn(CONFIG, { sp, y0, z0, look, ...t }).inCross) inNow++;
    if (turn(OFF, { sp, y0, z0, look, ...t }).inCross) inBefore++;
  }
  assert.ok(inNow >= 7, `turned into the cross street ${inNow}/8`);
  assert.equal(inBefore, 0);
  // looking at the side wall you web in the middle of the street: exactly the old swing
  for (const look of [45, 70]) assert.deepEqual(turn(CONFIG, { web: [11, 30, -20], nrm: [-1, 0, 0], z0: 0, sp: 16, y0: 22, look }), turn(OFF, { web: [11, 30, -20], nrm: [-1, 0, 0], z0: 0, sp: 16, y0: 22, look }));
});

import { pullFeel } from './v38cases.mjs';
test('v38 pullFollow: the pull lasts as long as your arm pulls, never weaker, never harsher than ~12 g', () => {
  const OFF = off('pullFollow');
  const short = pullFeel(CONFIG, 0.3, 3), haul = pullFeel(CONFIG, 0.6, 3), old = pullFeel(OFF, 0.9, 3);
  // the arm moves 0.6 m at 3 m/s = 200 ms: the push ends with it (not on a fixed clock)
  assert.ok(haul.endMs <= 400 && haul.peakG < old.peakG + 0.01, // v50: your speed is turned over ~0.3 s instead of a snap
    `push ends with the arm (+ 40 ms to notice it stopped): ${haul.endMs} ms`);
  assert.ok(haul.total >= short.total, `a longer haul is never weaker: ${haul.total} vs ${short.total}`);
  for (const [d, sp] of [[0.15, 3], [0.3, 3], [0.6, 3], [0.5, 1.8], [0.5, 5]]) {
    const a = pullFeel(CONFIG, d, sp), b = pullFeel(OFF, d, sp);
    assert.ok(a.total >= b.total - 0.05, `never weaker: ${a.total} vs ${b.total} (${d} m @ ${sp})`);
    assert.ok(a.peakG <= 12.5, `peak ${a.peakG} g (${d} m @ ${sp})`);
  }
  assert.ok(old.endMs > 0);
});
