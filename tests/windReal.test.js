import { test } from 'node:test';
import assert from 'node:assert/strict';
import { windMix, WIND } from '../src/windReal.js';

test('real wind: silent when slow, grows smoothly, full at top speed', () => {
  const total = (s) => { const m = windMix(s); return Math.hypot(m.soft, m.rush); };
  assert.equal(total(0), 0); assert.equal(total(WIND.from), 0);
  let last = 0;
  for (let s = WIND.from; s <= WIND.full; s += 0.1) {
    const now = total(s);
    assert.ok(now >= last - 1e-9 && now - last < 0.02 * WIND.loud, `step at ${s}`);
    last = now;
  }
  assert.ok(Math.abs(total(WIND.full) - WIND.loud) < 1e-6); assert.deepEqual(windMix(80), windMix(WIND.full));
});
test('real wind: soft air when slow, the rush when fast, and it opens up', () => {
  const slow = windMix(6), fast = windMix(24);
  assert.ok(slow.soft > slow.rush && fast.rush > fast.soft && fast.hz > slow.hz);
});
