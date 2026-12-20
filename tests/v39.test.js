// v39 (user 2026-12-15): "the swing doesn't go through and just gets you back"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { hold, cases, sidePull, swingJolt } from './v39cases.mjs';
import { chain } from './chainSim.mjs';

const OFF = { ...CONFIG, features: { ...CONFIG.features, swingThrough: false } };

test('v39 swingThrough: holding a web never drags you back the way you came', () => {
  let n = 0, backOff = 0, backOn = 0, fwdOff = 0, fwdOn = 0;
  for (const c of cases()) {
    const a = hold(OFF, c), b = hold(CONFIG, c);
    if (!a) continue;
    n++; if (a.backM > 3) backOff++; if (b.backM > 3) backOn++; fwdOff += a.fwd; fwdOn += b.fwd;
  }
  assert.ok(n > 100, `${n} swings`);
  assert.ok(backOff > n / 2, `before: ${backOff}/${n} swings pulled you back > 3 m`);
  assert.equal(backOn, 0, `now: ${backOn}/${n} pulled back`);
  assert.ok(fwdOn >= fwdOff, `forward distance not less: ${fwdOn} vs ${fwdOff}`);
});

test('v39 swingThrough: the swing bot (lets go itself) is unchanged', () => {
  const a = chain(OFF), b = chain(CONFIG);
  assert.ok(b.dist >= a.dist - 5 && b.avgSp >= a.avgSp - 0.5, `bot ${b.dist.toFixed(0)} m / ${b.avgSp.toFixed(1)} vs ${a.dist.toFixed(0)} / ${a.avgSp.toFixed(1)}`);
});

test('v39 pullMiddle: pulling at a side-wall web while swinging along it sends you forward and away from that wall', () => {
  // (v40 pullSteer off on both sides: this checks the v39 pullMiddle switch on its own)
  const ON = { ...CONFIG, features: { ...CONFIG.features, pullSteer: false, pull360: false, pullSoft: false } };
  const OFFM = { ...ON, features: { ...ON.features, pullMiddle: false } };
  for (const side of [1, -1]) for (const x0 of [3, 6, 8]) {
    const a = sidePull(OFFM, { x0, side }), b = sidePull(ON, { x0, side });
    assert.ok(a.pulled && b.pulled, 'the pull fired');
    assert.ok(a.xEnd >= a.xStart, `before: toward the web's wall (${a.xStart} → ${a.xEnd})`);
    assert.ok(b.xEnd < b.xStart - 0.5, `now: away from it toward the middle (${b.xStart} → ${b.xEnd})`);
    assert.ok(b.xEnd > -3, `…not across the street (${b.xEnd})`);
    assert.ok(b.dvFwd > a.dvFwd + 4, `more forward: +${b.dvFwd} vs +${a.dvFwd} m/s`);
    assert.ok(b.peakG <= 13, `peak ${b.peakG} g`);
    assert.ok(!b.wall, 'not into a wall');
  }
});

test('v39 swingEase: the swing curve builds up (smaller one-frame jolt), speed unchanged', () => {
  const OFFE = { ...CONFIG, features: { ...CONFIG.features, swingEase: false } };
  const cs = []; for (const sp of [8, 14, 20]) for (const y0 of [8, 16, 26]) for (const aim of [[0.6, 0.9, -1], [-0.6, 0.9, -1]]) cs.push({ sp, y0, x0: 0, aim });
  let ja = 0, jb = 0, n = 0;
  for (const c of cs) { const a = swingJolt(OFFE, c), b = swingJolt(CONFIG, c); if (!a || !b) continue; ja += a.peakJ; jb += b.peakJ; n++; }
  assert.ok(n >= 12, `${n} swings`);
  assert.ok(jb < ja * 0.95, `average worst jolt ${(jb / n).toFixed(2)} vs ${(ja / n).toFixed(2)} g per frame`);
});
