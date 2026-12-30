// The three trains never come near each other and never jump.
import test from 'node:test'; import assert from 'node:assert/strict'; import { trainAt, TRAINS, CARS } from '../src/island/mods/monorail.js';
test('trains keep far apart and drive smoothly', () => {
  let last = null, top = 0;
  for (let t = 0; t < 300; t += 0.1) {
    const c = trainAt(t); assert.equal(c.length, TRAINS * CARS);
    for (const a of c) for (const b of c) if (a.train < b.train) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 40, 'trains too close at ' + t);
    if (last) c.forEach((a, i) => { const d = Math.hypot(a.x - last[i].x, a.z - last[i].z) / 0.1; top = Math.max(top, d); assert.ok(d < 24, 'jump at ' + t + ': ' + d); }); last = c;
  }
  assert.ok(top > 18, 'top speed ' + top);
});
