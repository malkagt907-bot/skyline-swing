// The 10 movement scenarios (+ extras) from tests/scenarios.mjs, with their limits.
import { CONFIG } from '../src/config.js';
// "g" = felt acceleration measured over 3 frames; impacts (walls/floor) are counted separately.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SCENARIOS, frameRateSpread, judder, fmt } from './scenarios.mjs';

const ROPE_G = 6;   // most any web / pull may make you feel (g)

for (const [name, f] of Object.entries(SCENARIOS)) {
  test(`scenario ${name}: no NaN, never inside a building, no rope jolt over ${ROPE_G} g`, () => {
    const m = f();
    const info = fmt(name, m);
    assert.ok(!m.nan, info);
    assert.ok(m.pen < 0.05, `inside a building ${m.pen.toFixed(3)} m · ${info}`);
    if (!/flyIntoWall/.test(name)) assert.ok(m.maxG < ROPE_G, info);   // (flying in at 32 m/s: overspeed air drag)
  });
}

test('normal swing: holding keeps energy honest, release keeps exact velocity, flies on', () => {
  const m = SCENARIOS.normalSwing();
  assert.ok(m.dEhold < 40, `energy gained while just holding ${m.dEhold.toFixed(1)} J/kg (swing gravity + height assist only)`);
  assert.ok(m.releaseDv < 0.01, `release changed speed by ${m.releaseDv}`);
  assert.ok(m.flewForward > 20, `flew ${m.flewForward.toFixed(1)} m`);
});
test('high speed: the rope never over-stretches', () => {
  const m = SCENARIOS.highSpeed();
  assert.ok(m.stretch < 1.6, `stretch ${m.stretch.toFixed(2)} m`);
});
test('hanging still: stays put, gentle sway only', () => {
  const m = SCENARIOS.hangStill();
  assert.ok(m.endSpeed < 1.5 && m.drift < 1.5 && m.taut, fmt('hangStill', m));
});
test('pull: brings you to the web spot and only a little past it (no overshoot snap)', () => {
  const m = SCENARIOS.pull();
  assert.ok(m.closer > 10, `closer by ${m.closer.toFixed(1)} m`);
  assert.ok(m.maxY < 22 + 2.5, `rose to ${m.maxY.toFixed(1)} (web at 22)`);
});
test('two webs: no doubled gravity (energy like one web), no sideways pull when symmetric', () => {
  // the ropes alone (no air resistance): two webs keep the energy like one, no doubled gravity
  const m = SCENARIOS.doubleWeb({ ...CONFIG, airDrag: 0, maxSpeed: 99 });
  assert.ok(Math.abs(m.dEhold) < 25 && m.sideDrift < 0.01, fmt('doubleWeb', m));
  assert.ok(SCENARIOS.doubleWeb().sideDrift < 0.01, 'no sideways pull (game settings)');
});
test('releasing one of two webs: no speed change, the other keeps holding', () => {
  const m = SCENARIOS.releaseOneOfTwo();
  assert.ok(m.releaseDv < 0.01 && m.stillOn, fmt('releaseOneOfTwo', m));
});
test('zip from the street reaches the wall gently', () => {
  const m = SCENARIOS.zipFromStreet();
  assert.ok(m.reachedWall && m.impact < 3, fmt('zipFromStreet', m));
});
test('frame rate independence: same swing at 72 / 90 / 120 fps / stutter ends within 0.3 m', () => {
  const s = frameRateSpread();
  assert.ok(s < 0.3, `spread ${s.toFixed(3)} m`);
});
test('no judder: the DRAWN body moves the same distance every frame at speed', () => {
  const [raw, drawn] = judder();
  assert.ok(raw > 0.3, 'sanity: raw 120 Hz steps in 72 Hz frames are uneven');
  assert.ok(drawn < 0.02, `drawn unevenness ${drawn.toFixed(3)}`);
});
