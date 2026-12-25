import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { createLanding, landingStep, timeToGround } from '../src/audioLanding.js';
import { CONFIG } from '../src/config.js';

const A = CONFIG.audio, G = CONFIG.audio.landGravity, DT = 1 / 72;
/** Fall from `h` m; web(t) = a web holds you then. Returns when each sound started / stopped and the touch. */
function fall(h, web = () => false, floor = () => 0) {
  const s = createLanding(), log = {};
  let y = h, vy = 0;
  for (let t = 0; t < 6; t += DT) {
    const held = web(t);
    vy = held ? 2 : vy - G * DT; y += vy * DT;
    const grounded = y <= floor(t);
    const d = landingStep(s, grounded, vy, y - floor(t), held, G, A);
    if (d.air) { log.air = t; log.skip = d.skip; log.airs = (log.airs || 0) + 1; }
    if (d.stop) log.stop = t;
    if (d.tap) { log.tap = t; log.loud = d.tap; }
    if (grounded) { log.touch = t; break; }
  }
  return log;
}
test('landing: time to the ground', () => {
  assert.equal(timeToGround(0, 5, G), 0);
  assert.ok(Math.abs(timeToGround(G / 2, 0, G) - 1) < 1e-9);
});
test('landing: the air starts once, before the touch, and the tap is exactly on the touch', () => {
  const f = fall(20);
  assert.equal(f.airs, 1);
  assert.equal(f.tap, f.touch);
  assert.ok(Math.abs(f.touch - f.air + f.skip - A.landLead) < 0.05, JSON.stringify(f));
});
test('landing: a small hop has no air; a higher fall is louder', () => {
  const hop = fall(1), high = fall(20), mid = fall(3);
  assert.equal(hop.air, undefined);
  assert.ok(hop.tap === hop.touch && hop.loud < high.loud);
  assert.ok(mid.skip > 0 && Math.abs(mid.touch - mid.air + mid.skip - A.landLead) < 0.05, 'a short fall starts inside the air sound');
});
test('landing: a web that catches you, or flying past the roof edge, lets the air fade', () => {
  const caught = fall(20, (t) => t > 1.6);
  assert.ok(caught.airs === 1 && caught.air < 1.6 && caught.stop >= 1.6);
  const past = fall(20, () => false, (t) => (t > 1.5 ? -40 : 0));
  assert.ok(past.stop > 1.49);
});
test('landing: standing or walking is silent, and the sound files are there', () => {
  const s = createLanding();
  for (let i = 0; i < 50; i++) { const d = landingStep(s, i % 5 !== 0, -0.5, 0.01, false, G, A); assert.ok(!d.air && !d.tap && !d.stop); }
  for (const n of ['land-air1', 'land-air2', 'land-tap1', 'land-tap2']) assert.ok(existsSync(new URL(`../sounds/fx/${n}.mp3`, import.meta.url)), n);
});
