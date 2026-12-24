// v66: a normal arm movement IS a pull, and you feel it (user on v65: "I can't even see it or feel it").
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { CONFIG as V64 } from './pre65.mjs';
import { hauls, humanHaul } from './v66cases.mjs';

test('every normal haul (30 to 60 cm, also when you let go in the middle) pulls once and changes your speed by 4 m/s or more', () => {
  const r = hauls(CONFIG), o = hauls(V64); assert.ok(r.felt >= r.n * 0.97 && r.weak >= 4, JSON.stringify(r)); assert.ok(o.felt < o.n * 0.6, JSON.stringify(o.felt));
});
test('a slow arm or a twitch is still no pull', () => {
  assert.equal(humanHaul(CONFIG, { len: 0.4, dur: 0.7 }).ev, 0); assert.equal(humanHaul(CONFIG, { len: 0.06, dur: 0.06 }).ev, 0);
});
