// v73: a cut takes you into the side street instead of pushing you ahead, also when slow; a quicker start; a softer pull; the test city.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { CONFIG as AT74 } from './pre75.mjs';   // v75 changed these on purpose (v63's whole swing, sharper pulls to the side / down): its own limits are in v75.test.js
import { CONFIG as AT73 } from './pre74.mjs';   // v74 changed these on purpose (weaker pull, sharper cuts, quicker first web): its own limits are in v74.test.js
import { CONFIG as V72 } from './pre73.mjs';
import { cityBoxes } from '../src/world/testCity.js';
import { cityCuts } from './v73cases.mjs';
import { streetCuts } from './v63cases.mjs';
import { flyLike } from './v56cases.mjs';
import { chain } from './v64cases.mjs';
import { middles } from './v72cases.mjs';
import { lags } from './v71cases.mjs';
import { pull67 } from './v67cases.mjs';
const J = JSON.stringify;
test('v73 cutTurn: eyes on the side street = you fly into it, at every speed', () => {
  const a = cityCuts(CONFIG, { looks: [1] }), b = cityCuts(V72, { looks: [1] }); let x = 0, y = 0, f = 0, g = 0;
  for (const k in a) { assert.ok(a[k].ok >= b[k].ok, `${k} ${J([a[k], b[k]])}`); x += a[k].ok; y += b[k].ok; f += a[k].fwd; g += b[k].fwd; }
  assert.ok(x >= y + 70 && f < g * 0.6, J({ x, y, f, g }));
});
test('v73 cutTurn: who flies straight on still does, in the middle of the street', () => {
  const p = flyLike(AT74, 40, { hold: [0.8, 1.6], gap: [0.1, 0.6] }), m = middles(AT74), s = streetCuts(AT74);
  assert.ok(p.fwd > 19 && p.hits <= 3 && p.street <= 3 && p.pulls === 0, J(p)); assert.ok(m.last < 1 && m.wall === 0, J(m)); assert.ok(s.ok >= 240 && s.wall <= 1, J(s));
});
test('v73 quickStart: the first two webs take you along sooner, but not at full speed', () => {
  const a = chain(AT73, { sp: 0 }).fwd, b = chain(V72, { sp: 0 }).fwd; assert.ok(a[0] > b[0] + 0.5 && a[1] > b[1] + 1 && a[0] < 12 && a[1] < 17, J({ a, b }));
});
test('v73 pullGentle: every pull presses less, starts as soon, and still lifts you', () => {
  const a = lags(AT73), b = lags(V72); for (const k in a) assert.ok(a[k].g < b[k].g - 1 && a[k].g < 12.5 && a[k].start <= b[k].start + 1 && a[k].t90 < b[k].t90 + 70, `${k} ${J([a[k], b[k]])}`);
  const one = pull67(AT73, { hands: [1] }), two = pull67(AT73); assert.ok(one.top > 6.5 && two.top > 9.5, J({ one, two }));
});
test('v73 test city: no two boxes in one another, the spawn is free', () => {
  const B = cityBoxes(), o = (a, b, k) => Math.min(a.max[k], b.max[k]) - Math.max(a.min[k], b.min[k]);
  for (let i = 0; i < B.length; i++) for (let j = 0; j < i; j++) assert.ok(!['x', 'y', 'z'].every((k) => o(B[i], B[j], k) > 0.01), `${j} ${i}`);
  assert.ok(B.length > 90 && !B.some((b) => b.min.x < 3 && b.max.x > -3 && b.min.z < 6 && b.max.z > 0));
});
