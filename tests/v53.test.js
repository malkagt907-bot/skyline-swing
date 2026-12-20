// v53 swingCarry (user on v52: "the web glitch is still up ... destroying the Spider-Man feeling and just getting you back").
// Looking where you fly, a web you hold too long must not eat your speed or swing you back. Probe: v53cases.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { flyStats } from './v53cases.mjs';
import { holdStats } from './v50cases.mjs';
import { cuts } from './v48ropes.mjs';
const OFF = { ...CONFIG, features: { ...CONFIG.features, swingCarry: false } };

for (const [name, hold] of [['normal', [0.5, 2.6]], ['long', [2, 3.5]], ['quick', [0.6, 1.1]]]) {
  test(`swingCarry: ${name} web holds keep your speed and don't drop you lower into the street than v52`, () => {
    const now = flyStats(CONFIG, 120, { hold }), v52 = flyStats(OFF, 120, { hold }), say = JSON.stringify({ now, v52 });
    assert.ok(now.slowPct < 3 && now.slowPct < v52.slowPct * 0.2, `time crawling: ${say}`);
    assert.ok(now.fwd > v52.fwd * 1.15, `faster forward: ${say}`);
    assert.ok(now.backPct < 1, `moving backward: ${say}`);
    assert.ok(now.street <= v52.street, `falls to the street: ${say}`);
  });
}
test('swingCarry: holding one web 5 s never drags you back (828 cases), never drops you to the street', () => {
  const h = holdStats(CONFIG); assert.equal(h.back5, 0, JSON.stringify(h)); assert.equal(h.street, 0, JSON.stringify(h));
});
test('swingCarry: sharp turns round a corner still work, left = right (v52: 156 of 228)', () => {
  const k = cuts(CONFIG); assert.ok(k.ok >= 148, JSON.stringify(k)); assert.equal(k.left, k.right); assert.equal(k.wall, 0);
});
