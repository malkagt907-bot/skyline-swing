// v52 (user on v51: "the rope glitch is destroying it; when you pull it's too hard, too much boost, up like crazy, too sharp").
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { looseStats, boostTable } from './v52cases.mjs';
import { CASES, pull } from './v44cases.mjs';
import { pullTable, holdStats } from './v50cases.mjs';

const OFF = { ...CONFIG, features: { ...CONFIG.features, ropeTight: false, pullSoft: false } };

test('ropeTight: a web you hold stays tight in the air (v51: loose > 0.3 s in ~30% of holds), still no drag back, no street', () => {
  const now = looseStats(CONFIG, 8, 4), before = looseStats(OFF, 8, 4), t = JSON.stringify({ now, before });
  assert.ok(before.over03 > before.n * 0.25 && now.over03 < before.over03 * 0.6 && now.over1 < before.over1 / 4 && now.worst < 2.2 && now.share < before.share / 3, t);
  const h = holdStats(CONFIG); assert.ok(h.back5 === 0 && h.street === 0, JSON.stringify(h));
});

test('pullSoft: a pull at a web above you gives about half the boost, half the height and half the jerk — but still a real pull', () => {
  const now = boostTable(CONFIG), before = boostTable(OFF);
  for (let k = 0; k < now.length; k++) { const a = now[k], b = before[k], t = JSON.stringify({ a, b }); if (a.pitch < 30) continue;
    assert.ok(a.gain < b.gain * 0.7 && a.gain > 4, 'boost ' + t);
    assert.ok(a.up < b.up * 0.65 && a.up > 2.5 && a.upMax < b.upMax * 0.7, 'height ' + t);
    assert.ok(a.g < b.g * 0.7, 'jerk ' + t); }
  assert.ok(now.find((q) => q.pitch === 30 && q.hands === 2).up > now.find((q) => q.pitch === 30 && q.hands === 1).up, 'two hands still pull more');
});

test('pullSoft: pulls still go where you want — down onto a lower roof, and toward the web all around you', () => {
  for (const both of [false, true]) for (const k of ['roofToLowerRoof', 'roofToStreet']) assert.ok(Math.abs(pull(CONFIG, CASES[k], { both }).land.y - 20) < 1, k);
  for (const r of pullTable(CONFIG)) assert.ok(r.err < 20 && r.level <= 5 && r.g < 18, JSON.stringify(r));
});
