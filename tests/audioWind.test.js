import { test } from 'node:test';
import assert from 'node:assert/strict';
import { windLevels } from '../src/audioWind.js';
import { CONFIG } from '../src/config.js';

const W = CONFIG.audio.wind;
test('wind: silent when slow, grows and opens up with speed, never above its full level', () => {
  const slow = windLevels(2, W), mid = windLevels(14, W), fast = windLevels(24, W), faster = windLevels(60, W);
  assert.equal(slow.body + slow.rumble + slow.air, 0);
  assert.ok(mid.body > 0 && fast.body > mid.body && fast.bodyHz > mid.bodyHz && fast.rate > mid.rate);
  assert.equal(windLevels(W.airFrom, W).air, 0);
  assert.deepEqual(faster, fast);
});
