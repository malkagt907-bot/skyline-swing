// v72: a faster, simpler swing that takes you to the middle of the street; a pull that is there sooner and goes where the hand hauls; the net cord.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { CONFIG as AT74 } from './pre75.mjs';   // v75 changed these on purpose (v63's whole swing, sharper pulls to the side / down): its own limits are in v75.test.js
import { CONFIG as AT73 } from './pre74.mjs';   // v74 changed these on purpose (weaker pull, sharper cuts, quicker first web): its own limits are in v74.test.js
import { CONFIG as AT72 } from './pre73.mjs';   // v73 changed these on purpose (softer pull, quicker start): its own limits are in v73.test.js
import { CONFIG as V71 } from './pre72.mjs';
import { flyLike } from './v56cases.mjs';
import { chain } from './v64cases.mjs';
import { streetCuts, lookCircles } from './v63cases.mjs';
import { lags } from './v71cases.mjs';
import { middles, aimError } from './v72cases.mjs';
import { fallHunt, oneHaul, DIRS } from './v70cases.mjs';
const J = JSON.stringify, fly = { hold: [0.8, 1.6], gap: [0.1, 0.6] };
test('v72 swingFast: a bit faster, the momentum builds sooner, but it is still earned', () => {
  const a = flyLike(AT72, 40, fly), b = flyLike(V71, 40, fly); assert.ok(a.fwd > b.fwd + 1 && a.fwd < b.fwd + 3.5 && a.hits <= b.hits + 1 && a.street <= 4, J({ a, b }));
  const p = chain(AT72, { sp: 0 }).fwd, q = chain(V71, { sp: 0 }).fwd; assert.ok(p[0] < 11 && p[1] > q[1] + 1 && p[6] > q[6] + 1 && p[1] > p[0] + 2, J({ p, q }));
});
test('v72 swingCenter: near a wall you get to the middle of the street and stay there', () => {
  const a = middles(AT74), b = middles(V71); assert.ok(a.last < 2 && b.last > 4 && a.two < b.two - 1.2 && a.wall === 0, J({ a, b }));
});
test('v72: cuts and circles still work', () => {
  const a = streetCuts(CONFIG), l = lookCircles(CONFIG, 1); assert.ok(a.ok >= 234 && a.wall <= 2 && a.lag <= 0.25, J(a)); assert.ok(l.wall <= 20 && l.hard <= 12 && l.round > 140, J(l));
});
test('v72 pullLead: the push is there sooner in every direction', () => {
  const a = lags(AT72), b = lags(V71); let s = 0, n = 0; for (const k in a) { assert.ok(a[k].t50 <= b[k].t50 && a[k].t90 <= b[k].t90 && a[k].g < 17, `${k} ${J([a[k], b[k]])}`); s += b[k].t90 - a[k].t90; n++; } assert.ok(s / n > 25, `${s / n} ms`);
});
test('v72 pullLead: it goes closer to where the hand hauls, and no pull happens by itself or throws you down', () => {
  const a = aimError(AT73), b = aimError(V71); assert.ok(a.mid <= b.mid - 4 && a.worst10 <= b.worst10 - 5, J({ a, b }));
  assert.equal(flyLike(AT73, 40, fly).pulls, 0); assert.equal(fallHunt(AT73, 200).down, 0);
  for (const [len, dur] of [[0.1, 0.15], [0.13, 0.15], [0.16, 0.2]]) assert.equal(oneHaul(AT73, { len, dur, dir: DIRS['back, bit down'] }).ev, 0);
});
