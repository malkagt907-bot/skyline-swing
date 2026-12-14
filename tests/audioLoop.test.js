import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeSteadyLoop } from '../src/audioLoop.js';

const RATE = 8000;
const O = { seconds: 3, grain: 0.3, level: 0.12, minShare: 0.2 };
// 4 s of "gusty wind": noise that goes from nearly silent to loud and back
function gusty() {
  let seed = 7;
  const d = new Float32Array(RATE * 4);
  for (let i = 0; i < d.length; i++) {
    seed = (seed * 16807) % 2147483647;
    d[i] = (seed / 2147483647 * 2 - 1) * (0.01 + 0.8 * Math.max(0, Math.sin(2 * Math.PI * i / (RATE * 2))));
  }
  return d;
}
const rms = (d, from, n) => Math.sqrt(d.slice(from, from + n).reduce((s, x) => s + x * x, 0) / n);

test('a gusty recording becomes a steady loop, also across the loop point', () => {
  const loop = makeSteadyLoop(gusty(), RATE, O);
  assert.ok(Math.abs(loop.length / RATE - 3) < 0.2);
  const n = RATE / 4, twice = new Float32Array([...loop, ...loop]);
  for (let at = 0; at + n <= twice.length; at += n) {
    const l = rms(twice, at, n);
    assert.ok(l > 0.07 && l < 0.18, `loudness ${l.toFixed(3)} at ${(at / RATE).toFixed(2)} s`);
  }
});

test('a silent recording gives silence, not noise or NaN', () => {
  assert.ok(makeSteadyLoop(new Float32Array(RATE), RATE, O).every((x) => x === 0));
});
